"""BRITS Tickets Serializers"""
from rest_framework import serializers
from .models import Booking, Ticket, SeatHold, CancellationPolicy, TTEVerification


class TicketSerializer(serializers.ModelSerializer):
    seat_number = serializers.CharField(source='seat.seat_number', read_only=True)
    coach_number = serializers.CharField(source='coach.coach_number', read_only=True)
    coach_class = serializers.CharField(source='coach.coach_class', read_only=True)
    from_station_name = serializers.CharField(source='from_station.name', read_only=True)
    to_station_name = serializers.CharField(source='to_station.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    passenger_type_display = serializers.CharField(source='get_passenger_type_display', read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'ticket_number', 'passenger_name', 'passenger_type',
            'passenger_type_display', 'passenger_age', 'passenger_nid',
            'coach_number', 'coach_class', 'seat_number',
            'from_station_name', 'to_station_name',
            'fare', 'discount', 'status', 'status_display',
            'tte_checked', 'tte_checked_at', 'tte_remarks'
        ]


class BookingSerializer(serializers.ModelSerializer):
    tickets = TicketSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    booking_source_display = serializers.CharField(source='get_booking_source_display', read_only=True)
    train_number = serializers.CharField(source='schedule.train.number', read_only=True)
    train_name = serializers.CharField(source='schedule.train.name', read_only=True)
    departure_date = serializers.DateField(source='schedule.departure_date', read_only=True)
    departure_time = serializers.TimeField(source='schedule.departure_time', read_only=True)
    from_station_name = serializers.CharField(source='from_station.name', read_only=True)
    to_station_name = serializers.CharField(source='to_station.name', read_only=True)

    class Meta:
        model = Booking
        fields = [
            'id', 'pnr', 'passenger_name', 'passenger_phone', 'passenger_email',
            'train_number', 'train_name', 'departure_date', 'departure_time',
            'from_station_name', 'to_station_name',
            'status', 'status_display', 'booking_source', 'booking_source_display',
            'subtotal', 'discount', 'service_charge', 'total_amount',
            'refund_amount', 'payment_deadline', 'confirmed_at', 'cancelled_at',
            'cancellation_reason', 'tickets', 'created_at'
        ]


class BookingListSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    train_number = serializers.CharField(source='schedule.train.number', read_only=True)
    departure_date = serializers.DateField(source='schedule.departure_date', read_only=True)
    from_station_name = serializers.CharField(source='from_station.name', read_only=True)
    to_station_name = serializers.CharField(source='to_station.name', read_only=True)
    ticket_count = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id', 'pnr', 'passenger_name', 'passenger_phone',
            'train_number', 'departure_date', 'from_station_name', 'to_station_name',
            'status', 'status_display', 'total_amount', 'ticket_count', 'created_at'
        ]

    def get_ticket_count(self, obj):
        return obj.tickets.count()


class PassengerInputSerializer(serializers.Serializer):
    seat_id = serializers.UUIDField()
    name = serializers.CharField(max_length=200)
    type = serializers.ChoiceField(choices=[
        'adult', 'child', 'infant', 'senior', 'pwd', 'ff'
    ], default='adult')
    age = serializers.IntegerField(required=False, allow_null=True)
    nid = serializers.CharField(required=False, allow_blank=True, default='')
    fare = serializers.DecimalField(max_digits=10, decimal_places=2)


class BookingCreateSerializer(serializers.Serializer):
    schedule_id = serializers.UUIDField()
    from_station_id = serializers.UUIDField()
    to_station_id = serializers.UUIDField()
    passengers = PassengerInputSerializer(many=True, min_length=1, max_length=4)
    contact_name = serializers.CharField(max_length=200)
    contact_phone = serializers.CharField(max_length=20)
    contact_email = serializers.EmailField(required=False, allow_blank=True)
    contact_nid = serializers.CharField(required=False, allow_blank=True)
    session_key = serializers.CharField(max_length=64)


class SeatHoldSerializer(serializers.Serializer):
    seat_ids = serializers.ListField(child=serializers.UUIDField(), min_length=1, max_length=4)
    schedule_id = serializers.UUIDField()
    session_key = serializers.CharField(max_length=64)


class TTEVerifySerializer(serializers.Serializer):
    pnr = serializers.CharField(max_length=10, required=False)
    ticket_number = serializers.CharField(max_length=20, required=False)

    def validate(self, data):
        if not data.get('pnr') and not data.get('ticket_number'):
            raise serializers.ValidationError('Provide pnr or ticket_number.')
        return data


class TTEVerificationSerializer(serializers.ModelSerializer):
    ticket_number = serializers.CharField(source='ticket.ticket_number', read_only=True)
    tte_name = serializers.CharField(source='tte_user.full_name', read_only=True)
    station_name = serializers.CharField(source='station.name', read_only=True)

    class Meta:
        model = TTEVerification
        fields = ['id', 'ticket_number', 'tte_name', 'station_name',
                  'verified_at', 'result', 'penalty_amount', 'remarks']


class CancellationPolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = CancellationPolicy
        fields = ['id', 'hours_before_departure', 'refund_percent', 'description']
