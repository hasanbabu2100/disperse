from rest_framework import serializers
from .models import Payment, Refund


class PaymentSerializer(serializers.ModelSerializer):
    method_display = serializers.CharField(source='get_method_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    booking_pnr = serializers.CharField(source='booking.pnr', read_only=True)

    class Meta:
        model = Payment
        fields = ['id', 'booking', 'booking_pnr', 'amount', 'method', 'method_display',
                  'status', 'status_display', 'gateway_transaction_id',
                  'processed_at', 'remarks', 'created_at']


class RefundSerializer(serializers.ModelSerializer):
    booking_pnr = serializers.CharField(source='booking.pnr', read_only=True)
    refund_method_display = serializers.CharField(source='get_refund_method_display', read_only=True)

    class Meta:
        model = Refund
        fields = ['id', 'payment', 'booking', 'booking_pnr', 'amount', 'status',
                  'refund_method', 'refund_method_display', 'gateway_refund_id',
                  'processed_at', 'remarks', 'created_at']


class PaymentInitiateSerializer(serializers.Serializer):
    booking_id = serializers.UUIDField()
    method = serializers.ChoiceField(choices=[
        'bkash', 'nagad', 'rocket', 'card', 'cash', 'agent_credit', 'bank_transfer'
    ])
    mobile_number = serializers.CharField(required=False, allow_blank=True)
