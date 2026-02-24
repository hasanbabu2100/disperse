from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.accounts.views import RoleViewSet, IPWhitelistViewSet, AgentViewSet, VendingMachineViewSet

router = DefaultRouter()
router.register('roles', RoleViewSet, basename='roles')
router.register('ip-whitelist', IPWhitelistViewSet, basename='ip-whitelist')
router.register('agents', AgentViewSet, basename='agents')
router.register('vending-machines', VendingMachineViewSet, basename='vending-machines')

urlpatterns = [path('', include(router.urls))]
