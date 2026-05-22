from django.contrib import admin
from .models import Tenant, User

@admin.register(Tenant)
class TenantAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'status', 'interest_rate', 'created_at']
    list_filter = ['status']
    search_fields = ['name', 'code']

@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'email', 'role', 'tenant', 'is_active']
    list_filter = ['role', 'is_active', 'tenant']
    search_fields = ['full_name', 'email']
