from django.db import models
import uuid
from core.models import Tenant


class Member(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('suspended', 'Suspended'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='members')
    member_number = models.CharField(max_length=50)
    full_name = models.CharField(max_length=255)
    national_id = models.CharField(max_length=50, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    join_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'members'
        unique_together = [('tenant', 'member_number')]
        ordering = ['full_name']

    def __str__(self):
        return f"{self.member_number} - {self.full_name}"


class MemberLedger(models.Model):
    RECORD_TYPES = [
        ('share', 'Share'),
        ('subscription', 'Subscription'),
        ('grocery', 'Grocery'),
        ('loan', 'Loan'),
        ('repayment', 'Repayment'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='ledger_entries')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='ledger_entries')
    record_type = models.CharField(max_length=20, choices=RECORD_TYPES)
    reference_id = models.UUIDField()
    debit = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    credit = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    narration = models.TextField(blank=True)
    transaction_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'member_ledgers'
        ordering = ['-transaction_date', '-created_at']

    def __str__(self):
        return f"{self.member} - {self.record_type} ({self.transaction_date})"
