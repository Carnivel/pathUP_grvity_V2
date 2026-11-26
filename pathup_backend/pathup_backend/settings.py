"""
Settings dispatcher for pathup_backend.
Loads settings_prod if DJANGO_ENV or ENVIRONMENT is set to 'production',
otherwise defaults to settings_dev for local development.
"""

import os
from dotenv import load_dotenv

# Load .env variables before checking environment
load_dotenv()

_raw_env = os.environ.get('DJANGO_ENV', os.environ.get('ENVIRONMENT', 'development')).strip().lower()

if _raw_env in ('production', 'prod', 'live'):
    from .settings_prod import *
elif _raw_env in ('development', 'dev', 'local'):
    from .settings_dev import *
else:
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured(
        f"Unknown DJANGO_ENV/ENVIRONMENT '{_raw_env}'. Must be 'production' or 'development'."
    )
