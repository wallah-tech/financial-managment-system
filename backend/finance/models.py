from django.db import models
import uuid
from core.models import Tenant
from members.models import Member


class Share(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='shares')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='shares')
    number_of_shares = models.PositiveIntegerField(default=1)
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    balance_cf = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    interest_on_balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    transaction_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'shares'
        ordering = ['-transaction_date']

    def __str__(self):
        return f"{self.member} - {self.number_of_shares} shares"


class Subscription(models.Model):
    STATUS_CHOICES = [
        ('paid', 'Paid'),
        ('partial', 'Partial'),
        ('unpaid', 'Unpaid'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='subscriptions')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='subscriptions')
    amount_due = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    billing_period = models.CharField(max_length=20)  # e.g. "2024-01"
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='unpaid')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'subscriptions'
        ordering = ['-billing_period']

    def save(self, *args, **kwargs):
        if not self.amount_due or self.amount_due == 0:
            from django.db.models import Sum
            from finance.models import Share
            total_shares = Share.objects.filter(member=self.member, tenant=self.tenant).aggregate(s=Sum('number_of_shares'))['s'] or 0
            total_shares = max(total_shares, 1)
            self.amount_due = total_shares * self.tenant.subscription_fee

        self.balance = self.amount_due - self.amount_paid
        if self.balance <= 0:
            self.status = 'paid'
        elif self.amount_paid > 0:
            self.status = 'partial'
        else:
            self.status = 'unpaid'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.member} - {self.billing_period}"


class GroceryContribution(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='grocery_contributions')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='grocery_contributions')
    grocery_shares = models.PositiveIntegerField(default=1)
    grocery_due = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    billing_period = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'grocery_contributions'
        ordering = ['-billing_period']

    def save(self, *args, **kwargs):
        self.balance = self.grocery_due - self.amount_paid
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.member} - grocery {self.billing_period}"
