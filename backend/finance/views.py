from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import Share, Subscription, GroceryContribution
from .serializers import (
    ShareSerializer, ShareCreateSerializer,
    SubscriptionSerializer, SubscriptionCreateSerializer,
    GroceryContributionSerializer, GroceryCreateSerializer,
)
from core.permissions import IsFinanceOfficer
from audit.utils import log_action


def get_tenant(request):
    return request.user.tenant


class ShareViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['member']
    ordering_fields = ['transaction_date', 'created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return ShareCreateSerializer
        return ShareSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return Share.objects.filter(tenant_id=tenant_id).select_related('member')
            return Share.objects.select_related('tenant', 'member').all()
        return Share.objects.filter(tenant=user.tenant).select_related('member')

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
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
        instance = serializer.save(tenant=tenant)
        log_action(self.request, 'CREATE', 'Share', instance.id, None, ShareSerializer(instance).data, tenant=instance.tenant)


class SubscriptionViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['member', 'status', 'billing_period']
    ordering_fields = ['billing_period', 'created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return SubscriptionCreateSerializer
        return SubscriptionSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return Subscription.objects.filter(tenant_id=tenant_id).select_related('member')
            return Subscription.objects.select_related('tenant', 'member').all()
        return Subscription.objects.filter(tenant=user.tenant).select_related('member')

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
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
        instance = serializer.save(tenant=tenant)
        log_action(self.request, 'CREATE', 'Subscription', instance.id, None, SubscriptionSerializer(instance).data, tenant=instance.tenant)


class GroceryContributionViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['member', 'billing_period']
    ordering_fields = ['billing_period', 'created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return GroceryCreateSerializer
        return GroceryContributionSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return GroceryContribution.objects.filter(tenant_id=tenant_id).select_related('member')
            return GroceryContribution.objects.select_related('tenant', 'member').all()
        return GroceryContribution.objects.filter(tenant=user.tenant).select_related('member')

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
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
        instance = serializer.save(tenant=tenant)
        log_action(self.request, 'CREATE', 'GroceryContribution', instance.id, None, GroceryContributionSerializer(instance).data, tenant=instance.tenant)
