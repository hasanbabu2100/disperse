"""
BRITS Railway Models
- Stations, Trains, Routes, Schedules, Coaches, Seats, Fares
"""
import uuid
from django.db import models
from apps.core.models import BaseModel, TimeStampedModel


# ─────────────────────────────────────────────
# Station
# ─────────────────────────────────────────────
class Station(BaseModel):
    """Railway station master data."""
    code = models.CharField(max_length=10, unique=True, db_index=True)  # e.g., 'DHAKA'
    name = models.CharField(max_length=200, db_index=True)
    name_bn = models.CharField(max_length=200, blank=True, verbose_name='Name (Bangla)')
    division = models.CharField(max_length=100, blank=True)
    district = models.CharField(max_length=100)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    has_counter = models.BooleanField(default=True)
    has_vending = models.BooleanField(default=False)
    timezone = models.CharField(max_length=50, default='Asia/Dhaka')
    address = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_stations'
        ordering = ['name']

    def __str__(self):
        return f"{self.code} - {self.name}"


# ─────────────────────────────────────────────
# Train
# ─────────────────────────────────────────────
class TrainType(models.TextChoices):
    INTERCITY = 'intercity', 'Intercity Express'
    MAIL = 'mail', 'Mail Train'
    LOCAL = 'local', 'Local Train'
    COMMUTER = 'commuter', 'Commuter Rail'
    FREIGHT = 'freight', 'Freight'


class Train(BaseModel):
    """Train master data."""
    number = models.CharField(max_length=10, unique=True, db_index=True)  # e.g., '701'
    name = models.CharField(max_length=200)
    name_bn = models.CharField(max_length=200, blank=True)
    train_type = models.CharField(max_length=20, choices=TrainType.choices, default=TrainType.INTERCITY)
    origin_station = models.ForeignKey(Station, on_delete=models.PROTECT, related_name='originating_trains')
    destination_station = models.ForeignKey(Station, on_delete=models.PROTECT, related_name='terminating_trains')
    days_of_operation = models.JSONField(
        default=list,
        help_text='List of weekday numbers (0=Mon, 6=Sun) when train runs'
    )
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_trains'
        ordering = ['number']

    def __str__(self):
        return f"Train {self.number} - {self.name}"


# ─────────────────────────────────────────────
# Coach & Seat Classes
# ─────────────────────────────────────────────
class CoachClass(models.TextChoices):
    SHOVON = 'S', 'Shovon (Non-AC)'
    SHOVON_CHAIR = 'SC', 'Shovon Chair'
    FIRST_CLASS = 'F', 'First Class (Non-AC)'
    FIRST_SEAT = 'FS', 'First Seat (AC)'
    SNIGDHA = 'SN', 'Snigdha (AC Chair)'
    AC_BERTH = 'ACB', 'AC Berth'
    AC_SEAT = 'ACS', 'AC Seat'
    FOOD_CART = 'FC', 'Food Cart'
    POWER_CAR = 'PC', 'Power Car'


class Coach(BaseModel):
    """Coach (carriage) attached to a train."""
    train = models.ForeignKey(Train, on_delete=models.CASCADE, related_name='coaches')
    coach_number = models.CharField(max_length=10)  # e.g., 'KA-1', 'GA-1'
    coach_class = models.CharField(max_length=5, choices=CoachClass.choices)
    total_seats = models.PositiveSmallIntegerField()
    position = models.PositiveSmallIntegerField(default=1, help_text='Position from engine')

    class Meta:
        db_table = 'brits_coaches'
        unique_together = ['train', 'coach_number']
        ordering = ['train', 'position']

    def __str__(self):
        return f"Train {self.train.number} | Coach {self.coach_number} ({self.coach_class})"


