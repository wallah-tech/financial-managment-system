from audit.models import AuditLog
import json
from django.core.serializers.json import DjangoJSONEncoder


def get_client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def log_action(request, action_type, entity_name, entity_id, old_values=None, new_values=None, tenant=None):
    """Helper to create an AuditLog entry from a DRF request context."""
    user = getattr(request, 'user', None)
    if not tenant:
        tenant = getattr(user, 'tenant', None) if user and user.is_authenticated else None

    # Safely serialize to avoid non-JSON serializable objects (e.g. UUID, Decimal) in JSONField
    if old_values is not None:
        try:
            old_values = json.loads(json.dumps(old_values, cls=DjangoJSONEncoder))
        except Exception:
            pass

    if new_values is not None:
        try:
            new_values = json.loads(json.dumps(new_values, cls=DjangoJSONEncoder))
        except Exception:
            pass

    AuditLog.objects.create(
        tenant=tenant,
        actor_user=user if user and user.is_authenticated else None,
        action_type=action_type,
        entity_name=entity_name,
        entity_id=entity_id,
        old_values=old_values,
        new_values=new_values,
        ip_address=get_client_ip(request),
    )
