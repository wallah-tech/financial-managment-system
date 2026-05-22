from rest_framework import serializers
from .models import Share, Subscription, GroceryContribution
from members.models import Member


class ShareSerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source='tenant.id', read_only=True)
    member_name = serializers.CharField(source='member.full_name', read_only=True)

    class Meta:
        model = Share
        fields = [
            'id', 'tenant_id', 'member_id', 'member_name', 'number_of_shares',
            'amount_paid', 'balance_cf', 'interest_on_balance',
            'transaction_date', 'created_at'
        ]
        read_only_fields = ['id', 'tenant_id', 'created_at']


class ShareCreateSerializer(serializers.ModelSerializer):
    member_id = serializers.PrimaryKeyRelatedField(
        queryset=Member.objects.all(),
        source='member'
    )

    class Meta:
        model = Share
        fields = [
            'id', 'member_id', 'number_of_shares', 'amount_paid', 'balance_cf',
            'interest_on_balance', 'transaction_date', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class SubscriptionSerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source='tenant.id', read_only=True)
    member_name = serializers.CharField(source='member.full_name', read_only=True)

    class Meta:
        model = Subscription
        fields = [
            'id', 'tenant_id', 'member_id', 'member_name', 'amount_due',
            'amount_paid', 'balance', 'billing_period', 'status', 'created_at'
        ]
        read_only_fields = ['id', 'tenant_id', 'balance', 'status', 'created_at']


class SubscriptionCreateSerializer(serializers.ModelSerializer):
    member_id = serializers.PrimaryKeyRelatedField(
        queryset=Member.objects.all(),
        source='member'
    )

    class Meta:
        model = Subscription
        fields = [
            'id', 'member_id', 'amount_due', 'amount_paid', 'balance',
            'billing_period', 'status', 'created_at'
        ]
        read_only_fields = ['id', 'balance', 'status', 'created_at']


class GroceryContributionSerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source='tenant.id', read_only=True)
    member_name = serializers.CharField(source='member.full_name', read_only=True)

    class Meta:
        model = GroceryContribution
        fields = [
            'id', 'tenant_id', 'member_id', 'member_name', 'grocery_shares',
            'grocery_due', 'amount_paid', 'balance', 'billing_period', 'created_at'
        ]
        read_only_fields = ['id', 'tenant_id', 'balance', 'created_at']


class GroceryCreateSerializer(serializers.ModelSerializer):
    member_id = serializers.PrimaryKeyRelatedField(
        queryset=Member.objects.all(),
        source='member'
    )

    class Meta:
        model = GroceryContribution
        fields = [
            'id', 'member_id', 'grocery_shares', 'grocery_due', 'amount_paid',
            'balance', 'billing_period', 'created_at'
        ]
        read_only_fields = ['id', 'balance', 'created_at']

