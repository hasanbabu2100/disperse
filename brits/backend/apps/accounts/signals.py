"""BRITS Accounts Signals"""
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import User, Portal


@receiver(post_save, sender=User)
def setup_user_defaults(sender, instance, created, **kwargs):
    """Set default portal-specific configurations for new users."""
    if created:
        pass  # Future: send welcome email, setup default preferences
