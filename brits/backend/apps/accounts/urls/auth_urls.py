from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from apps.accounts.views import LoginView, LogoutView, ChangePasswordView, ProfileView

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('me/', ProfileView.as_view(), name='profile'),
]
