"""
BRITS Accounts Serializers
"""
from django.contrib.auth import authenticate
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User, Role, RoleMenuPermission, IPWhitelist, AgentProfile, VendingMachine, Portal


class RoleMenuPermissionSerializer(serializers.ModelSerializer):
    module_display = serializers.CharField(source='get_module_display', read_only=True)

    class Meta:
        model = RoleMenuPermission
        fields = ['module', 'module_display', 'can_view', 'can_create',
                  'can_edit', 'can_delete', 'can_export']


class RoleSerializer(serializers.ModelSerializer):
    menu_permissions = RoleMenuPermissionSerializer(many=True, read_only=True)
    portal_display = serializers.CharField(source='get_portal_display', read_only=True)
    user_count = serializers.SerializerMethodField()

    class Meta:
        model = Role
        fields = ['id', 'name', 'code', 'description', 'portal', 'portal_display',
                  'is_active', 'menu_permissions', 'user_count', 'created_at']

    def get_user_count(self, obj):
        return obj.users.filter(is_active=True).count()


class RoleWriteSerializer(serializers.ModelSerializer):
    menu_permissions = RoleMenuPermissionSerializer(many=True, required=False)

    class Meta:
        model = Role
        fields = ['name', 'code', 'description', 'portal', 'is_active', 'menu_permissions']

    def create(self, validated_data):
        perms_data = validated_data.pop('menu_permissions', [])
        role = Role.objects.create(**validated_data)
        for perm in perms_data:
            RoleMenuPermission.objects.create(role=role, **perm)
        return role

    def update(self, instance, validated_data):
        perms_data = validated_data.pop('menu_permissions', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if perms_data is not None:
            instance.menu_permissions.all().delete()
            for perm in perms_data:
                RoleMenuPermission.objects.create(role=instance, **perm)
        return instance


class UserProfileSerializer(serializers.ModelSerializer):
    role_detail = RoleSerializer(source='role', read_only=True)
    portal_display = serializers.CharField(source='get_portal_display', read_only=True)
    station_name = serializers.CharField(source='station.name', read_only=True)
    menu_permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'full_name', 'phone', 'nid',
            'portal', 'portal_display', 'role', 'role_detail',
            'station', 'station_name', 'is_active', 'last_login',
            'last_login_ip', 'menu_permissions', 'force_password_change'
        ]
        read_only_fields = ['id', 'last_login', 'last_login_ip', 'menu_permissions']

    def get_menu_permissions(self, obj):
        return obj.get_menu_permissions()


class UserListSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source='role.name', read_only=True)
    portal_display = serializers.CharField(source='get_portal_display', read_only=True)
    station_name = serializers.CharField(source='station.name', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'full_name', 'email', 'phone',
                  'portal', 'portal_display', 'role_name', 'station_name',
                  'is_active', 'last_login', 'created_at']


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'full_name', 'phone', 'nid',
                  'portal', 'role', 'station', 'password', 'confirm_password']

    def validate(self, data):
        if data['password'] != data.pop('confirm_password'):
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return data

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.force_password_change = True
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)
    portal = serializers.ChoiceField(choices=Portal.choices)

    def validate(self, data):
        user = authenticate(username=data['username'], password=data['password'])
        if not user:
            raise serializers.ValidationError('Invalid credentials.')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled.')
        # Validate portal access
        if not user.is_superuser and user.portal != data['portal']:
            raise serializers.ValidationError(
                f'You do not have access to the {data["portal"]} portal.'
            )
        data['user'] = user
        return data


class IPWhitelistSerializer(serializers.ModelSerializer):
    ip_type_display = serializers.CharField(source='get_ip_type_display', read_only=True)
    station_name = serializers.CharField(source='station.name', read_only=True)

    class Meta:
        model = IPWhitelist
        fields = ['id', 'ip_address', 'ip_type', 'ip_type_display', 'label',
                  'station', 'station_name', 'user', 'is_active', 'notes', 'created_at']


class AgentProfileSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source='station.name', read_only=True)

    class Meta:
        model = AgentProfile
        fields = ['id', 'agent_code', 'business_name', 'trade_license',
                  'contact_person', 'phone', 'email', 'address',
                  'commission_percent', 'credit_limit', 'current_balance',
                  'station', 'station_name', 'is_active', 'created_at']


class VendingMachineSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source='station.name', read_only=True)

    class Meta:
        model = VendingMachine
        fields = ['id', 'machine_code', 'label', 'station', 'station_name',
                  'is_active', 'last_heartbeat', 'firmware_version', 'notes']
