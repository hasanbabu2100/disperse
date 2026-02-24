from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StationViewSet, TrainViewSet, ScheduleViewSet, FareMatrixViewSet, TrainSearchView

router = DefaultRouter()
router.register('stations', StationViewSet, basename='stations')
router.register('trains', TrainViewSet, basename='trains')
router.register('schedules', ScheduleViewSet, basename='schedules')
router.register('fares', FareMatrixViewSet, basename='fares')

urlpatterns = [
    path('', include(router.urls)),
    path('search/', TrainSearchView.as_view(), name='train-search'),
]
