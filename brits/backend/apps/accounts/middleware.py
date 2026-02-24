"""
BRITS Middleware:
1. IPWhitelistMiddleware - enforces IP restrictions per portal type
2. AuditLogMiddleware - logs all API requests
"""
import logging
from django.http import JsonResponse
from django.utils import timezone
from django.utils.deprecation import MiddlewareMixin

logger = logging.getLogger('apps.accounts')

# Portals that require IP whitelisting
IP_RESTRICTED_PORTALS = {
    'vending': 'vending',
    'agent': 'agent',
    'station_admin': 'station_admin',
    'station_counter': 'station_counter',
}

# URL prefixes that are exempt from IP checking (auth, public e-ticket)
IP_EXEMPT_PREFIXES = [
    '/api/v1/auth/',
    '/api/v1/tickets/search',
    '/api/schema/',
    '/api/docs/',
    '/admin/',
    '/static/',
    '/media/',
]


def get_client_ip(request):
    """Extract real client IP from request headers."""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', '')


class IPWhitelistMiddleware(MiddlewareMixin):
    """
    Enforces IP-based access control for restricted portals.
    Vending machines, agents, station admin, and station counters
    must originate from whitelisted IPs stored in the database.
    """

    def process_request(self, request):
        # Skip exempt paths
        path = request.path
        for prefix in IP_EXEMPT_PREFIXES:
            if path.startswith(prefix):
                return None

        # Only check authenticated requests with portal header
        portal = request.headers.get('X-Portal', '')
        if not portal or portal not in IP_RESTRICTED_PORTALS:
            return None

        # Import here to avoid circular imports during startup
        from apps.accounts.models import IPWhitelist

        client_ip = get_client_ip(request)
        ip_type = IP_RESTRICTED_PORTALS[portal]

        try:
            whitelist_entry = IPWhitelist.objects.get(
                ip_address=client_ip,
                ip_type=ip_type,
                is_active=True
            )
            # Attach whitelist entry to request for downstream use
            request.ip_whitelist_entry = whitelist_entry
            request.client_ip = client_ip
        except IPWhitelist.DoesNotExist:
            logger.warning(
                f"IP whitelist violation: portal={portal}, ip={client_ip}, path={path}"
            )
            return JsonResponse(
                {
                    'error': 'Access denied',
                    'detail': 'Your IP address is not authorized to access this portal.',
                    'code': 'IP_NOT_WHITELISTED'
                },
                status=403
            )
        except Exception as e:
            logger.error(f"IP whitelist check error: {e}")
            return None

        return None


class AuditLogMiddleware(MiddlewareMixin):
    """
    Logs all mutating API requests (POST/PUT/PATCH/DELETE) to the audit log.
    """
    AUDIT_METHODS = {'POST', 'PUT', 'PATCH', 'DELETE'}
    SKIP_PATHS = ['/static/', '/media/', '/api/schema/', '/api/docs/']

    def process_response(self, request, response):
        if request.method not in self.AUDIT_METHODS:
            return response
        path = request.path
        for skip in self.SKIP_PATHS:
            if path.startswith(skip):
                return response

        try:
            from apps.accounts.models import AuditLog
            user = getattr(request, 'user', None)
            if user and not user.is_authenticated:
                user = None

            AuditLog.objects.create(
                timestamp=timezone.now(),
                user=user,
                ip_address=get_client_ip(request),
                portal=request.headers.get('X-Portal', ''),
                action=f"{request.method} {path}",
                resource_type=path.split('/')[3] if len(path.split('/')) > 3 else '',
                details={
                    'status_code': response.status_code,
                    'path': path,
                    'method': request.method,
                },
                status='success' if response.status_code < 400 else 'failure'
            )
        except Exception as e:
            logger.error(f"Audit log error: {e}")

        return response
