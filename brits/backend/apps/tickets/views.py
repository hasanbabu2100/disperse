"""BRITS Tickets Views"""
import qrcode
import io
from django.http import HttpResponse
from django.db.models import Q
from rest_framework import viewsets, generics, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from apps.accounts.middleware import get_client_ip
from apps.accounts.permissions import IsAdminOrAbove, IsTTE, IsStationStaff
from apps.railway.models import Station
from .models import Booking, Ticket, SeatHold, TTEVerification, TicketStatus, CancellationPolicy
from .booking_service import BookingService, SeatUnavailableError, BookingError
from .serializers import (
    BookingSerializer, BookingListSerializer, BookingCreateSerializer,
    SeatHoldSerializer, TTEVerifySerializer, TTEVerificationSerializer,
    CancellationPolicySerializer, TicketSerializer
)


class BookingThrottle(UserRateThrottle):
    rate = '10/minute'
    scope = 'ticket_booking'


class SeatMapView(generics.GenericAPIView):
    """Returns seat availability map for a schedule + coach class."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        schedule_id = request.query_params.get('schedule_id')
        coach_class = request.query_params.get('coach_class')
        if not schedule_id:
            return Response({'error': 'schedule_id required'}, status=400)
        try:
            seats = BookingService.get_available_seats(schedule_id, coach_class)
            return Response(seats)
        except Exception as e:
            return Response({'error': str(e)}, status=400)


class SeatHoldView(generics.GenericAPIView):
    """Temporarily hold seats during payment."""
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [BookingThrottle]

    def post(self, request):
        serializer = SeatHoldSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            holds = BookingService.hold_seats(
                seat_ids=[str(s) for s in data['seat_ids']],
                schedule_id=str(data['schedule_id']),
                session_key=data['session_key'],
                held_by_user=request.user,
            )
            return Response({
                'held': len(holds),
                'expires_at': holds[0].expires_at if holds else None,
                'session_key': data['session_key']
            })
        except SeatUnavailableError as e:
            return Response({'error': str(e)}, status=409)
        except BookingError as e:
            return Response({'error': str(e)}, status=400)


class BookingViewSet(viewsets.ModelViewSet):
    """Full booking CRUD - Admin/Station staff."""
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['status', 'booking_source', 'schedule']
    search_fields = ['pnr', 'passenger_name', 'passenger_phone']

    def get_queryset(self):
        user = self.request.user
        qs = Booking.objects.select_related(
            'schedule__train', 'from_station', 'to_station', 'booked_by', 'agent'
        ).prefetch_related('tickets__seat', 'tickets__coach')

        # Scope data by portal
        if user.is_superuser or user.portal in ('central_admin', 'admin'):
            return qs.order_by('-created_at')
        elif user.portal == 'station_admin':
            return qs.filter(
                Q(from_station=user.station) | Q(to_station=user.station)
            ).order_by('-created_at')
        elif user.portal == 'station_counter':
            return qs.filter(counter_user=user).order_by('-created_at')
        elif user.portal == 'agent':
            if hasattr(user, 'agent_profile'):
                return qs.filter(agent=user.agent_profile).order_by('-created_at')
        # E-ticket: own bookings only
        return qs.filter(booked_by=user).order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'list':
            return BookingListSerializer
        return BookingSerializer

    @action(detail=False, methods=['post'], throttle_classes=[BookingThrottle])
    def create_booking(self, request):
        """ACID-compliant booking creation."""
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        # Determine booking source from portal
        portal = request.headers.get('X-Portal', 'e_ticket')
        source_map = {
            'e_ticket': 'online', 'station_counter': 'counter',
            'agent': 'agent', 'vending': 'vending', 'tte': 'tte'
        }
        booking_source = source_map.get(portal, 'online')

        # Get agent if applicable
        agent = None
        if portal == 'agent' and hasattr(request.user, 'agent_profile'):
            agent = request.user.agent_profile

        try:
            booking = BookingService.confirm_booking(
                schedule_id=str(d['schedule_id']),
                from_station_id=str(d['from_station_id']),
                to_station_id=str(d['to_station_id']),
                passengers=[{**p, 'seat_id': str(p['seat_id'])} for p in d['passengers']],
                session_key=d['session_key'],
                booking_source=booking_source,
                contact_info={
                    'name': d['contact_name'],
                    'phone': d['contact_phone'],
                    'email': d.get('contact_email', ''),
                    'nid': d.get('contact_nid', ''),
                },
                booked_by_user=request.user,
                agent=agent,
                booking_ip=get_client_ip(request),
            )
            return Response(BookingSerializer(booking).data, status=201)
        except SeatUnavailableError as e:
            return Response({'error': str(e)}, status=409)
        except BookingError as e:
            return Response({'error': str(e)}, status=400)
        except Exception as e:
            return Response({'error': 'Booking failed. Please try again.'}, status=500)

    @action(detail=False, methods=['get'])
    def by_pnr(self, request):
        """Retrieve booking by PNR."""
        pnr = request.query_params.get('pnr', '').upper()
        phone = request.query_params.get('phone', '')
        if not pnr:
            return Response({'error': 'PNR required.'}, status=400)
        try:
            qs = Booking.objects.filter(pnr=pnr)
            if phone:
                qs = qs.filter(passenger_phone=phone)
            booking = qs.select_related(
                'schedule__train', 'from_station', 'to_station'
            ).prefetch_related('tickets__seat', 'tickets__coach').get()
            return Response(BookingSerializer(booking).data)
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found.'}, status=404)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel a booking with refund calculation."""
        booking = self.get_object()
        reason = request.data.get('reason', '')
        try:
            result = BookingService.cancel_booking(booking, reason, request.user)
            return Response(result)
        except BookingError as e:
            return Response({'error': str(e)}, status=400)

    @action(detail=True, methods=['get'])
    def ticket_pdf(self, request, pk=None):
        """Generate ticket PDF for download/print."""
        booking = self.get_object()
        # Simplified: return JSON for now (PDF generation via ReportLab would be added)
        return Response({
            'pnr': booking.pnr,
            'passenger': booking.passenger_name,
            'tickets': TicketSerializer(booking.tickets.all(), many=True).data
        })

    @action(detail=True, methods=['get'])
    def qr_code(self, request, pk=None):
        """Generate QR code for ticket verification."""
        booking = self.get_object()
        qr = qrcode.QRCode(version=1, box_size=10, border=4)
        qr.add_data(f"BRITS:{booking.pnr}:{booking.passenger_phone}")
        qr.make(fit=True)
        img = qr.make_image(fill_color='black', back_color='white')
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        return HttpResponse(buffer.getvalue(), content_type='image/png')


