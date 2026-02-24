"""BRITS Railway Serializers"""
from rest_framework import serializers
from .models import Station, Train, Coach, Seat, Route, RouteStation, Schedule, FareMatrix


class StationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Station
        fields = ['id', 'code', 'name', 'name_bn', 'division', 'district',
                  'latitude', 'longitude', 'has_counter', 'has_vending',
                  'address', 'is_active']


class RouteStationSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source='station.name', read_only=True)
    station_code = serializers.CharField(source='station.code', read_only=True)

    class Meta:
        model = RouteStation
        fields = ['sequence', 'station', 'station_name', 'station_code',
                  'km_from_origin', 'scheduled_arrival', 'scheduled_departure',
                  'halt_minutes', 'day_offset']


class RouteSerializer(serializers.ModelSerializer):
    route_stations = RouteStationSerializer(many=True, read_only=True)

    class Meta:
        model = Route
        fields = ['id', 'name', 'route_stations']


class CoachSerializer(serializers.ModelSerializer):
    coach_class_display = serializers.CharField(source='get_coach_class_display', read_only=True)

    class Meta:
        model = Coach
        fields = ['id', 'coach_number', 'coach_class', 'coach_class_display',
                  'total_seats', 'position', 'is_active']


class TrainSerializer(serializers.ModelSerializer):
    origin_name = serializers.CharField(source='origin_station.name', read_only=True)
    destination_name = serializers.CharField(source='destination_station.name', read_only=True)
    train_type_display = serializers.CharField(source='get_train_type_display', read_only=True)
    coaches = CoachSerializer(many=True, read_only=True)

    class Meta:
        model = Train
        fields = ['id', 'number', 'name', 'name_bn', 'train_type', 'train_type_display',
                  'origin_station', 'origin_name', 'destination_station', 'destination_name',
                  'days_of_operation', 'coaches', 'is_active', 'notes']


class TrainListSerializer(serializers.ModelSerializer):
    origin_name = serializers.CharField(source='origin_station.name', read_only=True)
    destination_name = serializers.CharField(source='destination_station.name', read_only=True)
    train_type_display = serializers.CharField(source='get_train_type_display', read_only=True)

    class Meta:
        model = Train
        fields = ['id', 'number', 'name', 'train_type_display',
                  'origin_name', 'destination_name', 'days_of_operation', 'is_active']


class ScheduleSerializer(serializers.ModelSerializer):
    train_number = serializers.CharField(source='train.number', read_only=True)
    train_name = serializers.CharField(source='train.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Schedule
        fields = ['id', 'train', 'train_number', 'train_name',
                  'departure_date', 'departure_time', 'status', 'status_display',
                  'delay_minutes', 'cancellation_reason', 'remarks', 'is_active']


class FareMatrixSerializer(serializers.ModelSerializer):
    from_station_name = serializers.CharField(source='from_station.name', read_only=True)
    to_station_name = serializers.CharField(source='to_station.name', read_only=True)
    train_name = serializers.CharField(source='train.name', read_only=True)
    total_fare = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    coach_class_display = serializers.CharField(source='get_coach_class_display', read_only=True)

    class Meta:
        model = FareMatrix
        fields = ['id', 'train', 'train_name', 'from_station', 'from_station_name',
                  'to_station', 'to_station_name', 'coach_class', 'coach_class_display',
                  'base_fare', 'vat_percent', 'reservation_charge', 'total_fare', 'is_active']


class TrainSearchSerializer(serializers.Serializer):
    """Search trains between stations on a date."""
    from_station = serializers.CharField()
    to_station = serializers.CharField()
    journey_date = serializers.DateField()
    coach_class = serializers.CharField(required=False)
    passengers = serializers.IntegerField(default=1, min_value=1, max_value=4)
