from django.db import models
import uuid
from core.models import Tenant, User


class AuditLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant, on_delete=models.CASCADE, related_name='audit_logs', null=True, blank=True
    )
    actor_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs'
    )
    action_type = models.CharField(max_length=50)   # CREATE, UPDATE, DELETE, LOGIN
    entity_name = models.CharField(max_length=100)  # 'Member', 'Loan', etc.
    entity_id = models.UUIDField(null=True, blank=True)
    old_values = models.JSONField(null=True, blank=True)
    new_values = models.JSONField(null=True, blank=True)
    action_time = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        db_table = 'audit_logs'
        ordering = ['-action_time']

    def __str__(self):
        return f"{self.action_type} {self.entity_name} by {self.actor_user} at {self.action_time}"
