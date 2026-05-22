from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import CustomTokenObtainPairView, TenantViewSet, UserViewSet, MeView, PasswordResetRequestView, PasswordResetConfirmView, SendCredentialsView, BackupDownloadView, CSVBackupDownloadView

router = DefaultRouter()
router.register(r'tenants', TenantViewSet, basename='tenant')
router.register(r'users', UserViewSet, basename='user')

urlpatterns = [
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', MeView.as_view(), name='me'),
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset'),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('send-credentials/', SendCredentialsView.as_view(), name='send_credentials'),
    path('backup/download/', BackupDownloadView.as_view(), name='backup_download'),
    path('backup/csv/', CSVBackupDownloadView.as_view(), name='backup_csv'),
    path('', include(router.urls)),
]
