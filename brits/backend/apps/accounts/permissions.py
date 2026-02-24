"""
BRITS Custom DRF Permissions
"""
from rest_framework.permissions import BasePermission
from .models import Portal, MenuModule


class IsCentralAdmin(BasePermission):
    """Only Central Admin portal users or superusers."""
    message = 'Central Admin access required.'

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            (request.user.is_superuser or request.user.portal == Portal.CENTRAL_ADMIN)
        )


class IsAdminOrAbove(BasePermission):
    """Central Admin or Admin portal users."""
    ADMIN_PORTALS = {Portal.CENTRAL_ADMIN, Portal.ADMIN}
    message = 'Admin access required.'

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            (request.user.is_superuser or request.user.portal in self.ADMIN_PORTALS)
        )


class IsStationStaff(BasePermission):
    """Station admin or counter staff."""
    STATION_PORTALS = {
        Portal.CENTRAL_ADMIN, Portal.ADMIN,
        Portal.STATION_ADMIN, Portal.STATION_COUNTER
    }

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            (request.user.is_superuser or request.user.portal in self.STATION_PORTALS)
        )


class IsTTE(BasePermission):
    """TTE portal users."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            (request.user.is_superuser or request.user.portal == Portal.TTE)
        )


class IsAgent(BasePermission):
    """Agent portal users."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            (request.user.is_superuser or request.user.portal == Portal.AGENT)
        )


class HasMenuPermission(BasePermission):
    """
    Checks if a user has a specific menu module permission.
    Usage: permission_classes = [IsAuthenticated, HasMenuPermission('ticket_management', 'create')]
    """
    def __init__(self, module: str, action: str = 'view'):
        self.module = module
        self.action = action

    def has_permission(self, request, view):
        if request.user.is_superuser:
            return True
        return request.user.has_module_permission(self.module, self.action)

    def __call__(self):
        return self
