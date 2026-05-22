from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, Q
from members.models import Member
from finance.models import Share, Subscription, GroceryContribution
from loans.models import Loan, LoanRepayment
from decimal import Decimal


def get_tenant(request):
    return request.user.tenant


def get_tenant_filter(request, tenant_id=None):
    """Returns a dict usable as filter kwargs for tenant-scoped queries."""
    user = request.user
    if user.role == 'super_admin':
        if tenant_id:
            from core.models import Tenant
            t = Tenant.objects.filter(id=tenant_id).first()
            return {'tenant': t} if t else None
        return {}  # No filter — all tenants
    return {'tenant': user.tenant}


class DashboardMetricsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        tenant_id = request.query_params.get('tenant_id')
        if user.role == 'super_admin' and tenant_id:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=tenant_id).first()
            if tenant:
                members_qs = Member.objects.filter(tenant=tenant)
                loans_qs = Loan.objects.filter(tenant=tenant)
                shares_qs = Share.objects.filter(tenant=tenant)
                subs_qs = Subscription.objects.filter(tenant=tenant)
                grocery_qs = GroceryContribution.objects.filter(tenant=tenant)
            else:
                members_qs = Member.objects.none()
                loans_qs = Loan.objects.none()
                shares_qs = Share.objects.none()
                subs_qs = Subscription.objects.none()
                grocery_qs = GroceryContribution.objects.none()
        elif user.role == 'super_admin':
            members_qs = Member.objects.all()
            loans_qs = Loan.objects.all()
            shares_qs = Share.objects.all()
            subs_qs = Subscription.objects.all()
            grocery_qs = GroceryContribution.objects.all()
        else:
            tenant = user.tenant
            members_qs = Member.objects.filter(tenant=tenant)
            loans_qs = Loan.objects.filter(tenant=tenant)
            shares_qs = Share.objects.filter(tenant=tenant)
            subs_qs = Subscription.objects.filter(tenant=tenant)
            grocery_qs = GroceryContribution.objects.filter(tenant=tenant)

        total_members = members_qs.filter(status='active').count()
        total_shares = shares_qs.aggregate(s=Sum('number_of_shares'))['s'] or 0
        total_subscriptions = subs_qs.aggregate(s=Sum('amount_paid'))['s'] or Decimal('0')
        total_grocery = grocery_qs.aggregate(s=Sum('amount_paid'))['s'] or Decimal('0')
        total_loans_issued = loans_qs.exclude(status='pending').aggregate(s=Sum('principal_amount'))['s'] or Decimal('0')
        total_outstanding = loans_qs.filter(
            status__in=['approved', 'active', 'defaulted']
        ).aggregate(s=Sum('outstanding_balance'))['s'] or Decimal('0')
        interest_income = loans_qs.filter(status='completed').aggregate(s=Sum('interest_amount'))['s'] or Decimal('0')
        total_capital_in = (
            (shares_qs.aggregate(s=Sum('amount_paid'))['s'] or Decimal('0'))
            + total_subscriptions
            + total_grocery
        )
        liquidity = total_capital_in - total_outstanding

        return Response({
            'total_members': total_members,
            'total_capital': float(total_capital_in),
            'total_shares': int(total_shares),
            'total_subscriptions': float(total_subscriptions),
            'total_grocery': float(total_grocery),
            'total_loans_issued': float(total_loans_issued),
            'total_outstanding_loans': float(total_outstanding),
            'total_expected_repayments': float(total_outstanding),
            'interest_income': float(interest_income),
            'liquidity': float(liquidity),
        })


class MemberSummariesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        tenant_id = request.query_params.get('tenant_id')
        tenant = None
        if user.role == 'super_admin' and tenant_id:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=tenant_id).first()
            if tenant:
                members = Member.objects.filter(tenant=tenant).prefetch_related(
                    'shares', 'subscriptions', 'grocery_contributions', 'loans'
                )
            else:
                members = Member.objects.none()
        elif user.role == 'super_admin':
            members = Member.objects.prefetch_related('shares', 'subscriptions', 'grocery_contributions', 'loans').all()
        else:
            tenant = user.tenant
            members = Member.objects.filter(tenant=tenant).prefetch_related(
                'shares', 'subscriptions', 'grocery_contributions', 'loans'
            )

        summaries = []
        for member in members:
            total_shares = member.shares.aggregate(s=Sum('amount_paid'))['s'] or Decimal('0')
            total_borrowed = member.loans.exclude(status='pending').aggregate(s=Sum('principal_amount'))['s'] or Decimal('0')
            accumulated_borrowing = member.loans.exclude(status='pending').aggregate(s=Sum('total_repayable'))['s'] or Decimal('0')
            outstanding = member.loans.filter(status__in=['approved', 'active', 'defaulted']).aggregate(s=Sum('outstanding_balance'))['s'] or Decimal('0')
            total_interest = member.loans.filter(status__in=['active', 'completed', 'approved']).aggregate(s=Sum('interest_amount'))['s'] or Decimal('0')
            subscription_due = member.subscriptions.aggregate(s=Sum('balance'))['s'] or Decimal('0')
            grocery_due = member.grocery_contributions.aggregate(s=Sum('balance'))['s'] or Decimal('0')

            total_paid = total_shares
            total_due = outstanding + subscription_due + grocery_due

            # Fetch policy settings from the tenant context
            t_ctx = tenant or member.tenant
            if t_ctx:
                loan_threshold = t_ctx.loan_threshold
                loan_penalty_rate = t_ctx.loan_penalty_rate
                min_due_fraction = t_ctx.min_due_fraction
            else:
                loan_threshold = Decimal('500.00')
                loan_penalty_rate = Decimal('5.00')
                min_due_fraction = Decimal('33.33')

            # Calculate next-month requirements per active loan
            active_loans = member.loans.filter(status__in=['approved', 'active', 'defaulted'])
            loan_min_due_total = Decimal('0')
            penalty_total = Decimal('0')
            required_principal_total = Decimal('0')
            required_interest_total = Decimal('0')

            for loan in active_loans:
                p = loan.principal_amount
                i_amt = loan.interest_amount
                # Required loan minimum repayment
                if p <= loan_threshold:
                    req_min = p + i_amt
                    req_p = p
                else:
                    req_min = p * (min_due_fraction / Decimal('100.00')) + i_amt
                    req_p = p * (min_due_fraction / Decimal('100.00'))
                
                # Capped at loan's total repayable
                req_min = min(req_min, loan.total_repayable)
                req_p = min(req_p, loan.principal_amount)

                # Total repaid so far on this loan
                repaid_so_far = loan.total_repayable - loan.outstanding_balance

                # Unpaid portion of the required minimum
                unpaid_required = max(req_min - repaid_so_far, Decimal('0'))
                # Cap unpaid_required at current outstanding balance
                unpaid_required = min(unpaid_required, loan.outstanding_balance)

                # 5% penalty rate on unpaid required minimum loan repayment
                penalty = unpaid_required * (loan_penalty_rate / Decimal('100.00'))

                # Accumulate values
                loan_min_due_total += unpaid_required
                penalty_total += penalty
                required_principal_total += max(req_p - repaid_so_far, Decimal('0'))
                required_interest_total += max(i_amt - repaid_so_far, Decimal('0'))

            # Capping breakdown parts at outstanding balance
            required_principal_total = min(required_principal_total, outstanding)
            required_interest_total = min(required_interest_total, outstanding)

            # Minimum due includes: remaining required loan minimum + penalty + subscription due
            minimum_due = loan_min_due_total + penalty_total + subscription_due

            risk_ratio = float(total_borrowed) / float(total_paid) if total_paid > 0 else 999.0
            if outstanding == 0:
                risk_level = 'LOW'
            elif risk_ratio < 2:
                risk_level = 'MEDIUM'
            else:
                risk_level = 'HIGH'

            summaries.append({
                'member_id': str(member.id),
                'member_name': member.full_name,
                'member_number': member.member_number,
                'total_shares': float(total_shares),
                'total_paid': float(total_paid),
                'total_borrowed': float(total_borrowed),
                'accumulated_borrowing': float(accumulated_borrowing),
                'outstanding_balance': float(outstanding),
                'total_interest': float(total_interest),
                'subscription_due': float(subscription_due),
                'grocery_due': float(grocery_due),
                'total_due': float(total_due),
                'minimum_due': float(minimum_due),
                'penalty_due': float(penalty_total),
                'expected_subscription_due': float(subscription_due),
                'required_principal_due': float(required_principal_total),
                'required_interest_due': float(required_interest_total),
                'risk_ratio': round(risk_ratio, 2),
                'risk_level': risk_level,
            })
        return Response(summaries)


