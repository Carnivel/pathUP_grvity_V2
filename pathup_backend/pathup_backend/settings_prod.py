"""
Production settings for pathup_backend.
Hardened security configuration for production deployment (reverse proxy / HTTPS).
"""

import os
from django.core.exceptions import ImproperlyConfigured
from .settings_base import *

# Never run with DEBUG = True in production
DEBUG = False

# Enforce mandatory, strong production SECRET_KEY at startup
SECRET_KEY = os.environ.get('SECRET_KEY', '').strip()
if not SECRET_KEY:
    raise ImproperlyConfigured(
        "CRITICAL: SECRET_KEY environment variable is missing. "
        "Production deployment requires an explicitly configured, strong SECRET_KEY."
    )
if SECRET_KEY.startswith('django-insecure-') or len(SECRET_KEY) < 50:
    raise ImproperlyConfigured(
        "CRITICAL: Insecure SECRET_KEY detected in production. "
        "Production SECRET_KEY must be at least 50 characters and not start with 'django-insecure-'."
    )

# Allowed hosts configured strictly for production
_env_allowed_hosts = os.environ.get('ALLOWED_HOSTS', '')
if _env_allowed_hosts:
    ALLOWED_HOSTS = [host.strip() for host in _env_allowed_hosts.split(',') if host.strip()]
else:
    ALLOWED_HOSTS = [
        'pathup.in',
        'www.pathup.in',
        'api.pathup.in',
    ]

# Reverse Proxy / SSL Termination Configuration
# Informs Django that requests terminated via trusted reverse proxies (Cloudflare Tunnel / Nginx)
# are HTTPS when X-Forwarded-Proto header is present.
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Redirect all non-HTTPS requests to HTTPS
SECURE_SSL_REDIRECT = os.environ.get('SECURE_SSL_REDIRECT', 'True').lower() in ('true', '1')

# Secure Cookies over HTTPS
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SAMESITE = 'Lax'

# HTTP Strict Transport Security (HSTS)
# Defaults to 0 to prevent irreversible browser caching until production HTTPS certificate
# validation is confirmed. Recommended stages: test with 3600 (1 hour), then 31536000 (1 year).
SECURE_HSTS_SECONDS = int(os.environ.get('SECURE_HSTS_SECONDS', '0'))
SECURE_HSTS_INCLUDE_SUBDOMAINS = os.environ.get('SECURE_HSTS_INCLUDE_SUBDOMAINS', 'False').lower() in ('true', '1')
SECURE_HSTS_PRELOAD = os.environ.get('SECURE_HSTS_PRELOAD', 'False').lower() in ('true', '1')

# Security Headers
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'

# CORS Allowed Origins (strictly defined for frontend production domains)
CORS_ALLOW_ALL_ORIGINS = False
_env_cors = os.environ.get('CORS_ALLOWED_ORIGINS', '')
if _env_cors:
    CORS_ALLOWED_ORIGINS = [origin.strip() for origin in _env_cors.split(',') if origin.strip()]
else:
    CORS_ALLOWED_ORIGINS = [
        'https://pathup.in',
        'https://www.pathup.in',
    ]

# CSRF Trusted Origins (must include scheme https:// for Django 4.0+)
_env_csrf = os.environ.get('CSRF_TRUSTED_ORIGINS', '')
if _env_csrf:
    CSRF_TRUSTED_ORIGINS = [origin.strip() for origin in _env_csrf.split(',') if origin.strip()]
else:
    CSRF_TRUSTED_ORIGINS = [
        'https://pathup.in',
        'https://www.pathup.in',
        'https://api.pathup.in',
    ]
