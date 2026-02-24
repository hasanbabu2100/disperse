"""
BRITS ACID-Compliant Booking Service
Uses PostgreSQL SELECT FOR UPDATE with NOWAIT to prevent double-booking.
All seat assignment + payment recording is a single atomic transaction.
"""
import logging
from datetime import timedelta
from django.db import transaction, DatabaseError
from django.utils import timezone
from django.conf import settings

from apps.railway.models import Seat, Coach, Schedule, Station, FareMatrix
from apps.accounts.models import User, AgentProfile, VendingMachine
from .models import Booking, Ticket, SeatHold, TicketStatus, BookingSource, generate_pnr

logger = logging.getLogger('apps.tickets')

BRITS = settings.BRITS_SETTINGS


class SeatUnavailableError(Exception):
    pass


class BookingError(Exception):
    pass


class BookingService:
    """
    Handles the complete ticket booking lifecycle with ACID guarantees.

    Flow:
    1. Search & select train/seats
    2. Hold seats (SeatHold) for SEAT_HOLD_MINUTES
    3. Process payment
    4. Confirm booking (atomic: release hold + create tickets + record payment)
    """

    @staticmethod
    def hold_seats(seat_ids: list, schedule_id: str, session_key: str, held_by_user=None) -> list:
        """
        Hold seats for a session during payment.
        Uses SELECT FOR UPDATE NOWAIT to prevent race conditions.
        Returns list of SeatHold objects.
        """
        holds = []
        expire_at = timezone.now() + timedelta(minutes=BRITS['SEAT_HOLD_MINUTES'])

        with transaction.atomic():
            # Clean expired holds first
            SeatHold.objects.filter(expires_at__lt=timezone.now()).delete()

            for seat_id in seat_ids:
                try:
                    # Lock the seat row - fail immediately if already locked
                    seat = Seat.objects.select_for_update(nowait=True).get(
                        id=seat_id, is_active=True
                    )
                    schedule = Schedule.objects.get(id=schedule_id, is_active=True)

                    # Check if already booked (active booking)
                    if Ticket.objects.filter(
                        seat=seat, schedule=schedule,
                        status__in=[TicketStatus.PENDING, TicketStatus.CONFIRMED,
                                    TicketStatus.CHECKED_IN]
                    ).exists():
                        raise SeatUnavailableError(f"Seat {seat.seat_number} is already booked.")

                    # Check if already held by another session
                    existing_hold = SeatHold.objects.filter(
                        seat=seat, schedule=schedule
                    ).first()
                    if existing_hold and not existing_hold.is_expired():
                        raise SeatUnavailableError(
                            f"Seat {seat.seat_number} is temporarily held. Try again in a few minutes."
                        )
                    elif existing_hold:
                        existing_hold.delete()

                    hold = SeatHold.objects.create(
                        seat=seat,
                        schedule=schedule,
                        held_by=held_by_user,
                        session_key=session_key,
                        expires_at=expire_at
                    )
                    holds.append(hold)

                except Seat.DoesNotExist:
                    raise BookingError(f"Seat {seat_id} not found.")
                except DatabaseError:
                    raise SeatUnavailableError("Seat is being processed by another user. Please try again.")

        return holds

    @staticmethod
    @transaction.atomic
    def confirm_booking(
        schedule_id: str,
        from_station_id: str,
        to_station_id: str,
        passengers: list,  # [{seat_id, name, type, age, nid, fare_id}]
        session_key: str,
        booking_source: str = BookingSource.ONLINE,
        contact_info: dict = None,
        booked_by_user=None,
        agent: AgentProfile = None,
        vending_machine: VendingMachine = None,
        booking_ip: str = None,
    ) -> Booking:
        """
        ATOMIC: Creates confirmed booking with all tickets.

        Steps (all-or-nothing):
        1. Verify seat holds are still valid
        2. Lock seats with SELECT FOR UPDATE
        3. Verify no tickets exist for these seats
        4. Create Booking
        5. Create Tickets
        6. Release seat holds
        7. Update agent balance if applicable
        """
        if not contact_info:
            contact_info = {}

        schedule = Schedule.objects.select_for_update().get(id=schedule_id, is_active=True)
        from_station = Station.objects.get(id=from_station_id)
        to_station = Station.objects.get(id=to_station_id)

        seat_ids = [p['seat_id'] for p in passengers]
        # Lock all seats in consistent order to prevent deadlocks
        seats = list(Seat.objects.select_for_update(nowait=True).filter(
            id__in=seat_ids
        ).order_by('id'))

        if len(seats) != len(passengers):
            raise BookingError("One or more seats not found.")

        # Verify no double-booking (belt-and-suspenders check after lock)
        existing = Ticket.objects.filter(
            seat__in=seats, schedule=schedule,
            status__in=[TicketStatus.PENDING, TicketStatus.CONFIRMED, TicketStatus.CHECKED_IN]
        )
        if existing.exists():
            taken = [t.seat.seat_number for t in existing]
            raise SeatUnavailableError(f"Seats already booked: {', '.join(taken)}")

        # Verify holds belong to this session
        for seat in seats:
            hold = SeatHold.objects.filter(
                seat=seat, schedule=schedule, session_key=session_key
            ).first()
            if not hold or hold.is_expired():
                raise SeatUnavailableError(
                    f"Seat {seat.seat_number} hold expired. Please restart booking."
                )

        # Calculate totals
        subtotal = sum(p.get('fare', 0) for p in passengers)
        service_charge = 20 if booking_source == BookingSource.ONLINE else 0
        commission = 0
        if agent:
            commission = subtotal * float(agent.commission_percent) / 100

        booking = Booking.objects.create(
            pnr=generate_pnr(),
            booked_by=booked_by_user,
            passenger_name=contact_info.get('name', passengers[0]['name']),
            passenger_phone=contact_info.get('phone', ''),
            passenger_email=contact_info.get('email', ''),
            passenger_nid=contact_info.get('nid', ''),
            schedule=schedule,
            from_station=from_station,
            to_station=to_station,
            status=TicketStatus.CONFIRMED,
            booking_source=booking_source,
            agent=agent,
            vending_machine=vending_machine,
            counter_user=booked_by_user if booking_source == BookingSource.COUNTER else None,
            subtotal=subtotal,
            service_charge=service_charge,
            total_amount=subtotal + service_charge,
            agent_commission=commission,
            confirmed_at=timezone.now(),
            booking_ip=booking_ip,
        )

        # Create tickets
        seat_map = {str(s.id): s for s in seats}
        for passenger in passengers:
            seat = seat_map[str(passenger['seat_id'])]
            Ticket.objects.create(
                booking=booking,
                schedule=schedule,
                coach=seat.coach,
                seat=seat,
                from_station=from_station,
                to_station=to_station,
                passenger_name=passenger['name'],
                passenger_type=passenger.get('type', 'adult'),
                passenger_age=passenger.get('age'),
                passenger_nid=passenger.get('nid', ''),
                status=TicketStatus.CONFIRMED,
                fare=passenger.get('fare', 0),
            )

        # Release seat holds
        SeatHold.objects.filter(seat__in=seats, schedule=schedule).delete()

        # Deduct from agent balance
        if agent:
            AgentProfile.objects.filter(id=agent.id).update(
                current_balance=agent.current_balance - booking.total_amount
            )

        logger.info(f"Booking confirmed: PNR={booking.pnr} | {len(passengers)} tickets | {booking_source}")
        return booking

    @staticmethod
    @transaction.atomic
    def cancel_booking(booking: Booking, reason: str = '', cancelled_by=None) -> dict:
        """
        Cancel a booking and calculate refund based on cancellation policy.
        """
        from apps.railway.models import RouteStation
        from .models import CancellationPolicy

        if booking.status not in [TicketStatus.CONFIRMED, TicketStatus.PENDING]:
            raise BookingError(f"Cannot cancel booking with status: {booking.status}")

        # Calculate time until departure
        departure_dt = timezone.make_aware(
            timezone.datetime.combine(
                booking.schedule.departure_date,
                booking.schedule.departure_time
            )
        )
        hours_until = (departure_dt - timezone.now()).total_seconds() / 3600

        # Find applicable refund policy
        policy = CancellationPolicy.objects.filter(
            hours_before_departure__lte=hours_until
        ).order_by('-hours_before_departure').first()

        refund_percent = policy.refund_percent if policy else 0
        refund_amount = booking.total_amount * refund_percent / 100

        # Update booking
        booking.status = TicketStatus.CANCELLED
        booking.cancelled_at = timezone.now()
        booking.cancellation_reason = reason
        booking.refund_amount = refund_amount
        booking.save()

        # Update all tickets
        booking.tickets.update(status=TicketStatus.CANCELLED)

        # Restore agent balance if applicable
        if booking.agent:
            AgentProfile.objects.filter(id=booking.agent_id).update(
                current_balance=booking.agent.current_balance + booking.total_amount - refund_amount
            )

        logger.info(f"Booking cancelled: PNR={booking.pnr} | Refund: ৳{refund_amount}")
        return {
            'pnr': booking.pnr,
            'refund_amount': refund_amount,
            'refund_percent': refund_percent,
            'status': 'cancelled'
        }

    @staticmethod
    def get_available_seats(schedule_id: str, coach_class: str = None) -> dict:
        """
        Returns available seats per coach for a schedule.
        """
        schedule = Schedule.objects.get(id=schedule_id)
        train = schedule.train

        coach_qs = Coach.objects.filter(train=train, is_active=True)
        if coach_class:
            coach_qs = coach_qs.filter(coach_class=coach_class)

        result = {}
        for coach in coach_qs:
            booked_seat_ids = set(
                Ticket.objects.filter(
                    schedule=schedule,
                    coach=coach,
                    status__in=[TicketStatus.CONFIRMED, TicketStatus.CHECKED_IN,
                                TicketStatus.PENDING]
                ).values_list('seat_id', flat=True)
            )
            held_seat_ids = set(
                SeatHold.objects.filter(
                    schedule=schedule,
                    seat__coach=coach,
                    expires_at__gt=timezone.now()
                ).values_list('seat_id', flat=True)
            )
            unavailable = booked_seat_ids | held_seat_ids

            seats = []
            for seat in coach.seats.filter(is_active=True):
                is_available = str(seat.id) not in {str(s) for s in unavailable}
                seats.append({
                    'id': str(seat.id),
                    'seat_number': seat.seat_number,
                    'berth_type': seat.berth_type,
                    'available': is_available,
                })

            result[coach.coach_number] = {
                'coach_id': str(coach.id),
                'coach_number': coach.coach_number,
                'coach_class': coach.coach_class,
                'coach_class_display': coach.get_coach_class_display(),
                'total_seats': coach.total_seats,
                'available_count': sum(1 for s in seats if s['available']),
                'seats': seats,
            }

        return result
