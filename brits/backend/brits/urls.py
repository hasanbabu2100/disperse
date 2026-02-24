"""
BRITS Root URL Configuration
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerUIView

urlpatterns = [
    path('admin/', admin.site.urls),

    # API Documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerUIView.as_view(url_name='schema'), name='swagger-ui'),

    # API v1
    path('api/v1/', include([
        path('auth/', include('apps.accounts.urls.auth_urls')),
        path('users/', include('apps.accounts.urls.user_urls')),
        path('roles/', include('apps.accounts.urls.role_urls')),
        path('railway/', include('apps.railway.urls')),
        path('tickets/', include('apps.tickets.urls')),
        path('payments/', include('apps.payments.urls')),
        path('portal/', include('apps.accounts.urls.portal_urls')),
    ])),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Customize admin site
admin.site.site_header = "BRITS Central Administration"
admin.site.site_title = "BRITS Admin"
admin.site.index_title = "Bangladesh Railway Integrated Ticketing System"