class Seat(BaseModel):
    """Individual seat in a coach."""
    coach = models.ForeignKey(Coach, on_delete=models.CASCADE, related_name='seats')
    seat_number = models.CharField(max_length=10)  # e.g., 'A1', 'B12'
    berth_type = models.CharField(
        max_length=20, blank=True,
        choices=[
            ('lower', 'Lower Berth'),
            ('upper', 'Upper Berth'),
            ('side_lower', 'Side Lower'),
            ('side_upper', 'Side Upper'),
            ('window', 'Window Seat'),
            ('aisle', 'Aisle Seat'),
        ]
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'brits_seats'
        unique_together = ['coach', 'seat_number']
        ordering = ['coach', 'seat_number']

    def __str__(self):
        return f"{self.coach} | Seat {self.seat_number}"


# ─────────────────────────────────────────────
# Route
# ─────────────────────────────────────────────
class Route(BaseModel):
    """Train route with ordered stations."""
    train = models.OneToOneField(Train, on_delete=models.CASCADE, related_name='route')
    name = models.CharField(max_length=200)

    class Meta:
        db_table = 'brits_routes'

    def __str__(self):
        return f"Route: {self.name}"


class RouteStation(TimeStampedModel):
    """A station along a route with timing and distance info."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name='route_stations')
    station = models.ForeignKey(Station, on_delete=models.PROTECT, related_name='route_stations')
    sequence = models.PositiveSmallIntegerField()  # Order along the route
    km_from_origin = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    scheduled_arrival = models.TimeField(null=True, blank=True)
    scheduled_departure = models.TimeField(null=True, blank=True)
    halt_minutes = models.PositiveSmallIntegerField(default=2)
    day_offset = models.PositiveSmallIntegerField(
        default=0, help_text='Number of days from departure day (0=same day, 1=next day)'
    )

    class Meta:
        db_table = 'brits_route_stations'
        unique_together = ['route', 'station']
        ordering = ['route', 'sequence']

    def __str__(self):
        return f"{self.route.name} | {self.sequence}. {self.station.name}"


# ─────────────────────────────────────────────
# Schedule
# ─────────────────────────────────────────────
class ScheduleStatus(models.TextChoices):
    SCHEDULED = 'scheduled', 'Scheduled'
    RUNNING = 'running', 'Running'
    DELAYED = 'delayed', 'Delayed'
    CANCELLED = 'cancelled', 'Cancelled'
    COMPLETED = 'completed', 'Completed'


class Schedule(BaseModel):
    """A specific run of a train on a given date."""
    train = models.ForeignKey(Train, on_delete=models.PROTECT, related_name='schedules')
    departure_date = models.DateField(db_index=True)
    departure_time = models.TimeField()
    status = models.CharField(
        max_length=20, choices=ScheduleStatus.choices,
        default=ScheduleStatus.SCHEDULED, db_index=True
    )
    delay_minutes = models.IntegerField(default=0)
    cancellation_reason = models.TextField(blank=True)
    remarks = models.TextField(blank=True)

    class Meta:
        db_table = 'brits_schedules'
        unique_together = ['train', 'departure_date']
        ordering = ['departure_date', 'departure_time']
        indexes = [
            models.Index(fields=['departure_date', 'status']),
        ]

    def __str__(self):
        return f"Train {self.train.number} on {self.departure_date}"


# ─────────────────────────────────────────────
# Fare Structure
# ─────────────────────────────────────────────
class FareMatrix(TimeStampedModel):
    """Fare matrix: route + class + distance range = price."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    train = models.ForeignKey(Train, on_delete=models.CASCADE, related_name='fares')
    from_station = models.ForeignKey(
        Station, on_delete=models.CASCADE, related_name='fares_from'
    )
    to_station = models.ForeignKey(
        Station, on_delete=models.CASCADE, related_name='fares_to'
    )
    coach_class = models.CharField(max_length=5, choices=CoachClass.choices)
    base_fare = models.DecimalField(max_digits=10, decimal_places=2)
    vat_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    reservation_charge = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'brits_fare_matrix'
        unique_together = ['train', 'from_station', 'to_station', 'coach_class']

    @property
    def total_fare(self):
        vat = self.base_fare * self.vat_percent / 100
        return self.base_fare + vat + self.reservation_charge

    def __str__(self):
        return (f"Train {self.train.number} | {self.from_station.code}->{self.to_station.code}"
                f" | {self.coach_class} | ৳{self.total_fare}")
