"""BRITS Railway Views"""
from datetime import date
from django.db.models import Count, Q
from rest_framework import viewsets, generics, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrAbove
from .models import Station, Train, Coach, Seat, Route, RouteStation, Schedule, FareMatrix, ScheduleStatus
from .serializers import (
    StationSerializer, TrainSerializer, TrainListSerializer,
    CoachSerializer, RouteSerializer, RouteStationSerializer,
    ScheduleSerializer, FareMatrixSerializer, TrainSearchSerializer
)


class StationViewSet(viewsets.ModelViewSet):
    queryset = Station.objects.order_by('name')
    serializer_class = StationSerializer
    filterset_fields = ['is_active', 'division', 'district', 'has_counter', 'has_vending']
    search_fields = ['code', 'name', 'name_bn', 'district']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrAbove()]


class TrainViewSet(viewsets.ModelViewSet):
    queryset = Train.objects.select_related(
        'origin_station', 'destination_station'
    ).prefetch_related('coaches').order_by('number')
    filterset_fields = ['is_active', 'train_type']
    search_fields = ['number', 'name', 'name_bn']

    def get_serializer_class(self):
        if self.action == 'list':
            return TrainListSerializer
        return TrainSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrAbove()]

    @action(detail=True, methods=['get'])
    def route(self, request, pk=None):
        train = self.get_object()
        try:
            route = Route.objects.prefetch_related('route_stations__station').get(train=train)
            return Response(RouteSerializer(route).data)
        except Route.DoesNotExist:
            return Response({'detail': 'Route not configured.'}, status=404)

    @action(detail=True, methods=['get'])
    def schedule(self, request, pk=None):
        train = self.get_object()
        from_date = request.query_params.get('from_date', date.today().isoformat())
        schedules = Schedule.objects.filter(
            train=train,
            departure_date__gte=from_date,
            is_active=True
        ).order_by('departure_date')[:30]
        return Response(ScheduleSerializer(schedules, many=True).data)


class ScheduleViewSet(viewsets.ModelViewSet):
    queryset = Schedule.objects.select_related('train').order_by('-departure_date')
    serializer_class = ScheduleSerializer
    filterset_fields = ['status', 'departure_date', 'train']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrAbove()]

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        schedule = self.get_object()
        reason = request.data.get('reason', '')
        schedule.status = ScheduleStatus.CANCELLED
        schedule.cancellation_reason = reason
        schedule.save()
        return Response({'status': 'cancelled'})

    @action(detail=True, methods=['post'])
    def delay(self, request, pk=None):
        schedule = self.get_object()
        minutes = request.data.get('delay_minutes', 0)
        schedule.delay_minutes = minutes
        schedule.status = ScheduleStatus.DELAYED
        schedule.save()
        return Response({'delay_minutes': minutes})


class FareMatrixViewSet(viewsets.ModelViewSet):
    queryset = FareMatrix.objects.select_related(
        'train', 'from_station', 'to_station'
    ).order_by('train', 'from_station', 'to_station')
    serializer_class = FareMatrixSerializer
    filterset_fields = ['train', 'from_station', 'to_station', 'coach_class', 'is_active']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrAbove()]


class TrainSearchView(generics.GenericAPIView):
    """
    Search available trains between two stations on a date.
    Returns trains with available seats by class.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = TrainSearchSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        journey_date = data['journey_date']
        passengers = data.get('passengers', 1)
        coach_class = data.get('coach_class')

        # Find routes passing through both stations in order
        from_code = data['from_station'].upper()
        to_code = data['to_station'].upper()

        try:
            from_station = Station.objects.get(code=from_code, is_active=True)
            to_station = Station.objects.get(code=to_code, is_active=True)
        except Station.DoesNotExist:
            return Response({'error': 'Station not found.'}, status=400)

        # Find trains with routes that include both stations in correct order
        from_route_stations = RouteStation.objects.filter(
            station=from_station
        ).select_related('route__train')

        results = []
        for from_rs in from_route_stations:
            route = from_rs.route
            try:
                to_rs = RouteStation.objects.get(
                    route=route, station=to_station
                )
            except RouteStation.DoesNotExist:
                continue

            if to_rs.sequence <= from_rs.sequence:
                continue  # Wrong direction

            train = route.train
            if not train.is_active:
                continue

            # Check if train operates on this weekday
            weekday = journey_date.weekday()
            if train.days_of_operation and weekday not in train.days_of_operation:
                continue

            # Get schedule for this date
            try:
                schedule = Schedule.objects.get(
                    train=train,
                    departure_date=journey_date,
                    is_active=True
                )
                if schedule.status == 'cancelled':
                    continue
            except Schedule.DoesNotExist:
                # Auto-create schedule if train operates this day
                schedule = None

            # Get fares and availability
            fare_qs = FareMatrix.objects.filter(
                train=train, from_station=from_station,
                to_station=to_station, is_active=True
            )
            if coach_class:
                fare_qs = fare_qs.filter(coach_class=coach_class)

            fares = []
            for fare in fare_qs:
                # Count available seats
                from apps.tickets.models import Ticket, TicketStatus
                if schedule:
                    booked_count = Ticket.objects.filter(
                        schedule=schedule,
                        coach__coach_class=fare.coach_class,
                        from_station=from_station,
                        to_station=to_station,
                        status__in=[TicketStatus.CONFIRMED, TicketStatus.CHECKED_IN]
                    ).count()
                    coach_capacity = Coach.objects.filter(
                        train=train, coach_class=fare.coach_class, is_active=True
                    ).aggregate(total=Count('seats'))['total'] or 0
                    available = max(0, coach_capacity - booked_count)
                else:
                    available = Coach.objects.filter(
                        train=train, coach_class=fare.coach_class, is_active=True
                    ).aggregate(total=Count('seats'))['total'] or 0

                fares.append({
                    'coach_class': fare.coach_class,
                    'coach_class_display': fare.get_coach_class_display(),
                    'base_fare': fare.base_fare,
                    'total_fare': fare.total_fare,
                    'available_seats': available,
                    'fare_id': str(fare.id),
                })

            results.append({
                'train_id': str(train.id),
                'train_number': train.number,
                'train_name': train.name,
                'train_type': train.get_train_type_display(),
                'departure': str(from_rs.scheduled_departure),
                'arrival': str(to_rs.scheduled_arrival),
                'from_station': {'code': from_station.code, 'name': from_station.name},
                'to_station': {'code': to_station.code, 'name': to_station.name},
                'fares': fares,
                'schedule_id': str(schedule.id) if schedule else None,
                'status': schedule.get_status_display() if schedule else 'Scheduled',
            })

        return Response({'results': results, 'journey_date': str(journey_date)})
