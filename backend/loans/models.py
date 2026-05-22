from django.db import models
import uuid
from core.models import Tenant, User
from members.models import Member


class Loan(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('defaulted', 'Defaulted'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='loans')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='loans')
    principal_amount = models.DecimalField(max_digits=14, decimal_places=2)
    interest_rate = models.DecimalField(max_digits=5, decimal_places=2)
    interest_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    total_repayable = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    outstanding_balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    issue_date = models.DateField()
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    approved_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name='approved_loans'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'loans'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        self.interest_amount = (self.principal_amount * self.interest_rate) / 100
        self.total_repayable = self.principal_amount + self.interest_amount
        if self._state.adding and (not self.outstanding_balance or self.outstanding_balance == 0):
            self.outstanding_balance = self.total_repayable
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.member} - {self.principal_amount} ({self.status})"


class LoanRepayment(models.Model):
    PAYMENT_METHODS = [
        ('cash', 'Cash'),
        ('mobile_money', 'Mobile Money'),
        ('bank_transfer', 'Bank Transfer'),
        ('cheque', 'Cheque'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='repayments')
    loan = models.ForeignKey(Loan, on_delete=models.CASCADE, related_name='repayments')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='repayments')
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2)
    payment_date = models.DateField()
    payment_method = models.CharField(max_length=30, choices=PAYMENT_METHODS, default='cash')
    recorded_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name='recorded_repayments'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'loan_repayments'
        ordering = ['-payment_date']

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Update loan outstanding balance
        loan = self.loan
        total_paid = sum(r.amount_paid for r in loan.repayments.all())
        loan.outstanding_balance = max(loan.total_repayable - total_paid, 0)
        if loan.outstanding_balance == 0:
            loan.status = 'completed'
        elif loan.status == 'approved':
            loan.status = 'active'
        loan.save(update_fields=['outstanding_balance', 'status', 'updated_at'])

    def __str__(self):
        return f"{self.loan} - {self.amount_paid} on {self.payment_date}"
