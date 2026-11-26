"""
Development settings for pathup_backend.
Used for local development without strict HTTPS, HSTS, or secure cookie flags.
"""

import os
from django.core.exceptions import ImproperlyConfigured
from .settings_base import *

# Guard: Prevent accidental execution if environment is explicitly marked as production
if os.environ.get('DJANGO_ENV', '').lower() in ('production', 'prod', 'live') or    os.environ.get('ENVIRONMENT', '').lower() in ('production', 'prod', 'live'):
    raise ImproperlyConfigured(
        "CRITICAL ERROR: Refusing to load settings_dev when DJANGO_ENV/ENVIRONMENT is set to production!"
    )

DEBUG = True

# Development fallback secret key (for local dev only)
SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    'django-insecure-m+a38q@0r_@r-$17p(f2^2_7j39%6_y1q&q1h4u@$e9#f-2@_m'
)

ALLOWED_HOSTS = ['*']

# Relaxed CORS for local frontend development
CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

CSRF_TRUSTED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Development cookie flags (unsecure for localhost HTTP)
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
SESSION_COOKIE_HTTPONLY = True

# Disable SSL redirect & HSTS for local development
SECURE_SSL_REDIRECT = False
SECURE_HSTS_SECONDS = 0
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
SECURE_HSTS_PRELOAD = False

# Content framing protection
X_FRAME_OPTIONS = 'DENY'