class LoanRegisterView(APIView):
    """Returns a full loan register for all members in the tenant."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        tenant_id = request.query_params.get('tenant_id')

        if user.role == 'super_admin' and tenant_id:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=tenant_id).first()
            loans = Loan.objects.filter(tenant=tenant).select_related('member', 'approved_by') if tenant else Loan.objects.none()
        elif user.role == 'super_admin':
            loans = Loan.objects.all().select_related('member', 'approved_by')
        else:
            loans = Loan.objects.filter(tenant=user.tenant).select_related('member', 'approved_by')

        data = []
        for loan in loans:
            total_repaid = loan.repayments.aggregate(s=Sum('amount_paid'))['s'] or Decimal('0')
            data.append({
                'loan_id': str(loan.id),
                'member_id': str(loan.member.id),
                'member_name': loan.member.full_name,
                'member_number': loan.member.member_number,
                'principal_amount': float(loan.principal_amount),
                'interest_rate': float(loan.interest_rate),
                'interest_amount': float(loan.interest_amount),
                'total_repayable': float(loan.total_repayable),
                'total_repaid': float(total_repaid),
                'outstanding_balance': float(loan.outstanding_balance),
                'issue_date': str(loan.issue_date),
                'due_date': str(loan.due_date),
                'status': loan.status,
                'approved_by': loan.approved_by.full_name if loan.approved_by else '',
            })
        return Response(data)


class ShareOwnershipView(APIView):
    """Returns share ownership report per member."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        tenant_id = request.query_params.get('tenant_id')

        if user.role == 'super_admin' and tenant_id:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=tenant_id).first()
            shares = Share.objects.filter(tenant=tenant).select_related('member') if tenant else Share.objects.none()
        elif user.role == 'super_admin':
            shares = Share.objects.all().select_related('member')
        else:
            shares = Share.objects.filter(tenant=user.tenant).select_related('member')

        # Group by member
        member_map = {}
        for share in shares:
            mid = str(share.member.id)
            if mid not in member_map:
                member_map[mid] = {
                    'member_id': mid,
                    'member_name': share.member.full_name,
                    'member_number': share.member.member_number,
                    'total_shares': 0,
                    'total_amount_paid': Decimal('0'),
                    'total_balance_cf': Decimal('0'),
                    'total_interest_on_balance': Decimal('0'),
                    'transactions': [],
                }
            entry = member_map[mid]
            entry['total_shares'] += share.number_of_shares
            entry['total_amount_paid'] += share.amount_paid
            entry['total_balance_cf'] += share.balance_cf
            entry['total_interest_on_balance'] += share.interest_on_balance
            entry['transactions'].append({
                'share_id': str(share.id),
                'number_of_shares': share.number_of_shares,
                'amount_paid': float(share.amount_paid),
                'balance_cf': float(share.balance_cf),
                'interest_on_balance': float(share.interest_on_balance),
                'transaction_date': str(share.transaction_date),
            })

        data = []
        for entry in member_map.values():
            data.append({
                'member_id': entry['member_id'],
                'member_name': entry['member_name'],
                'member_number': entry['member_number'],
                'total_shares': entry['total_shares'],
                'total_amount_paid': float(entry['total_amount_paid']),
                'total_balance_cf': float(entry['total_balance_cf']),
                'total_interest_on_balance': float(entry['total_interest_on_balance']),
                'transaction_count': len(entry['transactions']),
            })

        return Response(sorted(data, key=lambda x: x['member_name']))


class OutstandingDuesView(APIView):
    """Returns outstanding subscriptions and grocery dues per member."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        tenant_id = request.query_params.get('tenant_id')

        if user.role == 'super_admin' and tenant_id:
            from core.models import Tenant
            tenant = Tenant.objects.filter(id=tenant_id).first()
            members = Member.objects.filter(tenant=tenant).prefetch_related(
                'subscriptions', 'grocery_contributions', 'loans'
            ) if tenant else Member.objects.none()
        elif user.role == 'super_admin':
            members = Member.objects.all().prefetch_related(
                'subscriptions', 'grocery_contributions', 'loans'
            )
        else:
            members = Member.objects.filter(tenant=user.tenant).prefetch_related(
                'subscriptions', 'grocery_contributions', 'loans'
            )

        data = []
        for member in members:
            sub_due = member.subscriptions.filter(status__in=['unpaid', 'partial']).aggregate(s=Sum('balance'))['s'] or Decimal('0')
            grocery_due = member.grocery_contributions.filter(balance__gt=0).aggregate(s=Sum('balance'))['s'] or Decimal('0')
            loan_outstanding = member.loans.filter(status__in=['approved', 'active', 'defaulted']).aggregate(s=Sum('outstanding_balance'))['s'] or Decimal('0')
            total_due = sub_due + grocery_due + loan_outstanding

            # Only include members with something due
            if total_due > 0:
                data.append({
                    'member_id': str(member.id),
                    'member_name': member.full_name,
                    'member_number': member.member_number,
                    'subscription_balance': float(sub_due),
                    'grocery_balance': float(grocery_due),
                    'loan_outstanding': float(loan_outstanding),
                    'total_due': float(total_due),
                    'status': member.status,
                })

        return Response(sorted(data, key=lambda x: -x['total_due']))
