from django.urls import path
from .views import (
    DashboardMetricsView,
    MemberSummariesView,
    LoanRegisterView,
    ShareOwnershipView,
    OutstandingDuesView,
)

urlpatterns = [
    path('dashboard/metrics/', DashboardMetricsView.as_view(), name='dashboard-metrics'),
    path('dashboard/member-summaries/', MemberSummariesView.as_view(), name='member-summaries'),
    path('reports/loan-register/', LoanRegisterView.as_view(), name='loan-register'),
    path('reports/share-ownership/', ShareOwnershipView.as_view(), name='share-ownership'),
    path('reports/outstanding-dues/', OutstandingDuesView.as_view(), name='outstanding-dues'),
]
