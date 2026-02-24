"""
BRITS Accounts Views - Authentication, User, Role, IP, Agent, Vending Machine
"""
from django.contrib.auth import authenticate
from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, generics, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts.middleware import get_client_ip
from .models import (User, Role, RoleMenuPermission, IPWhitelist,
                     AgentProfile, VendingMachine, AuditLog)
from .serializers import (
    LoginSerializer, UserProfileSerializer, UserListSerializer,
    UserCreateSerializer, RoleSerializer, RoleWriteSerializer,
    IPWhitelistSerializer, AgentProfileSerializer, VendingMachineSerializer
)
from .permissions import IsCentralAdmin, IsAdminOrAbove, HasMenuPermission


class LoginView(generics.GenericAPIView):
    """
    Unified login endpoint for all portals.
    Validates portal access and IP whitelist for restricted portals.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = LoginSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        portal = serializer.validated_data['portal']
        client_ip = get_client_ip(request)

        # Update user metadata
        user.last_login_ip = client_ip
        user.last_portal = portal
        user.last_login = timezone.now()
        user.save(update_fields=['last_login_ip', 'last_portal', 'last_login'])

        # Generate tokens
        refresh = RefreshToken.for_user(user)
        refresh['portal'] = portal
        refresh['full_name'] = user.full_name

        # Audit log
        AuditLog.objects.create(
            user=user, ip_address=client_ip, portal=portal,
            action='LOGIN', status='success',
            details={'portal': portal}
        )

        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserProfileSerializer(user).data,
            'force_password_change': user.force_password_change,
        })


class LogoutView(generics.GenericAPIView):
    """Blacklist refresh token on logout."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
        except Exception:
            pass

        AuditLog.objects.create(
            user=request.user,
            ip_address=get_client_ip(request),
            portal=request.headers.get('X-Portal', ''),
            action='LOGOUT', status='success'
        )
        return Response({'detail': 'Logged out successfully.'})


class ChangePasswordView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        current = request.data.get('current_password')
        new_pass = request.data.get('new_password')
        confirm = request.data.get('confirm_password')

        if not authenticate(username=request.user.username, password=current):
            return Response({'error': 'Current password is incorrect.'}, status=400)
        if new_pass != confirm:
            return Response({'error': 'Passwords do not match.'}, status=400)
        if len(new_pass) < 8:
            return Response({'error': 'Password must be at least 8 characters.'}, status=400)

        request.user.set_password(new_pass)
        request.user.force_password_change = False
        request.user.save()
        return Response({'detail': 'Password changed successfully.'})


class ProfileView(generics.RetrieveUpdateAPIView):
    """Current user's profile."""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_object(self):
        return self.request.user


class UserViewSet(viewsets.ModelViewSet):
    """User management - Central Admin only."""
    permission_classes = [permissions.IsAuthenticated, IsCentralAdmin]
    queryset = User.objects.select_related('role', 'station').order_by('full_name')
    filterset_fields = ['portal', 'is_active', 'station']
    search_fields = ['username', 'full_name', 'email', 'phone']

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        if self.action == 'list':
            return UserListSerializer
        return UserProfileSerializer

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        return Response({'is_active': user.is_active})

    @action(detail=True, methods=['post'])
    def reset_password(self, request, pk=None):
        user = self.get_object()
        new_password = request.data.get('password', 'Bangladesh@2024')
        user.set_password(new_password)
        user.force_password_change = True
        user.save()
        return Response({'detail': 'Password reset. User must change on next login.'})


class RoleViewSet(viewsets.ModelViewSet):
    """Role management with menu permissions."""
    permission_classes = [permissions.IsAuthenticated, IsCentralAdmin]
    queryset = Role.objects.prefetch_related('menu_permissions').order_by('portal', 'name')
    filterset_fields = ['portal', 'is_active']
    search_fields = ['name', 'code']

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return RoleWriteSerializer
        return RoleSerializer

    @action(detail=True, methods=['get'])
    def permissions_matrix(self, request, pk=None):
        role = self.get_object()
        return Response(RoleSerializer(role).data)


class IPWhitelistViewSet(viewsets.ModelViewSet):
    """IP whitelist management for portal access control."""
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]
    queryset = IPWhitelist.objects.select_related('station', 'user').order_by('ip_type', 'ip_address')
    serializer_class = IPWhitelistSerializer
    filterset_fields = ['ip_type', 'is_active', 'station']
    search_fields = ['ip_address', 'label']

    @action(detail=False, methods=['post'])
    def verify(self, request):
        """Verify if an IP is whitelisted for a given portal type."""
        ip = request.data.get('ip_address', get_client_ip(request))
        ip_type = request.data.get('ip_type')
        try:
            entry = IPWhitelist.objects.get(ip_address=ip, ip_type=ip_type, is_active=True)
            return Response({
                'allowed': True,
                'label': entry.label,
                'entry': IPWhitelistSerializer(entry).data
            })
        except IPWhitelist.DoesNotExist:
            return Response({'allowed': False}, status=403)


class AgentViewSet(viewsets.ModelViewSet):
    """Agent profile management."""
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]
    queryset = AgentProfile.objects.select_related('station').order_by('agent_code')
    serializer_class = AgentProfileSerializer
    filterset_fields = ['is_active', 'station']
    search_fields = ['agent_code', 'business_name', 'contact_person', 'phone']

    @action(detail=True, methods=['post'])
    def credit_deposit(self, request, pk=None):
        agent = self.get_object()
        amount = request.data.get('amount', 0)
        try:
            amount = float(amount)
            if amount <= 0:
                raise ValueError
        except (ValueError, TypeError):
            return Response({'error': 'Invalid amount.'}, status=400)

        with transaction.atomic():
            agent.current_balance += amount
            agent.save()

        return Response({'balance': agent.current_balance})


class VendingMachineViewSet(viewsets.ModelViewSet):
    """Vending machine registry."""
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]
    queryset = VendingMachine.objects.select_related('station').order_by('machine_code')
    serializer_class = VendingMachineSerializer
    filterset_fields = ['is_active', 'station']
    search_fields = ['machine_code', 'label']

    @action(detail=True, methods=['post'])
    def heartbeat(self, request, pk=None):
        machine = self.get_object()
        machine.last_heartbeat = timezone.now()
        machine.save(update_fields=['last_heartbeat'])
        return Response({'status': 'ok', 'timestamp': machine.last_heartbeat})


class AuditLogListView(generics.ListAPIView):
    """Audit log viewer for Central Admin."""
    permission_classes = [permissions.IsAuthenticated, IsCentralAdmin]
    queryset = AuditLog.objects.select_related('user').order_by('-timestamp')
    filterset_fields = ['portal', 'action', 'status']
    search_fields = ['user__username', 'action', 'ip_address', 'resource_type']


class PortalMenuView(generics.GenericAPIView):
    """Returns the menu structure for the authenticated user's portal."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({
            'portal': user.portal,
            'role': user.role.name if user.role else 'Superuser',
            'menu_permissions': user.get_menu_permissions(),
        })
