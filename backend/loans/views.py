from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Loan, LoanRepayment
from .serializers import (
    LoanSerializer, LoanCreateSerializer,
    LoanRepaymentSerializer, LoanRepaymentCreateSerializer
)
from core.permissions import IsTenantAdmin, IsFinanceOfficer
from audit.utils import log_action


def get_tenant(request):
    return request.user.tenant


class LoanViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'member']
    search_fields = ['member__full_name', 'member__member_number']
    ordering_fields = ['created_at', 'issue_date', 'outstanding_balance']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return LoanCreateSerializer
        return LoanSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return Loan.objects.filter(tenant_id=tenant_id).select_related('member', 'approved_by')
            return Loan.objects.select_related('tenant', 'member', 'approved_by').all()
        return Loan.objects.filter(tenant=user.tenant).select_related('member', 'approved_by')

    def get_permissions(self):
        if self.action == 'approve':
            return [IsTenantAdmin()]
        if self.action in ['create', 'update', 'partial_update']:
            return [IsFinanceOfficer()]
        from rest_framework.permissions import IsAuthenticated
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        tenant = get_tenant(self.request)
        if not tenant:
            member = serializer.validated_data.get('member')
            if member:
                tenant = member.tenant
        if not tenant and 'tenant_id' in self.request.data:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=self.request.data['tenant_id']).first()
        if not tenant:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'tenant_id': 'Tenant context is required.'})
        # Use tenant interest rate by default
        instance = serializer.save(
            tenant=tenant,
            interest_rate=serializer.validated_data.get('interest_rate', tenant.interest_rate)
        )
        log_action(self.request, 'CREATE', 'Loan', instance.id, None, LoanSerializer(instance).data, tenant=instance.tenant)

    def perform_update(self, serializer):
        old_data = LoanSerializer(self.get_object()).data
        instance = serializer.save()
        log_action(self.request, 'UPDATE', 'Loan', instance.id, old_data, LoanSerializer(instance).data, tenant=instance.tenant)

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        loan = self.get_object()
        if loan.status != 'pending':
            return Response({'error': 'Only pending loans can be approved.'}, status=status.HTTP_400_BAD_REQUEST)
        old_data = LoanSerializer(loan).data
        loan.status = 'approved'
        loan.approved_by = request.user
        loan.save(update_fields=['status', 'approved_by', 'updated_at'])
        log_action(request, 'UPDATE', 'Loan', loan.id, old_data, LoanSerializer(loan).data, tenant=loan.tenant)
        return Response(LoanSerializer(loan).data)

    @action(detail=True, methods=['get'], url_path='repayments')
    def repayments(self, request, pk=None):
        loan = self.get_object()
        repayments = LoanRepayment.objects.filter(loan=loan)
        return Response(LoanRepaymentSerializer(repayments, many=True).data)


class LoanRepaymentViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['loan', 'member', 'payment_method']
    ordering_fields = ['payment_date', 'created_at']

    def get_serializer_class(self):
        if self.action in ['create']:
            return LoanRepaymentCreateSerializer
        return LoanRepaymentSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return LoanRepayment.objects.filter(tenant_id=tenant_id).select_related('loan', 'member', 'recorded_by')
            return LoanRepayment.objects.select_related('tenant', 'loan', 'member', 'recorded_by').all()
        return LoanRepayment.objects.filter(tenant=user.tenant).select_related('loan', 'member', 'recorded_by')

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsFinanceOfficer()]
        from rest_framework.permissions import IsAuthenticated
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        tenant = get_tenant(self.request)
        if not tenant:
            loan = serializer.validated_data.get('loan')
            if loan:
                tenant = loan.tenant
            else:
                member = serializer.validated_data.get('member')
                if member:
                    tenant = member.tenant
        if not tenant and 'tenant_id' in self.request.data:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=self.request.data['tenant_id']).first()
        if not tenant:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'tenant_id': 'Tenant context is required.'})
        instance = serializer.save(tenant=tenant, recorded_by=self.request.user)
        log_action(self.request, 'CREATE', 'LoanRepayment', instance.id, None, LoanRepaymentSerializer(instance).data, tenant=instance.tenant)
