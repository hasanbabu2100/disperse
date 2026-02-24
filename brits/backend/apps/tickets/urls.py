from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import BookingViewSet, SeatMapView, SeatHoldView, TTEVerifyView, CancellationPolicyViewSet

router = DefaultRouter()
router.register('bookings', BookingViewSet, basename='bookings')
router.register('cancellation-policy', CancellationPolicyViewSet, basename='cancellation-policy')

urlpatterns = [
    path('', include(router.urls)),
    path('seats/', SeatMapView.as_view(), name='seat-map'),
    path('hold/', SeatHoldView.as_view(), name='seat-hold'),
    path('tte/verify/', TTEVerifyView.as_view(), name='tte-verify'),
]
