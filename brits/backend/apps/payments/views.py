"""BRITS Payment Views"""
from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, generics, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action

from apps.accounts.permissions import IsAdminOrAbove
from apps.tickets.models import Booking, TicketStatus
from .models import Payment, Refund, PaymentStatus
from .serializers import PaymentSerializer, RefundSerializer, PaymentInitiateSerializer


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]
    queryset = Payment.objects.select_related('booking', 'processed_by').order_by('-created_at')
    serializer_class = PaymentSerializer
    filterset_fields = ['status', 'method', 'booking']
    search_fields = ['booking__pnr', 'gateway_transaction_id']


class PaymentInitiateView(generics.GenericAPIView):
    """Initiate payment for a booking."""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PaymentInitiateSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        try:
            booking = Booking.objects.get(id=d['booking_id'])
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found.'}, status=404)

        if booking.status != TicketStatus.PENDING:
            return Response({'error': 'Booking is not in pending state.'}, status=400)

        with transaction.atomic():
            payment = Payment.objects.create(
                booking=booking,
                amount=booking.total_amount,
                method=d['method'],
                status=PaymentStatus.PENDING,
                processed_by=request.user,
            )

            # In production, integrate with bKash/Nagad/Card gateway here
            # For now, simulate immediate success for cash payments
            if d['method'] == 'cash':
                payment.status = PaymentStatus.SUCCESS
                payment.processed_at = timezone.now()
                payment.gateway_transaction_id = f"CASH-{payment.id}"
                payment.save()

                booking.status = TicketStatus.CONFIRMED
                booking.confirmed_at = timezone.now()
                booking.save()
                booking.tickets.update(status=TicketStatus.CONFIRMED)

        return Response({
            'payment_id': str(payment.id),
            'status': payment.status,
            'amount': payment.amount,
            'method': payment.method,
            'gateway_url': None,  # Would contain redirect URL for online payments
            'message': 'Payment initiated successfully.'
        }, status=201)


class PaymentCallbackView(generics.GenericAPIView):
    """Webhook/callback from payment gateways (bKash, Nagad, etc.)"""
    permission_classes = [permissions.AllowAny]  # Gateway callbacks are unauthenticated

    def post(self, request):
        # Validate gateway signature in production
        payment_id = request.data.get('payment_id')
        transaction_id = request.data.get('trxID')
        gateway_status = request.data.get('transactionStatus', 'Completed')

        try:
            with transaction.atomic():
                payment = Payment.objects.select_for_update().get(id=payment_id)
                if gateway_status == 'Completed':
                    payment.status = PaymentStatus.SUCCESS
                    payment.gateway_transaction_id = transaction_id
                    payment.processed_at = timezone.now()
                    payment.gateway_response = request.data
                    payment.save()

                    booking = payment.booking
                    booking.status = TicketStatus.CONFIRMED
                    booking.confirmed_at = timezone.now()
                    booking.save()
                    booking.tickets.update(status=TicketStatus.CONFIRMED)
                else:
                    payment.status = PaymentStatus.FAILED
                    payment.save()

            return Response({'status': 'processed'})
        except Payment.DoesNotExist:
            return Response({'error': 'Payment not found'}, status=404)


class RefundViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]
    queryset = Refund.objects.select_related('booking', 'payment').order_by('-created_at')
    serializer_class = RefundSerializer
    filterset_fields = ['status', 'refund_method']
    search_fields = ['booking__pnr']

    @action(detail=True, methods=['post'])
    def process(self, request, pk=None):
        refund = self.get_object()
        if refund.status != 'pending':
            return Response({'error': 'Refund already processed.'}, status=400)
        with transaction.atomic():
            refund.status = 'processed'
            refund.processed_by = request.user
            refund.processed_at = timezone.now()
            refund.gateway_refund_id = f"REF-{refund.id}"
            refund.save()
        return Response({'status': 'processed', 'refund_id': str(refund.id)})
