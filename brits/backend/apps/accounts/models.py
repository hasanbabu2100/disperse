"""
BRITS Accounts Models
- Custom User model
- Roles & Permissions (RBAC with Menu Permissions)
- IP Whitelist for Vending Machines, Agents, Stations
- Audit Log
"""
import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.utils import timezone
from apps.core.models import TimeStampedModel


# ─────────────────────────────────────────────
# Portal / Module Definitions
# ─────────────────────────────────────────────
class Portal(models.TextChoices):
    CENTRAL_ADMIN = 'central_admin', 'Central Admin Panel'
    ADMIN = 'admin', 'Admin Panel'
    STATION_ADMIN = 'station_admin', 'Station Admin Panel'
    STATION_COUNTER = 'station_counter', 'Station Counter Panel'
    TTE = 'tte', 'TTE Panel'
    VENDING = 'vending', 'Vending Machine'
    AGENT = 'agent', 'Agent Panel'
    E_TICKET = 'e_ticket', 'E-Ticket (Self Service)'


class MenuModule(models.TextChoices):
    # Core admin modules
    DASHBOARD = 'dashboard', 'Dashboard'
    USER_MANAGEMENT = 'user_management', 'User Management'
    ROLE_MANAGEMENT = 'role_management', 'Role Management'
    IP_MANAGEMENT = 'ip_management', 'IP Management'
    TRAIN_MANAGEMENT = 'train_management', 'Train Management'
    STATION_MANAGEMENT = 'station_management', 'Station Management'
    ROUTE_MANAGEMENT = 'route_management', 'Route Management'
    SCHEDULE_MANAGEMENT = 'schedule_management', 'Schedule Management'
    FARE_MANAGEMENT = 'fare_management', 'Fare Management'
    TICKET_MANAGEMENT = 'ticket_management', 'Ticket Management'
    BOOKING_MANAGEMENT = 'booking_management', 'Booking Management'
    CANCELLATION_MANAGEMENT = 'cancellation_management', 'Cancellation Management'
    PAYMENT_MANAGEMENT = 'payment_management', 'Payment Management'
    AGENT_MANAGEMENT = 'agent_management', 'Agent Management'
    VENDING_MANAGEMENT = 'vending_management', 'Vending Machine Management'
    TTE_MANAGEMENT = 'tte_management', 'TTE Management'
    REPORT_REVENUE = 'report_revenue', 'Revenue Reports'
    REPORT_OCCUPANCY = 'report_occupancy', 'Occupancy Reports'
    REPORT_AUDIT = 'report_audit', 'Audit Reports'
    SYSTEM_SETTINGS = 'system_settings', 'System Settings'
    # Portal-specific modules
    TTE_VERIFY = 'tte_verify', 'Ticket Verification'
    TTE_ASSIGN = 'tte_assign', 'Journey Assignment'
    COUNTER_BOOKING = 'counter_booking', 'Counter Booking'
    COUNTER_CANCELLATION = 'counter_cancellation', 'Counter Cancellation'
    COUNTER_REPRINT = 'counter_reprint', 'Ticket Reprint'
    AGENT_BOOKING = 'agent_booking', 'Agent Booking'
    AGENT_HISTORY = 'agent_history', 'Booking History'
    AGENT_COMMISSION = 'agent_commission', 'Commission Statement'
    VENDING_BOOKING = 'vending_booking', 'Vending Booking'
    STATION_REPORTS = 'station_reports', 'Station Reports'
    STATION_OPERATIONS = 'station_operations', 'Station Operations'


# ─────────────────────────────────────────────
# Role & Permission Models
# ─────────────────────────────────────────────
class Role(TimeStampedModel):
    """Role definition with portal and menu permissions."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True)
    code = models.SlugField(max_length=50, unique=True)
    description = models.TextField(blank=True)
    portal = models.CharField(max_length=30, choices=Portal.choices)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'brits_roles'
        ordering = ['portal', 'name']

    def __str__(self):
        return f"{self.name} ({self.get_portal_display()})"


class RoleMenuPermission(TimeStampedModel):
    """Which menu modules a role can access."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name='menu_permissions')
    module = models.CharField(max_length=50, choices=MenuModule.choices)
    can_view = models.BooleanField(default=True)
    can_create = models.BooleanField(default=False)
    can_edit = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)
    can_export = models.BooleanField(default=False)

    class Meta:
        db_table = 'brits_role_menu_permissions'
        unique_together = ['role', 'module']

    def __str__(self):
        return f"{self.role.name} -> {self.module}"


