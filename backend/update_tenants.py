import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from core.models import Tenant

# Update "Woman of Valour"
wov = Tenant.objects.get(name="Woman of Valour")
wov.interest_rate = 10.00
wov.max_shares = None
wov.subscription_fee = 100.00
wov.save()

# Update "Team Excellence"
tex = Tenant.objects.get(name="Team Excellence")
tex.interest_rate = 15.00
tex.max_shares = 10
tex.subscription_fee = 50.00
tex.save()

print("Tenants updated successfully.")
