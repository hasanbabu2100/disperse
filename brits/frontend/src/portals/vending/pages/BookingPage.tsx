import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Train, ArrowLeft, Clock } from 'lucide-react';
import { railwayApi } from '../../../shared/api/endpoints';

// Vending machine has 5-minute session timeout
const SESSION_TIMEOUT = 5 * 60;

export default function VendingBookingPage() {
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState(SESSION_TIMEOUT);
  const [step, setStep] = useState<'form' | 'results'>('form');
  const [form, setForm] = useState({ from_station: '', to_station: '', journey_date: '', passengers: '1' });
  const [results, setResults] = useState<any[]>([]);

  // Session countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { navigate('/vending'); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const searchMutation = useMutation({
    mutationFn: () => railwayApi.search({
      from_station: form.from_station,
      to_station: form.to_station,
      journey_date: form.journey_date,
      passengers: Number(form.passengers),
    }),
    onSuccess: (res) => { setResults(res.data.results); setStep('results'); },
    onError: () => toast.error('Search failed'),
  });

  const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const secs = (timeLeft % 60).toString().padStart(2, '0');

  return (
    <div className="min-h-screen bg-brits-dark text-white">
      {/* Top Bar */}
      <div className="bg-brits-green px-6 py-3 flex items-center justify-between">
        <button onClick={() => navigate('/vending')} className="flex items-center gap-2 text-white">
          <ArrowLeft size={20} /> Back
        </button>
        <div className="flex items-center gap-2 text-white">
          <Clock size={16} className={timeLeft < 60 ? 'text-red-300 animate-pulse' : ''} />
          <span className={`font-mono ${timeLeft < 60 ? 'text-red-300' : ''}`}>{mins}:{secs}</span>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-8">
        {step === 'form' && (
          <div>
            <h1 className="text-2xl font-bold text-center mb-8">Search Trains</h1>
            <div className="space-y-4">
              {[
                { label: 'From Station (Code)', field: 'from_station', placeholder: 'e.g. DHAKA', upper: true },
                { label: 'To Station (Code)', field: 'to_station', placeholder: 'e.g. CTGM', upper: true },
                { label: 'Journey Date', field: 'journey_date', type: 'date' },
              ].map(({ label, field, placeholder, type, upper }) => (
                <div key={field}>
                  <label className="block text-gray-300 mb-2 text-lg">{label}</label>
                  <input
                    type={type || 'text'}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-4 text-white text-xl placeholder-gray-400 focus:outline-none focus:border-brits-gold"
                    placeholder={placeholder}
                    value={form[field as keyof typeof form]}
                    onChange={(e) => setForm({ ...form, [field]: upper ? e.target.value.toUpperCase() : e.target.value })}
                    min={type === 'date' ? new Date().toISOString().split('T')[0] : undefined}
                  />
                </div>
              ))}
              <button
                className="w-full bg-brits-gold text-brits-dark text-xl font-bold py-5 rounded-xl mt-4"
                disabled={!form.from_station || !form.to_station || !form.journey_date || searchMutation.isPending}
                onClick={() => searchMutation.mutate()}
              >
                {searchMutation.isPending ? 'Searching...' : '🔍 Search Trains'}
              </button>
            </div>
          </div>
        )}

        {step === 'results' && (
          <div>
            <h1 className="text-xl font-bold mb-6">{results.length} Trains Found</h1>
            {results.length === 0 && (
              <div className="text-center text-gray-400 py-8">No trains available</div>
            )}
            {results.map((train) => (
              <div key={train.train_id} className="bg-white/10 rounded-xl p-4 mb-4">
                <div className="font-bold text-lg mb-2">{train.train_number} - {train.train_name}</div>
                <div className="flex justify-between text-gray-300 text-sm mb-3">
                  <span>{train.departure} {train.from_station.name}</span>
                  <span>→</span>
                  <span>{train.arrival} {train.to_station.name}</span>
                </div>
                {train.fares.map((fare: any) => (
                  <button
                    key={fare.coach_class}
                    disabled={fare.available_seats === 0}
                    className={`w-full py-3 rounded-lg mb-2 font-medium ${
                      fare.available_seats > 0
                        ? 'bg-brits-green text-white hover:bg-green-500'
                        : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {fare.coach_class_display} — ৳{fare.total_fare}
                    {fare.available_seats === 0 ? ' (Sold Out)' : ` (${fare.available_seats} seats)`}
                  </button>
                ))}
              </div>
            ))}
            <button className="w-full border border-white/20 rounded-xl py-3" onClick={() => setStep('form')}>
              ← Back to Search
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