class TTEVerifyView(generics.GenericAPIView):
    """
    TTE ticket verification endpoint.
    Marks ticket as checked and logs the verification.
    """
    permission_classes = [permissions.IsAuthenticated, IsTTE]
    serializer_class = TTEVerifySerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        try:
            if d.get('pnr'):
                booking = Booking.objects.get(pnr=d['pnr'].upper())
                tickets = booking.tickets.filter(status=TicketStatus.CONFIRMED)
            else:
                ticket = Ticket.objects.get(ticket_number=d['ticket_number'])
                tickets = [ticket]
        except (Booking.DoesNotExist, Ticket.DoesNotExist):
            return Response({'error': 'Ticket/PNR not found.'}, status=404)

        result = request.data.get('result', 'valid')
        penalty = request.data.get('penalty_amount', 0)
        station_id = request.data.get('station_id')

        station = None
        if station_id:
            try:
                station = Station.objects.get(id=station_id)
            except Station.DoesNotExist:
                pass

        verifications = []
        for ticket in tickets:
            ticket.tte_checked = True
            ticket.tte_checked_by = request.user
            from django.utils import timezone
            ticket.tte_checked_at = timezone.now()
            ticket.tte_remarks = request.data.get('remarks', '')
            ticket.save(update_fields=['tte_checked', 'tte_checked_by', 'tte_checked_at', 'tte_remarks'])

            v = TTEVerification.objects.create(
                ticket=ticket,
                tte_user=request.user,
                schedule=ticket.schedule,
                station=station or ticket.from_station,
                result=result,
                penalty_amount=penalty,
                remarks=request.data.get('remarks', ''),
            )
            verifications.append(v)

        return Response({
            'verified': len(verifications),
            'result': result,
            'ticket_number': tickets[0].ticket_number if tickets else None,
            'passenger': tickets[0].passenger_name if tickets else None,
        })


class CancellationPolicyViewSet(viewsets.ModelViewSet):
    """Cancellation policy management."""
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]
    queryset = CancellationPolicy.objects.order_by('-hours_before_departure')
    serializer_class = CancellationPolicySerializer
