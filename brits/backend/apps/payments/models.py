"""BRITS Payment Models"""
import uuid
from django.db import models
from apps.core.models import TimeStampedModel


class PaymentMethod(models.TextChoices):
    BKASH = 'bkash', 'bKash'
    NAGAD = 'nagad', 'Nagad'
    ROCKET = 'rocket', 'Rocket'
    CARD = 'card', 'Debit/Credit Card'
    CASH = 'cash', 'Cash'
    AGENT_CREDIT = 'agent_credit', 'Agent Credit'
    BANK_TRANSFER = 'bank_transfer', 'Bank Transfer'


class PaymentStatus(models.TextChoices):
    INITIATED = 'initiated', 'Initiated'
    PENDING = 'pending', 'Pending'
    SUCCESS = 'success', 'Success'
    FAILED = 'failed', 'Failed'
    REFUNDED = 'refunded', 'Refunded'
    PARTIAL_REFUND = 'partial_refund', 'Partial Refund'
    CANCELLED = 'cancelled', 'Cancelled'


class Payment(TimeStampedModel):
    """Payment transaction record."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking = models.ForeignKey(
        'tickets.Booking', on_delete=models.PROTECT, related_name='payments'
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    method = models.CharField(max_length=20, choices=PaymentMethod.choices)
    status = models.CharField(
        max_length=20, choices=PaymentStatus.choices,
        default=PaymentStatus.INITIATED, db_index=True
    )
    gateway_transaction_id = models.CharField(max_length=200, blank=True, db_index=True)
    gateway_response = models.JSONField(default=dict, blank=True)
    processed_by = models.ForeignKey(
        'accounts.User', null=True, blank=True, on_delete=models.SET_NULL
    )
    processed_at = models.DateTimeField(null=True, blank=True)
    remarks = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_payments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['booking', 'status']),
            models.Index(fields=['gateway_transaction_id']),
        ]

    def __str__(self):
        return f"Payment {self.id} | {self.booking.pnr} | ৳{self.amount} | {self.status}"


class Refund(TimeStampedModel):
    """Refund record for cancelled bookings."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    payment = models.ForeignKey(Payment, on_delete=models.PROTECT, related_name='refunds')
    booking = models.ForeignKey(
        'tickets.Booking', on_delete=models.PROTECT, related_name='refunds'
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending'), ('processed', 'Processed'), ('failed', 'Failed')
        ],
        default='pending'
    )
    refund_method = models.CharField(max_length=20, choices=PaymentMethod.choices)
    gateway_refund_id = models.CharField(max_length=200, blank=True)
    processed_by = models.ForeignKey(
        'accounts.User', null=True, blank=True, on_delete=models.SET_NULL
    )
    processed_at = models.DateTimeField(null=True, blank=True)
    remarks = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_refunds'
        ordering = ['-created_at']

    def __str__(self):
        return f"Refund {self.id} | PNR:{self.booking.pnr} | ৳{self.amount}"