# ─────────────────────────────────────────────
# Custom User Manager & Model
# ─────────────────────────────────────────────
class UserManager(BaseUserManager):
    def create_user(self, username, email, password=None, **extra_fields):
        if not username:
            raise ValueError('Username is required')
        email = self.normalize_email(email)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('portal', Portal.CENTRAL_ADMIN)
        return self.create_user(username, email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):
    """
    BRITS Custom User - supports all portal types.
    Role & menu permissions controlled by Central Admin Panel.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=150, unique=True, db_index=True)
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=20, blank=True)
    nid = models.CharField(max_length=20, blank=True, verbose_name='National ID')
    photo = models.ImageField(upload_to='users/', blank=True, null=True)

    portal = models.CharField(
        max_length=30, choices=Portal.choices,
        default=Portal.E_TICKET, db_index=True
    )
    role = models.ForeignKey(
        Role, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='users'
    )

    # Station/Agent/TTE assignments
    station = models.ForeignKey(
        'railway.Station', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='users'
    )
    agent_profile = models.OneToOneField(
        'AgentProfile', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='user_account'
    )

    is_active = models.BooleanField(default=True, db_index=True)
    is_staff = models.BooleanField(default=False)
    last_login_ip = models.GenericIPAddressField(null=True, blank=True)
    last_portal = models.CharField(max_length=30, blank=True)
    force_password_change = models.BooleanField(default=False)

    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = ['email', 'full_name']
    objects = UserManager()

    class Meta:
        db_table = 'brits_users'
        ordering = ['full_name']

    def __str__(self):
        return f"{self.full_name} ({self.username})"

    def get_menu_permissions(self):
        """Return the user's menu permissions via their role."""
        if not self.role:
            return {}
        perms = {}
        for mp in self.role.menu_permissions.select_related('role'):
            perms[mp.module] = {
                'view': mp.can_view,
                'create': mp.can_create,
                'edit': mp.can_edit,
                'delete': mp.can_delete,
                'export': mp.can_export,
            }
        return perms

    def has_module_permission(self, module, action='view'):
        """Check if user can perform action on a menu module."""
        if self.is_superuser:
            return True
        perms = self.get_menu_permissions()
        module_perms = perms.get(module, {})
        return module_perms.get(action, False)


# ─────────────────────────────────────────────
# IP Whitelist
# ─────────────────────────────────────────────
class IPWhitelistType(models.TextChoices):
    VENDING_MACHINE = 'vending', 'Vending Machine'
    AGENT = 'agent', 'Agent'
    STATION_ADMIN = 'station_admin', 'Station Admin'
    STATION_COUNTER = 'station_counter', 'Station Counter'
    ADMIN = 'admin', 'Admin Panel'


class IPWhitelist(TimeStampedModel):
    """
    IP Whitelist for portal access control.
    Vending machines, agents, station panels verified against this.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ip_address = models.GenericIPAddressField(db_index=True)
    ip_type = models.CharField(max_length=20, choices=IPWhitelistType.choices, db_index=True)
    label = models.CharField(max_length=200)  # e.g., "Dhaka Station Counter #3"
    station = models.ForeignKey(
        'railway.Station', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='ip_whitelist'
    )
    vending_machine = models.ForeignKey(
        'VendingMachine', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='ip_whitelist'
    )
    user = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='ip_whitelist'
    )
    is_active = models.BooleanField(default=True, db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_ip_whitelist'
        unique_together = ['ip_address', 'ip_type']

    def __str__(self):
        return f"{self.ip_address} ({self.get_ip_type_display()}) - {self.label}"


# ─────────────────────────────────────────────
# Agent Profile
# ─────────────────────────────────────────────
class AgentProfile(TimeStampedModel):
    """Agent registration and commission tracking."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    agent_code = models.CharField(max_length=20, unique=True, db_index=True)
    business_name = models.CharField(max_length=200)
    trade_license = models.CharField(max_length=50, blank=True)
    contact_person = models.CharField(max_length=200)
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    address = models.TextField()
    commission_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=2.00
    )
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    current_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    station = models.ForeignKey(
        'railway.Station', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='agents'
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'brits_agents'
        ordering = ['agent_code']

    def __str__(self):
        return f"{self.agent_code} - {self.business_name}"


# ─────────────────────────────────────────────
# Vending Machine
# ─────────────────────────────────────────────
class VendingMachine(TimeStampedModel):
    """Registered vending machines with IP-based authentication."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    machine_code = models.CharField(max_length=20, unique=True, db_index=True)
    label = models.CharField(max_length=200)
    station = models.ForeignKey(
        'railway.Station', on_delete=models.PROTECT, related_name='vending_machines'
    )
    assigned_ips = models.ManyToManyField(
        IPWhitelist, related_name='vending_machines_assigned',
        blank=True
    )
    is_active = models.BooleanField(default=True)
    last_heartbeat = models.DateTimeField(null=True, blank=True)
    firmware_version = models.CharField(max_length=50, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_vending_machines'
        ordering = ['station', 'machine_code']

    def __str__(self):
        return f"{self.machine_code} @ {self.station}"


# ─────────────────────────────────────────────
# Audit Log
# ─────────────────────────────────────────────
class AuditLog(models.Model):
    """Immutable audit trail for all critical actions."""
    id = models.BigAutoField(primary_key=True)
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)
    user = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='audit_logs'
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    portal = models.CharField(max_length=30, blank=True)
    action = models.CharField(max_length=100, db_index=True)
    resource_type = models.CharField(max_length=100, blank=True)
    resource_id = models.CharField(max_length=100, blank=True)
    details = models.JSONField(default=dict)
    status = models.CharField(max_length=20, default='success')  # success/failure/error

    class Meta:
        db_table = 'brits_audit_log'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['user', 'timestamp']),
            models.Index(fields=['action', 'timestamp']),
            models.Index(fields=['resource_type', 'resource_id']),
        ]

    def __str__(self):
        return f"{self.timestamp} | {self.action} | {self.user}"
