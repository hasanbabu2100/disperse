import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket, ClipboardList, DollarSign } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '../../../shared/components/Layout';
import { ticketsApi } from '../../../shared/api/endpoints';
import { useAuthStore } from '../../../shared/store/authStore';

export default function AgentDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({
    queryKey: ['agent-bookings-today'],
    queryFn: () => ticketsApi.bookings.list({ page_size: 5 }).then((r) => r.data),
  });

  return (
    <Layout portal="agent" title="Agent Dashboard">
      <div className="space-y-4">
        {/* Balance Card */}
        <div className="card bg-gradient-to-r from-indigo-600 to-indigo-700 text-white">
          <div className="text-sm text-indigo-200 mb-1">Available Balance</div>
          <div className="text-3xl font-bold">৳0.00</div>
          <div className="text-indigo-200 text-sm mt-1">{user?.full_name} | Agent Portal</div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Link to="/agent/booking" className="card hover:border-brits-green border-2 border-transparent text-center">
            <Ticket size={28} className="text-brits-green mx-auto mb-2" />
            <div className="font-semibold text-sm">New Booking</div>
          </Link>
          <Link to="/agent/history" className="card hover:border-blue-500 border-2 border-transparent text-center">
            <ClipboardList size={28} className="text-blue-500 mx-auto mb-2" />
            <div className="font-semibold text-sm">History</div>
          </Link>
          <Link to="/agent/commission" className="card hover:border-yellow-500 border-2 border-transparent text-center">
            <DollarSign size={28} className="text-yellow-500 mx-auto mb-2" />
            <div className="font-semibold text-sm">Commission</div>
          </Link>
        </div>

        {/* Recent Bookings */}
        <div className="card">
          <h2 className="font-semibold mb-3">Recent Bookings</h2>
          {data?.results?.length ? (
            <div className="space-y-2">
              {data.results.map((b: any) => (
                <div key={b.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                  <div>
                    <span className="font-mono font-bold">{b.pnr}</span>
                    <span className="ml-2 text-gray-500">{b.passenger_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">৳{b.total_amount}</span>
                    <span className={b.status === 'confirmed' ? 'badge-green' : 'badge-yellow'}>
                      {b.status_display}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-4">No bookings yet</div>
          )}
        </div>
      </div>
    </Layout>
  );
}
