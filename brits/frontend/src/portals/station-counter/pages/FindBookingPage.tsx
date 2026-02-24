import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Layout } from '../../../shared/components/Layout';
import { ticketsApi } from '../../../shared/api/endpoints';

export default function FindBookingPage() {
  const [pnr, setPnr] = useState('');
  const [phone, setPhone] = useState('');
  const [booking, setBooking] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');

  const searchMutation = useMutation({
    mutationFn: () => ticketsApi.getByPnr(pnr, phone).then((r) => r.data),
    onSuccess: setBooking,
    onError: () => toast.error('Booking not found'),
  });

  const cancelMutation = useMutation({
    mutationFn: () => ticketsApi.bookings.cancel(booking.id, cancelReason),
    onSuccess: (res) => {
      toast.success(`Cancelled. Refund: ৳${res.data.refund_amount}`);
      setBooking({ ...booking, status: 'cancelled' });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Cancellation failed'),
  });

  return (
    <Layout portal="station_counter" title="Find Booking">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="card">
          <h2 className="font-semibold mb-4">Search Booking</h2>
          <div className="flex gap-3">
            <input className="input-field flex-1 uppercase tracking-widest"
              placeholder="PNR Number" value={pnr}
              onChange={(e) => setPnr(e.target.value.toUpperCase())} />
            <input className="input-field w-36" placeholder="Phone"
              value={phone} onChange={(e) => setPhone(e.target.value)} />
            <button
              onClick={() => searchMutation.mutate()}
              disabled={!pnr || searchMutation.isPending}
              className="btn-primary px-4"
            >
              <Search size={18} />
            </button>
          </div>
        </div>

        {booking && (
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="text-2xl font-mono font-bold text-brits-green">{booking.pnr}</div>
                <div>{booking.passenger_name} | {booking.passenger_phone}</div>
                <div className="text-sm text-gray-500">{booking.train_number} | {booking.departure_date}</div>
              </div>
              <span className={booking.status === 'confirmed' ? 'badge-green' : 'badge-red'}>
                {booking.status_display}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <div><span className="text-gray-500">Route:</span> {booking.from_station_name} → {booking.to_station_name}</div>
              <div><span className="text-gray-500">Amount:</span> ৳{booking.total_amount}</div>
              <div><span className="text-gray-500">Tickets:</span> {booking.tickets?.length}</div>
              <div><span className="text-gray-500">Source:</span> {booking.booking_source_display}</div>
            </div>

            {booking.status === 'confirmed' && (
              <div className="border-t pt-4">
                <h3 className="font-medium mb-2 text-red-600 flex items-center gap-2">
                  <X size={16} /> Cancel Booking
                </h3>
                <input className="input-field mb-2" placeholder="Cancellation reason"
                  value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
                <button
                  className="btn-danger"
                  onClick={() => cancelMutation.mutate()}
                  disabled={cancelMutation.isPending}
                >
                  {cancelMutation.isPending ? 'Processing...' : 'Cancel & Refund'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
