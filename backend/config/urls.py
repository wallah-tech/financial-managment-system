import os
from django.conf import settings
from django.contrib import admin
from django.urls import path, include, re_path
from django.shortcuts import render
from django.views.static import serve

def index_view(request):
    """Renders the main entry point of the React Vite single-page application."""
    return render(request, 'index.html')

urlpatterns = [
    # Admin Panel
    path('admin/', admin.site.urls),
    
    # API endpoints
    path('api/auth/', include('core.urls')),
    path('api/', include('members.urls')),
    path('api/', include('finance.urls')),
    path('api/', include('loans.urls')),
    path('api/', include('audit.urls')),
    path('api/', include('reports.urls')),
    
    # Serve compiled static assets from dist/assets (Vite JS/CSS bundles)
    re_path(r'^assets/(?P<path>.*)$', serve, {
        'document_root': os.path.join(settings.DIST_DIR, 'assets') if hasattr(settings, 'DIST_DIR') else os.path.join(settings.BASE_DIR.parent, 'dist', 'assets')
    }),
    
    # Serve root-level files from the built frontend (e.g. favicons, robots.txt)
    re_path(r'^(?P<path>(?:favicon\.ico|favicon\.svg|robots\.txt|vite\.svg))$', serve, {
        'document_root': settings.DIST_DIR if hasattr(settings, 'DIST_DIR') else os.path.join(settings.BASE_DIR.parent, 'dist')
    }),
    
    # Serve Django Admin's collected static files under /static/
    re_path(r'^static/(?P<path>.*)$', serve, {
        'document_root': settings.STATIC_ROOT
    }),
    
    # Catch-all: Route all other requests to the React SPA index_view
    # This enables React Router's client-side routing (e.g. /loans, /reports) to work on browser reloads!
    re_path(r'^.*$', index_view, name='index'),
]
