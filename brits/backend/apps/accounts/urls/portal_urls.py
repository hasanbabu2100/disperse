from django.urls import path
from apps.accounts.views import PortalMenuView, AuditLogListView

urlpatterns = [
    path('menu/', PortalMenuView.as_view(), name='portal-menu'),
    path('audit-log/', AuditLogListView.as_view(), name='audit-log'),
]
