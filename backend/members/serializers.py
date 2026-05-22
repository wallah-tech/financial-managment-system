from rest_framework import serializers
from .models import Member, MemberLedger


class MemberSerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source='tenant.id', read_only=True)

    class Meta:
        model = Member
        fields = [
            'id', 'tenant_id', 'member_number', 'full_name', 'national_id',
            'phone', 'address', 'join_date', 'status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'tenant_id', 'created_at', 'updated_at']


class MemberCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        fields = [
            'member_number', 'full_name', 'national_id',
            'phone', 'address', 'join_date', 'status'
        ]
        read_only_fields = ['member_number']


class MemberLedgerSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source='member.full_name', read_only=True)

    class Meta:
        model = MemberLedger
        fields = '__all__'
