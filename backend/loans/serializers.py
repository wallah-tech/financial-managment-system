from rest_framework import serializers
from .models import Loan, LoanRepayment
from members.models import Member


class LoanSerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source='tenant.id', read_only=True)
    member_name = serializers.CharField(source='member.full_name', read_only=True)
    approved_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Loan
        fields = [
            'id', 'tenant_id', 'member_id', 'member_name', 'principal_amount',
            'interest_rate', 'interest_amount', 'total_repayable', 'outstanding_balance',
            'issue_date', 'due_date', 'status', 'approved_by_id', 'approved_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'tenant_id', 'interest_amount', 'total_repayable',
            'outstanding_balance', 'created_at', 'updated_at'
        ]

    def get_approved_by_name(self, obj):
        return obj.approved_by.full_name if obj.approved_by else None


class LoanCreateSerializer(serializers.ModelSerializer):
    member_id = serializers.PrimaryKeyRelatedField(
        queryset=Member.objects.all(),
        source='member'
    )

    class Meta:
        model = Loan
        fields = [
            'id', 'member_id', 'principal_amount', 'interest_rate', 'interest_amount',
            'total_repayable', 'outstanding_balance', 'issue_date', 'due_date', 'status', 'created_at'
        ]
        read_only_fields = [
            'id', 'interest_amount', 'total_repayable', 'outstanding_balance',
            'status', 'created_at'
        ]


class LoanRepaymentSerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source='tenant.id', read_only=True)
    member_name = serializers.CharField(source='member.full_name', read_only=True)
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = LoanRepayment
        fields = [
            'id', 'tenant_id', 'loan_id', 'member_id', 'member_name',
            'amount_paid', 'payment_date', 'payment_method',
            'recorded_by_id', 'recorded_by_name', 'created_at'
        ]
        read_only_fields = ['id', 'tenant_id', 'created_at']

    def get_recorded_by_name(self, obj):
        return obj.recorded_by.full_name if obj.recorded_by else None


class LoanRepaymentCreateSerializer(serializers.ModelSerializer):
    loan_id = serializers.PrimaryKeyRelatedField(
        queryset=Loan.objects.all(),
        source='loan'
    )
    member_id = serializers.PrimaryKeyRelatedField(
        queryset=Member.objects.all(),
        source='member'
    )

    class Meta:
        model = LoanRepayment
        fields = ['id', 'loan_id', 'member_id', 'amount_paid', 'payment_date', 'payment_method', 'created_at']
        read_only_fields = ['id', 'created_at']

