import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Train, Search, MapPin, Calendar, Users, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../../shared/store/authStore';

export default function ETicketHome() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const [form, setForm] = useState({
    from_station: '', to_station: '', journey_date: '', passengers: '1'
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(form);
    navigate(`/e-ticket/search?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-brits-dark to-brits-green">
      {/* Nav */}
      <nav className="bg-brits-dark/80 backdrop-blur px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white font-bold text-lg">
          <Train size={24} className="text-brits-gold" />
          <span>BRITS</span>
        </div>
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <Link to="/portal" className="text-white text-sm hover:text-brits-gold transition-colors">
              My Portal
            </Link>
          ) : (
            <Link to="/login" className="text-white text-sm hover:text-brits-gold transition-colors">
              Staff Login
            </Link>
          )}
          <Link to="/e-ticket/my-bookings"
            className="bg-brits-gold text-brits-dark px-4 py-1.5 rounded-lg text-sm font-medium">
            My Bookings
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="max-w-4xl mx-auto px-4 pt-16 pb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-3">
          বাংলাদেশ রেলওয়ে
        </h1>
        <p className="text-gray-300 text-lg mb-10">
          Book train tickets online — fast, secure, convenient
        </p>

        {/* Search Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 text-left">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Search Trains</h2>
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">From Station</label>
              <div className="relative">
                <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text" className="input-field pl-9"
                  placeholder="e.g. DHAKA"
                  value={form.from_station}
                  onChange={(e) => setForm({ ...form, from_station: e.target.value.toUpperCase() })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">To Station</label>
              <div className="relative">
                <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text" className="input-field pl-9"
                  placeholder="e.g. CTGM"
                  value={form.to_station}
                  onChange={(e) => setForm({ ...form, to_station: e.target.value.toUpperCase() })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Journey Date</label>
              <div className="relative">
                <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="date" className="input-field pl-9"
                  min={new Date().toISOString().split('T')[0]}
                  value={form.journey_date}
                  onChange={(e) => setForm({ ...form, journey_date: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Passengers</label>
              <div className="relative">
                <Users size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  className="input-field pl-9"
                  value={form.passengers}
                  onChange={(e) => setForm({ ...form, passengers: e.target.value })}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n} Passenger{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                <Search size={18} />
                Search Available Trains
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-4xl mx-auto px-4 pb-16 grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        {[
          { icon: '🔒', title: 'Secure Booking', desc: 'SSL encrypted, ACID-compliant transactions' },
          { icon: '📱', title: 'Mobile Friendly', desc: 'Book from any device, anywhere' },
          { icon: '🎫', title: 'Instant Ticket', desc: 'QR code ticket delivered instantly' },
        ].map((f) => (
          <div key={f.title} className="bg-white/10 backdrop-blur rounded-xl p-5 text-white">
            <div className="text-3xl mb-2">{f.icon}</div>
            <div className="font-semibold">{f.title}</div>
            <div className="text-sm text-gray-300 mt-1">{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
