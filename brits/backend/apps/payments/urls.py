from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PaymentViewSet, RefundViewSet, PaymentInitiateView, PaymentCallbackView

router = DefaultRouter()
router.register('transactions', PaymentViewSet, basename='payments')
router.register('refunds', RefundViewSet, basename='refunds')

urlpatterns = [
    path('', include(router.urls)),
    path('initiate/', PaymentInitiateView.as_view(), name='payment-initiate'),
    path('callback/', PaymentCallbackView.as_view(), name='payment-callback'),
]
