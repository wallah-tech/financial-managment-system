from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()
    tenant_name = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = [
            'id', 'tenant_id', 'tenant_name', 'actor_user_id', 'actor_name',
            'action_type', 'entity_name', 'entity_id',
            'old_values', 'new_values', 'action_time', 'ip_address'
        ]

    def get_actor_name(self, obj):
        return obj.actor_user.full_name if obj.actor_user else 'System'

    def get_tenant_name(self, obj):
        return obj.tenant.name if obj.tenant else None
