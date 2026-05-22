from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import AuditLog
from .serializers import AuditLogSerializer
from core.permissions import IsAuditor


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuditor]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['action_type', 'entity_name', 'actor_user']
    search_fields = ['entity_name', 'action_type', 'actor_user__full_name']
    ordering_fields = ['action_time']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            tenant_id = self.request.query_params.get('tenant_id')
            if tenant_id:
                return AuditLog.objects.filter(tenant_id=tenant_id).select_related('actor_user')
            return AuditLog.objects.select_related('tenant', 'actor_user').all()
        return AuditLog.objects.filter(tenant=user.tenant).select_related('actor_user')
