import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Train, Ticket } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { railwayApi, ticketsApi, paymentsApi } from '../../../shared/api/endpoints';

export default function CounterBookingPage() {
  const [step, setStep] = useState<'search' | 'seats' | 'confirm'>('search');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<any>(null);
  const [selectedFare, setSelectedFare] = useState<any>(null);
  const [seatMap, setSeatMap] = useState<any>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [sessionKey] = useState(() => Math.random().toString(36).substring(2));
  const [booking, setBooking] = useState<any>(null);

  const { register, handleSubmit, getValues } = useForm({
    defaultValues: {
      from_station: '', to_station: '', journey_date: '',
      passengers: 1, passenger_name: '', passenger_phone: '', passenger_nid: '',
    }
  });

  const searchMutation = useMutation({
    mutationFn: (data: any) => railwayApi.search(data),
    onSuccess: (res) => { setSearchResults(res.data.results); setStep('seats'); },
    onError: () => toast.error('Search failed'),
  });

  const seatMapQuery = useQuery({
    queryKey: ['seat-map-counter', selectedTrain?.schedule_id, selectedFare?.coach_class],
    queryFn: () => ticketsApi.seatMap(selectedTrain.schedule_id, selectedFare.coach_class).then((r) => r.data),
    enabled: !!(selectedTrain?.schedule_id && selectedFare),
  });

  const holdMutation = useMutation({
    mutationFn: () => ticketsApi.holdSeats({
      seat_ids: selectedSeats,
      schedule_id: selectedTrain.schedule_id,
      session_key: sessionKey,
    }),
    onError: (err: any) => toast.error(err.response?.data?.error || 'Hold failed'),
  });

  const bookMutation = useMutation({
    mutationFn: (formData: any) => ticketsApi.createBooking({
      schedule_id: selectedTrain.schedule_id,
      from_station_id: selectedTrain.from_station.code,
      to_station_id: selectedTrain.to_station.code,
      passengers: selectedSeats.map((seatId) => ({
        seat_id: seatId,
        name: formData.passenger_name,
        type: 'adult',
        fare: selectedFare.total_fare,
      })),
      contact_name: formData.passenger_name,
      contact_phone: formData.passenger_phone,
      session_key: sessionKey,
    }),
    onSuccess: (res) => {
      setBooking(res.data);
      setStep('confirm');
      toast.success(`Booking created: ${res.data.pnr}`);
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Booking failed'),
  });

  return (
    <Layout portal="station_counter" title="New Booking">
      <div className="max-w-2xl mx-auto space-y-4">
        {step === 'search' && (
          <form onSubmit={handleSubmit((d) => searchMutation.mutate(d))} className="card space-y-3">
            <h2 className="font-semibold">Search Trains</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">From Station (code)</label>
                <input className="input-field uppercase" {...register('from_station', { required: true })} />
              </div>
              <div>
                <label className="label">To Station (code)</label>
                <input className="input-field uppercase" {...register('to_station', { required: true })} />
              </div>
              <div>
                <label className="label">Journey Date</label>
                <input type="date" className="input-field" {...register('journey_date', { required: true })} />
              </div>
              <div>
                <label className="label">Passengers</label>
                <select className="input-field" {...register('passengers')}>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Passenger Name</label>
                <input className="input-field" {...register('passenger_name', { required: true })} />
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input-field" {...register('passenger_phone', { required: true })} />
              </div>
            </div>
            <button type="submit" disabled={searchMutation.isPending} className="btn-primary w-full">
              {searchMutation.isPending ? 'Searching...' : 'Search'}
            </button>
          </form>
        )}

        {step === 'seats' && (
          <div className="space-y-3">
            <button className="text-sm text-brits-green" onClick={() => setStep('search')}>← Back to Search</button>
            {searchResults.map((train) => (
              <div key={train.train_id} className="card">
                <div className="font-semibold mb-2">{train.train_number} - {train.train_name}</div>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {train.fares.map((fare: any) => (
                    <button
                      key={fare.coach_class}
                      disabled={fare.available_seats === 0}
                      onClick={() => { setSelectedTrain(train); setSelectedFare(fare); }}
                      className={`p-2 rounded-lg border text-sm text-left ${
                        selectedFare?.coach_class === fare.coach_class && selectedTrain?.train_id === train.train_id
                          ? 'border-brits-green bg-green-50' : 'border-gray-200 hover:border-gray-400'
                      }`}
                    >
                      <div className="font-medium">{fare.coach_class_display}</div>
                      <div className="text-brits-green font-bold">৳{fare.total_fare}</div>
                      <div className="text-gray-500 text-xs">{fare.available_seats} seats</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {selectedTrain && selectedFare && seatMapQuery.data && (
              <div className="card">
                <h3 className="font-medium mb-3">Select Seats</h3>
                {Object.values(seatMapQuery.data as any).map((coach: any) => (
                  <div key={coach.coach_id} className="mb-3">
                    <div className="text-sm font-medium mb-2">Coach {coach.coach_number}</div>
                    <div className="grid grid-cols-8 gap-1">
                      {coach.seats.map((seat: any) => {
                        const isSelected = selectedSeats.includes(seat.id);
                        return (
                          <button
                            key={seat.id}
                            disabled={!seat.available}
                            onClick={() => {
                              if (isSelected) setSelectedSeats(selectedSeats.filter((s) => s !== seat.id));
                              else setSelectedSeats([...selectedSeats, seat.id]);
                            }}
                            className={`p-1 rounded text-xs ${
                              isSelected ? 'bg-brits-green text-white' :
                              seat.available ? 'bg-green-100 border border-green-400' :
                              'bg-gray-200 text-gray-400 cursor-not-allowed'
                            }`}
                          >{seat.seat_number}</button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="flex justify-between items-center mt-3">
                  <span className="text-sm">Selected: {selectedSeats.length}</span>
                  <button
                    disabled={selectedSeats.length === 0}
                    onClick={() => {
                      holdMutation.mutate(undefined, {
                        onSuccess: () => bookMutation.mutate(getValues())
                      });
                    }}
                    className="btn-primary"
                  >
                    Confirm Booking
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'confirm' && booking && (
          <div className="card text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Ticket size={32} className="text-brits-green" />
            </div>
            <h2 className="text-xl font-bold">Booking Confirmed</h2>
            <div className="text-3xl font-mono font-bold text-brits-green my-3">{booking.pnr}</div>
            <div className="text-sm text-gray-600 mb-4">Amount: ৳{booking.total_amount}</div>
            <div className="flex gap-3 justify-center">
              <button className="btn-primary" onClick={() => window.print()}>Print Ticket</button>
              <button className="btn-secondary" onClick={() => {
                setStep('search'); setSelectedSeats([]); setSelectedTrain(null); setSelectedFare(null);
              }}>New Booking</button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
