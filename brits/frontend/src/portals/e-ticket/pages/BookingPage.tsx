import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Ticket, CreditCard, Check } from 'lucide-react';
import { ticketsApi, paymentsApi } from '../../../shared/api/endpoints';
import type { CoachSeats } from '../../../shared/types';

type Step = 'seats' | 'passenger' | 'payment' | 'confirm';

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('seats');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [sessionKey] = useState(() => Math.random().toString(36).substring(2));
  const [booking, setBooking] = useState<any>(null);

  const scheduleId = searchParams.get('schedule_id') || '';
  const coachClass = searchParams.get('coach_class') || '';
  const farePerTicket = Number(searchParams.get('fare_per_ticket') || 0);
  const passengers = Number(searchParams.get('passengers') || 1);

  const { data: seatMap } = useQuery({
    queryKey: ['seat-map', scheduleId, coachClass],
    queryFn: () => ticketsApi.seatMap(scheduleId, coachClass).then((r) => r.data),
    enabled: !!scheduleId,
  });

  const { register, handleSubmit, getValues } = useForm({
    defaultValues: {
      contact_name: '', contact_phone: '', contact_email: '',
      passengers: Array(passengers).fill({ name: '', type: 'adult' }),
    }
  });

  const holdMutation = useMutation({
    mutationFn: () => ticketsApi.holdSeats({
      seat_ids: selectedSeats,
      schedule_id: scheduleId,
      session_key: sessionKey,
    }),
    onSuccess: () => setStep('passenger'),
    onError: (err: any) => toast.error(err.response?.data?.error || 'Could not hold seats'),
  });

  const bookMutation = useMutation({
    mutationFn: (formData: any) => ticketsApi.createBooking({
      schedule_id: scheduleId,
      from_station_id: searchParams.get('from_station_id'),
      to_station_id: searchParams.get('to_station_id'),
      passengers: selectedSeats.map((seatId, i) => ({
        seat_id: seatId,
        name: formData.passengers[i]?.name || formData.contact_name,
        type: 'adult',
        fare: farePerTicket,
      })),
      contact_name: formData.contact_name,
      contact_phone: formData.contact_phone,
      contact_email: formData.contact_email,
      session_key: sessionKey,
    }),
    onSuccess: (res) => {
      setBooking(res.data);
      setStep('payment');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Booking failed'),
  });

  const payMutation = useMutation({
    mutationFn: (method: string) => paymentsApi.initiate({
      booking_id: booking.id,
      method,
    }),
    onSuccess: () => {
      setStep('confirm');
      toast.success('Payment successful! Booking confirmed.');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Payment failed'),
  });

  const steps = ['seats', 'passenger', 'payment', 'confirm'];
  const stepIdx = steps.indexOf(step);

  return (
    <div className="min-h-screen bg-brits-light">
      {/* Progress Bar */}
      <div className="bg-white border-b px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          {['Select Seats', 'Passenger Info', 'Payment', 'Confirmation'].map((s, i) => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-1.5 text-sm font-medium ${
                i <= stepIdx ? 'text-brits-green' : 'text-gray-400'
              }`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                  i < stepIdx ? 'bg-brits-green text-white' :
                  i === stepIdx ? 'border-2 border-brits-green text-brits-green' :
                  'border-2 border-gray-300 text-gray-400'
                }`}>
                  {i < stepIdx ? <Check size={12} /> : i + 1}
                </div>
                <span className="hidden sm:block">{s}</span>
              </div>
              {i < 3 && <div className={`flex-1 h-px ${i < stepIdx ? 'bg-brits-green' : 'bg-gray-200'}`} />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">

        {/* Step 1: Seat Selection */}
        {step === 'seats' && (
          <div className="space-y-4">
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Ticket size={18} /> Select {passengers} Seat{passengers > 1 ? 's' : ''}
              </h2>

              {/* Legend */}
              <div className="flex gap-4 mb-4 text-xs">
                <span className="flex items-center gap-1"><span className="w-4 h-4 bg-green-100 border border-green-400 rounded" /> Available</span>
                <span className="flex items-center gap-1"><span className="w-4 h-4 bg-brits-green rounded" /> Selected</span>
                <span className="flex items-center gap-1"><span className="w-4 h-4 bg-gray-200 rounded" /> Unavailable</span>
              </div>

              {seatMap ? Object.values(seatMap as Record<string, CoachSeats>).map((coach) => (
                <div key={coach.coach_id} className="mb-4">
                  <div className="text-sm font-medium text-gray-700 mb-2">
                    Coach {coach.coach_number} ({coach.coach_class_display}) — {coach.available_count} available
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {coach.seats.map((seat) => {
                      const isSelected = selectedSeats.includes(seat.id);
                      return (
                        <button
                          key={seat.id}
                          disabled={!seat.available}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedSeats(selectedSeats.filter((s) => s !== seat.id));
                            } else if (selectedSeats.length < passengers) {
                              setSelectedSeats([...selectedSeats, seat.id]);
                            } else {
                              toast.error(`Max ${passengers} seats allowed.`);
                            }
                          }}
                          className={`p-1.5 rounded text-xs font-medium transition-colors ${
                            isSelected ? 'bg-brits-green text-white' :
                            seat.available ? 'bg-green-100 border border-green-400 hover:bg-green-200' :
                            'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          {seat.seat_number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )) : (
                <div className="text-center text-gray-400 py-8">Loading seat map...</div>
              )}
            </div>

            <div className="card flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Selected: {selectedSeats.length}/{passengers}</div>
                <div className="font-bold text-lg">৳{(farePerTicket * selectedSeats.length).toFixed(2)}</div>
              </div>
              <button
                disabled={selectedSeats.length !== passengers || holdMutation.isPending}
                onClick={() => holdMutation.mutate()}
                className="btn-primary px-6"
              >
                {holdMutation.isPending ? 'Holding...' : 'Continue →'}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Passenger Details */}
        {step === 'passenger' && (
          <form onSubmit={handleSubmit((d) => bookMutation.mutate(d))} className="space-y-4">
            <div className="card">
              <h2 className="font-semibold mb-4">Contact Information</h2>
              <div className="space-y-3">
                <div>
                  <label className="label">Full Name</label>
                  <input className="input-field" {...register('contact_name', { required: true })} />
                </div>
                <div>
                  <label className="label">Phone Number</label>
                  <input className="input-field" type="tel" {...register('contact_phone', { required: true })} />
                </div>
                <div>
                  <label className="label">Email (optional)</label>
                  <input className="input-field" type="email" {...register('contact_email')} />
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <button type="button" className="btn-secondary" onClick={() => setStep('seats')}>← Back</button>
              <button type="submit" disabled={bookMutation.isPending} className="btn-primary px-6">
                {bookMutation.isPending ? 'Creating booking...' : 'Proceed to Payment →'}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Payment */}
        {step === 'payment' && booking && (
          <div className="space-y-4">
            <div className="card">
              <h2 className="font-semibold mb-2 flex items-center gap-2"><CreditCard size={18} /> Payment</h2>
              <div className="text-sm text-gray-600 mb-4">PNR: <strong>{booking.pnr}</strong></div>
              <div className="text-2xl font-bold text-brits-green mb-4">৳{booking.total_amount}</div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { method: 'bkash', label: '🟣 bKash' },
                  { method: 'nagad', label: '🟠 Nagad' },
                  { method: 'rocket', label: '💜 Rocket' },
                  { method: 'card', label: '💳 Card' },
                ].map((p) => (
                  <button
                    key={p.method}
                    onClick={() => payMutation.mutate(p.method)}
                    disabled={payMutation.isPending}
                    className="border-2 border-gray-200 hover:border-brits-green rounded-xl p-4 text-sm font-medium transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Confirmation */}
        {step === 'confirm' && booking && (
          <div className="card text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={32} className="text-brits-green" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
            <div className="text-3xl font-mono font-bold text-brits-green mb-4">{booking.pnr}</div>
            <p className="text-gray-500 text-sm mb-6">
              Your PNR is <strong>{booking.pnr}</strong>. Show this at the gate or to TTE.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => navigate('/e-ticket/my-bookings')}
                className="btn-primary"
              >
                View My Bookings
              </button>
              <button onClick={() => navigate('/e-ticket')} className="btn-secondary">
                Home
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
