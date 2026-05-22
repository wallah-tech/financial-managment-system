from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .models import Tenant, User
from .serializers import TenantSerializer, UserSerializer, UserCreateSerializer, CustomTokenObtainPairSerializer
from .permissions import IsSuperAdmin, IsTenantAdmin


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class TenantViewSet(viewsets.ModelViewSet):
    serializer_class = TenantSerializer
    queryset = Tenant.objects.all()

    def get_permissions(self):
        if self.action in ['list', 'create', 'destroy']:
            return [IsSuperAdmin()]
        return [IsTenantAdmin()]

    @action(detail=True, methods=['get'], url_path='users')
    def users(self, request, pk=None):
        tenant = self.get_object()
        users = User.objects.filter(tenant=tenant)
        return Response(UserSerializer(users, many=True).data)


class UserViewSet(viewsets.ModelViewSet):
    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        return UserSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'super_admin':
            return User.objects.all()
        return User.objects.filter(tenant=user.tenant)

    def get_permissions(self):
        if self.action in ['create', 'destroy']:
            return [IsTenantAdmin()]
        return [permissions.IsAuthenticated()]


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from core.serializers import TenantSerializer
        data = UserSerializer(request.user).data
        if request.user.tenant:
            data['tenant'] = TenantSerializer(request.user.tenant).data
        else:
            data['tenant'] = None
        return Response(data)


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.http import urlsafe_base64_encode
        from django.utils.encoding import force_bytes
        from django.core.mail import send_mail

        email = request.data.get('email')
        if not email:
            return Response({'detail': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'detail': 'If this email exists in our system, a password reset link has been sent.'}, status=status.HTTP_200_OK)

        token = default_token_generator.make_token(user)
        uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
        
        referer = request.META.get('HTTP_REFERER')
        if referer:
            client_base_url = referer.rstrip('/')
        else:
            client_base_url = 'http://localhost:5174'
            
        reset_url = f"{client_base_url}/?action=reset-password&uidb64={uidb64}&token={token}"

        subject = "Reset Your Password - Tendy's Financial"
        message = f"Hello {user.full_name},\n\nYou requested a password reset for your account. Please click the link below to reset your password:\n\n{reset_url}\n\nThis link will expire soon.\n\nIf you did not request this, please ignore this email.\n\nBest regards,\nTendy Fin Management Team"
        
        try:
            send_mail(
                subject,
                message,
                None,
                [email],
                fail_silently=False,
            )
        except Exception as e:
            print(f"Failed to send email: {e}")
            return Response({'detail': 'Failed to send password reset email. Please contact administrator.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'detail': 'If this email exists in our system, a password reset link has been sent.'}, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.http import urlsafe_base64_decode
        from django.utils.encoding import force_str

        uidb64 = request.data.get('uidb64')
        token = request.data.get('token')
        password = request.data.get('password')

        if not all([uidb64, token, password]):
            return Response({'detail': 'Missing required fields.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response({'detail': 'Invalid password reset link.'}, status=status.HTTP_400_BAD_REQUEST)

        if not default_token_generator.check_token(user, token):
            return Response({'detail': 'Invalid or expired token.'}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(password)
        user.save()
        return Response({'detail': 'Password has been reset successfully.'}, status=status.HTTP_200_OK)


class SendCredentialsView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from django.core.mail import send_mail
        import secrets
        import string

        email = request.data.get('email')
        if not email:
            return Response({'detail': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'detail': 'If this email exists in our system, your login credentials have been sent.'}, status=status.HTTP_200_OK)

        # Generate temporary password
        uppercase = string.ascii_uppercase
        lowercase = string.ascii_lowercase
        digits = string.digits
        
        chars = [
            secrets.choice(uppercase),
            secrets.choice(lowercase),
            secrets.choice(digits)
        ]
        all_chars = string.ascii_letters + string.digits
        chars += [secrets.choice(all_chars) for _ in range(7)]
        secrets.SystemRandom().shuffle(chars)
        temp_password = ''.join(chars)

        # Save password
        user.set_password(temp_password)
        user.save()

        # Send credentials email
        subject = "Your Login Credentials - Tendy's Financial"
        message = (
            f"Hello {user.full_name},\n\n"
            f"You requested your login credentials for Tendy's Financial Management System.\n\n"
            f"Here are your access credentials:\n"
            f"  Email: {user.email}\n"
            f"  Password: {temp_password}\n\n"
            f"Please log in and update your password in the Settings page immediately.\n\n"
            f"Best regards,\n"
            f"Tendy Fin Management Team"
        )

        try:
            send_mail(
                subject,
                message,
                None,
                [email],
                fail_silently=False,
            )
        except Exception as e:
            print(f"Failed to send credentials email: {e}")
            return Response({'detail': 'Failed to send credentials. Please contact administrator.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'detail': 'If this email exists in our system, your login credentials have been sent.'}, status=status.HTTP_200_OK)


class BackupDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ['super_admin', 'tenant_admin']:
            return Response(
                {'detail': 'Permission denied. Only administrators can download backups.'},
                status=status.HTTP_403_FORBIDDEN
            )

        from core.backup_manager import get_db_file_path, create_backup
        from django.http import FileResponse, HttpResponse
        from io import StringIO
        from django.core.management import call_command

        db_path = get_db_file_path()
        if db_path and db_path.exists():
            # SQLite is active: Force a quick fresh backup before download to ensure all recent changes are saved
            create_backup(suffix="user_export")
            try:
                response = FileResponse(open(db_path, 'rb'), content_type='application/x-sqlite3')
                response['Content-Disposition'] = 'attachment; filename="tendy_fin_db_backup.sqlite3"'
                return response
            except Exception as e:
                return Response(
                    {'detail': f'Error generating SQLite database download: {str(e)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        else:
            # PostgreSQL is active (or SQLite file is missing): generate a database-independent JSON backup
            try:
                out = StringIO()
                # Run dumpdata for the local application models
                call_command(
                    'dumpdata',
                    'core', 'members', 'finance', 'loans', 'audit', 'reports',
                    indent=2,
                    stdout=out
                )
                json_data = out.getvalue()
                
                response = HttpResponse(json_data, content_type='application/json')
                response['Content-Disposition'] = 'attachment; filename="tendy_fin_db_backup.json"'
                return response
            except Exception as e:
                return Response(
                    {'detail': f'Failed to generate database backup JSON file: {str(e)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )


class CSVBackupDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ['super_admin', 'tenant_admin']:
            return Response(
                {'detail': 'Permission denied. Only administrators can download backups.'},
                status=status.HTTP_403_FORBIDDEN
            )

        import csv
        import io
        import zipfile
        from datetime import datetime
        from django.http import HttpResponse
        
        from core.models import Tenant, User
        from members.models import Member
        from finance.models import Share, Subscription, GroceryContribution
        from loans.models import Loan, LoanRepayment
        from audit.models import AuditLog

        # Restrict tenant_admin to their own organization context
        tenant_ctx = None if request.user.role == 'super_admin' else request.user.tenant

        models_to_export = [
            ('tenants', Tenant),
            ('users', User),
            ('members', Member),
            ('shares', Share),
            ('subscriptions', Subscription),
            ('grocery_contributions', GroceryContribution),
            ('loans', Loan),
            ('loan_repayments', LoanRepayment),
            ('audit_logs', AuditLog),
        ]

        def export_model_to_csv(model_class, current_tenant):
            fields = [field.name for field in model_class._meta.fields]
            
            # Filter querysets strictly by tenant if restricted
            if current_tenant and hasattr(model_class, 'tenant'):
                queryset = model_class.objects.filter(tenant=current_tenant)
            elif current_tenant and model_class == User:
                queryset = model_class.objects.filter(tenant=current_tenant)
            else:
                queryset = model_class.objects.all()

            out = io.StringIO()
            writer = csv.writer(out)
            
            # Write column header
            writer.writerow(fields)
            
            # Write data rows
            for obj in queryset:
                row = []
                for field in fields:
                    val = getattr(obj, field)
                    if hasattr(val, 'pk'):
                        # Output key reference ID
                        val = val.pk
                    row.append(str(val) if val is not None else '')
                writer.writerow(row)
                
            return out.getvalue()

        try:
            zip_buffer = io.BytesIO()
            with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zipf:
                for name, model_class in models_to_export:
                    csv_data = export_model_to_csv(model_class, tenant_ctx)
                    zipf.writestr(f"{name}.csv", csv_data)
            
            zip_buffer.seek(0)
            
            filename = f"tendy_fin_csv_backup_{datetime.now().strftime('%Y-%m-%d')}.zip"
            
            response = HttpResponse(zip_buffer.getvalue(), content_type='application/zip')
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            return response
        except Exception as e:
            return Response(
                {'detail': f'Failed to generate CSV backup zip file: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )




