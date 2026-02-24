"""
BRITS Tickets Models - ACID-compliant booking
"""
import uuid
import random
import string
from django.db import models
from django.utils import timezone
from apps.core.models import TimeStampedModel


def generate_pnr():
    """Generate unique 10-character alphanumeric PNR."""
    chars = string.ascii_uppercase + string.digits
    return ''.join(random.choices(chars, k=10))


class TicketStatus(models.TextChoices):
    PENDING = 'pending', 'Pending Payment'
    CONFIRMED = 'confirmed', 'Confirmed'
    CHECKED_IN = 'checked_in', 'Checked In'
    CANCELLED = 'cancelled', 'Cancelled'
    REFUNDED = 'refunded', 'Refunded'
    NO_SHOW = 'no_show', 'No Show'
    EXPIRED = 'expired', 'Expired'


class BookingSource(models.TextChoices):
    ONLINE = 'online', 'Online (E-Ticket)'
    COUNTER = 'counter', 'Station Counter'
    AGENT = 'agent', 'Agent'
    VENDING = 'vending', 'Vending Machine'
    TTE = 'tte', 'TTE (On-board)'


class PassengerType(models.TextChoices):
    ADULT = 'adult', 'Adult'
    CHILD = 'child', 'Child (5-12 yrs)'
    INFANT = 'infant', 'Infant (0-4 yrs)'
    SENIOR = 'senior', 'Senior Citizen'
    PERSON_WITH_DISABILITY = 'pwd', 'Person with Disability'
    FREEDOM_FIGHTER = 'ff', 'Freedom Fighter'


class Booking(TimeStampedModel):
    """
    Booking groups multiple tickets under one PNR.
    ACID guarantee: seat assignment + payment are atomic.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    pnr = models.CharField(
        max_length=10, unique=True, db_index=True, default=generate_pnr
    )
    booked_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='bookings'
    )
    # Passenger contact for e-ticket
    passenger_name = models.CharField(max_length=200)
    passenger_phone = models.CharField(max_length=20)
    passenger_email = models.EmailField(blank=True)
    passenger_nid = models.CharField(max_length=20, blank=True)

    schedule = models.ForeignKey(
        'railway.Schedule', on_delete=models.PROTECT, related_name='bookings'
    )
    from_station = models.ForeignKey(
        'railway.Station', on_delete=models.PROTECT, related_name='bookings_from'
    )
    to_station = models.ForeignKey(
        'railway.Station', on_delete=models.PROTECT, related_name='bookings_to'
    )

    status = models.CharField(
        max_length=20, choices=TicketStatus.choices,
        default=TicketStatus.PENDING, db_index=True
    )
    booking_source = models.CharField(
        max_length=20, choices=BookingSource.choices,
        default=BookingSource.ONLINE
    )

    # Agent/Counter info
    agent = models.ForeignKey(
        'accounts.AgentProfile', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='bookings'
    )
    vending_machine = models.ForeignKey(
        'accounts.VendingMachine', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='bookings'
    )
    counter_user = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='counter_bookings'
    )

    # Financials
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    service_charge = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    agent_commission = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # Timing
    payment_deadline = models.DateTimeField(null=True, blank=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    cancellation_reason = models.TextField(blank=True)
    refund_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Metadata
    booking_ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_bookings'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['pnr']),
            models.Index(fields=['passenger_phone', 'status']),
            models.Index(fields=['schedule', 'status']),
            models.Index(fields=['booked_by', 'status']),
        ]

    def __str__(self):
        return f"PNR: {self.pnr} | {self.passenger_name} | {self.status}"


class Ticket(TimeStampedModel):
    """
    Individual ticket (one per passenger per booking).
    Seat reservation uses SELECT FOR UPDATE to prevent double-booking.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='tickets')
    schedule = models.ForeignKey(
        'railway.Schedule', on_delete=models.PROTECT, related_name='tickets'
    )
    coach = models.ForeignKey(
        'railway.Coach', on_delete=models.PROTECT, related_name='tickets'
    )
    seat = models.ForeignKey(
        'railway.Seat', on_delete=models.PROTECT, related_name='tickets',
        null=True, blank=True
    )
    from_station = models.ForeignKey(
        'railway.Station', on_delete=models.PROTECT, related_name='tickets_from'
    )
    to_station = models.ForeignKey(
        'railway.Station', on_delete=models.PROTECT, related_name='tickets_to'
    )

    # Passenger details per ticket
    passenger_name = models.CharField(max_length=200)
    passenger_type = models.CharField(
        max_length=10, choices=PassengerType.choices, default=PassengerType.ADULT
    )
    passenger_age = models.PositiveSmallIntegerField(null=True, blank=True)
    passenger_nid = models.CharField(max_length=20, blank=True)

    status = models.CharField(
        max_length=20, choices=TicketStatus.choices,
        default=TicketStatus.PENDING, db_index=True
    )
    fare = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    ticket_number = models.CharField(max_length=20, unique=True, blank=True)

    # TTE verification
    tte_checked = models.BooleanField(default=False)
    tte_checked_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='tte_checked_tickets'
    )
    tte_checked_at = models.DateTimeField(null=True, blank=True)
    tte_remarks = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_tickets'
        indexes = [
            models.Index(fields=['schedule', 'coach', 'seat']),
            models.Index(fields=['booking', 'status']),
        ]
        # Prevent double-booking at DB level
        constraints = [
            models.UniqueConstraint(
                fields=['schedule', 'coach', 'seat'],
                condition=models.Q(status__in=['pending', 'confirmed', 'checked_in']),
                name='unique_active_seat_booking'
            )
        ]

    def save(self, *args, **kwargs):
        if not self.ticket_number:
            self.ticket_number = f"TK{self.booking.pnr}{str(self.id)[:4].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Ticket {self.ticket_number} | {self.passenger_name} | Seat {self.seat}"


class SeatHold(TimeStampedModel):
    """
    Temporary seat hold during payment processing.
    Released after BRITS_SETTINGS['SEAT_HOLD_MINUTES'] minutes.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seat = models.ForeignKey('railway.Seat', on_delete=models.CASCADE, related_name='holds')
    schedule = models.ForeignKey('railway.Schedule', on_delete=models.CASCADE, related_name='holds')
    held_by = models.ForeignKey(
        'accounts.User', null=True, blank=True, on_delete=models.SET_NULL
    )
    session_key = models.CharField(max_length=64, db_index=True)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        db_table = 'brits_seat_holds'
        unique_together = ['seat', 'schedule']

    def is_expired(self):
        return timezone.now() > self.expires_at

    def __str__(self):
        return f"Hold: {self.seat} for {self.schedule} expires {self.expires_at}"


class CancellationPolicy(TimeStampedModel):
    """Time-based cancellation refund policy."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    hours_before_departure = models.PositiveIntegerField()  # Min hours remaining
    refund_percent = models.DecimalField(max_digits=5, decimal_places=2)
    description = models.CharField(max_length=200)

    class Meta:
        db_table = 'brits_cancellation_policy'
        ordering = ['-hours_before_departure']

    def __str__(self):
        return f">={self.hours_before_departure}h before: {self.refund_percent}% refund"


class TTEVerification(TimeStampedModel):
    """TTE ticket verification log."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='tte_verifications')
    tte_user = models.ForeignKey('accounts.User', on_delete=models.PROTECT, related_name='verifications')
    schedule = models.ForeignKey('railway.Schedule', on_delete=models.PROTECT)
    station = models.ForeignKey('railway.Station', on_delete=models.PROTECT)
    verified_at = models.DateTimeField(default=timezone.now)
    result = models.CharField(
        max_length=20,
        choices=[
            ('valid', 'Valid'),
            ('invalid', 'Invalid'),
            ('no_seat', 'No Seat - Penalty Collected'),
            ('wrong_class', 'Wrong Class'),
        ]
    )
    penalty_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    remarks = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_tte_verifications'
        ordering = ['-verified_at']

    def __str__(self):
        return f"TTE Check: {self.ticket} -> {self.result}"
