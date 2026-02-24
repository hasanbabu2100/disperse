import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Search, Ticket, Train } from 'lucide-react';
import { ticketsApi } from '../../../shared/api/endpoints';
import type { Booking } from '../../../shared/types';

export default function MyBookingsPage() {
  const [pnr, setPnr] = useState('');
  const [phone, setPhone] = useState('');
  const [searched, setSearched] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['booking-pnr', pnr],
    queryFn: () => ticketsApi.getByPnr(pnr, phone).then((r) => r.data),
    enabled: false,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    refetch();
  };

  const statusColors: Record<string, string> = {
    confirmed: 'badge-green',
    pending: 'badge-yellow',
    cancelled: 'badge-red',
    checked_in: 'badge-green',
  };

  return (
    <div className="min-h-screen bg-brits-light">
      <div className="bg-brits-dark text-white px-4 py-4">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Ticket size={22} /> My Bookings
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {/* PNR Search */}
        <div className="card">
          <h2 className="font-semibold mb-4">Find Booking by PNR</h2>
          <form onSubmit={handleSearch} className="flex gap-3">
            <input
              className="input-field flex-1"
              placeholder="Enter PNR (e.g. AB1234XY90)"
              value={pnr}
              onChange={(e) => setPnr(e.target.value.toUpperCase())}
            />
            <input
              className="input-field w-36"
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <button type="submit" className="btn-primary px-4">
              <Search size={18} />
            </button>
          </form>
        </div>

        {/* Result */}
        {isLoading && <div className="text-center py-8 text-gray-500">Searching...</div>}
        {searched && !isLoading && !data && (
          <div className="card text-center text-gray-500">No booking found. Check PNR and phone number.</div>
        )}

        {data && (
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="text-2xl font-mono font-bold text-brits-green">{data.pnr}</div>
                <div className="text-sm text-gray-500">{data.passenger_name} | {data.passenger_phone}</div>
              </div>
              <span className={statusColors[data.status] || 'badge-gray'}>
                {data.status_display}
              </span>
            </div>

            <div className="flex items-center gap-4 mb-4 p-3 bg-gray-50 rounded-lg">
              <div>
                <div className="font-bold">{data.departure_time}</div>
                <div className="text-xs text-gray-500">{data.from_station_name}</div>
              </div>
              <Train size={20} className="text-gray-400 flex-1" />
              <div className="text-right">
                <div className="font-bold">{data.departure_time}</div>
                <div className="text-xs text-gray-500">{data.to_station_name}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <div><span className="text-gray-500">Train:</span> {data.train_number} - {data.train_name}</div>
              <div><span className="text-gray-500">Date:</span> {data.departure_date}</div>
              <div><span className="text-gray-500">Tickets:</span> {data.tickets?.length}</div>
              <div><span className="text-gray-500">Amount:</span> ৳{data.total_amount}</div>
            </div>

            {/* Tickets */}
            {data.tickets?.map((ticket: any) => (
              <div key={ticket.id} className="border rounded-lg p-3 mb-2 text-sm">
                <div className="flex justify-between">
                  <div>
                    <strong>{ticket.passenger_name}</strong>
                    <div className="text-gray-500">Coach {ticket.coach_number} | Seat {ticket.seat_number} | {ticket.coach_class}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs text-gray-400">{ticket.ticket_number}</div>
                    <div className="font-bold">৳{ticket.fare}</div>
                  </div>
                </div>
              </div>
            ))}

            {/* QR Code */}
            {data.status === 'confirmed' && (
              <div className="flex justify-center mt-4">
                <QRCodeSVG
                  value={`BRITS:${data.pnr}:${data.passenger_phone}`}
                  size={128}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
