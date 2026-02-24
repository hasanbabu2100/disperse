import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { ticketsApi } from '../../../shared/api/endpoints';

export default function BookingsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['bookings', search, status],
    queryFn: () => ticketsApi.bookings.list({ search, status }).then((r) => r.data),
  });

  const statusColors: Record<string, string> = {
    confirmed: 'badge-green', pending: 'badge-yellow',
    cancelled: 'badge-red', checked_in: 'badge-green',
  };

  return (
    <Layout portal="central_admin" title="Booking Management">
      <div className="space-y-4">
        <div className="flex gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input-field pl-9 w-64" placeholder="Search PNR, name, phone..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input-field w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="card overflow-x-auto">
          {isLoading ? <div className="text-center py-8 text-gray-400">Loading...</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">PNR</th>
                  <th className="pb-3 font-medium">Passenger</th>
                  <th className="pb-3 font-medium">Train</th>
                  <th className="pb-3 font-medium">Route</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Tickets</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Source</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.results?.map((b: any) => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="py-3 font-mono font-bold text-brits-green">{b.pnr}</td>
                    <td className="py-3">
                      <div>{b.passenger_name}</div>
                      <div className="text-xs text-gray-400">{b.passenger_phone}</div>
                    </td>
                    <td className="py-3">{b.train_number}</td>
                    <td className="py-3 text-gray-500 text-xs">{b.from_station_name} → {b.to_station_name}</td>
                    <td className="py-3 text-gray-500">{b.departure_date}</td>
                    <td className="py-3 text-center">{b.ticket_count}</td>
                    <td className="py-3 font-medium">৳{b.total_amount}</td>
                    <td className="py-3 text-gray-500 text-xs">{b.booking_source}</td>
                    <td className="py-3">
                      <span className={statusColors[b.status] || 'badge-gray'}>{b.status_display}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data && (
            <div className="mt-3 text-xs text-gray-400">
              Total: {data.count} bookings
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
