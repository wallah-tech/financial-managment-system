from rest_framework import viewsets, filters
from rest_framework.response import Response
from rest_framework.decorators import action
from django_filters.rest_framework import DjangoFilterBackend
from .models import Member, MemberLedger
from .serializers import MemberSerializer, MemberCreateSerializer, MemberLedgerSerializer
from core.permissions import IsTenantAdmin, IsFinanceOfficer
from audit.utils import log_action


def get_tenant(request):
    return request.user.tenant


class MemberViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['full_name', 'member_number', 'national_id', 'phone']
    ordering_fields = ['full_name', 'join_date', 'created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return MemberCreateSerializer
        return MemberSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return Member.objects.filter(tenant_id=tenant_id).select_related('tenant')
            return Member.objects.select_related('tenant').all()
        return Member.objects.filter(tenant=user.tenant)

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsFinanceOfficer()]
        from rest_framework.permissions import IsAuthenticated
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        tenant = get_tenant(self.request)
        if not tenant and 'tenant_id' in self.request.data:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=self.request.data['tenant_id']).first()
        if not tenant:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'tenant_id': 'Tenant context is required.'})
        
        # Calculate member number safely on the backend to avoid constraint violations
        prefix = tenant.code
        member_numbers = Member.objects.filter(tenant=tenant).values_list('member_number', flat=True)
        max_num = 0
        for num_str in member_numbers:
            if num_str.startswith(prefix):
                suffix = num_str[len(prefix):]
                if suffix.isdigit():
                    max_num = max(max_num, int(suffix))
        
        count = len(member_numbers)
        next_num = max(max_num, count) + 1
        while True:
            candidate = f"{prefix}{str(next_num).zfill(3)}"
            if not Member.objects.filter(tenant=tenant, member_number=candidate).exists():
                break
            next_num += 1
            
        instance = serializer.save(tenant=tenant, member_number=candidate)
        log_action(self.request, 'CREATE', 'Member', instance.id, None, MemberSerializer(instance).data, tenant=instance.tenant)

    def perform_update(self, serializer):
        old_data = MemberSerializer(self.get_object()).data
        instance = serializer.save()
        log_action(self.request, 'UPDATE', 'Member', instance.id, old_data, MemberSerializer(instance).data, tenant=instance.tenant)

    def perform_destroy(self, instance):
        old_data = MemberSerializer(instance).data
        log_action(self.request, 'DELETE', 'Member', instance.id, old_data, None, tenant=instance.tenant)
        instance.delete()

    @action(detail=True, methods=['get'], url_path='ledger')
    def ledger(self, request, pk=None):
        member = self.get_object()
        entries = MemberLedger.objects.filter(member=member)
        return Response(MemberLedgerSerializer(entries, many=True).data)
