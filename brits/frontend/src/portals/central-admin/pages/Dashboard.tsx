import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ticket, Train, Users, DollarSign, TrendingUp, Activity } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { ticketsApi, usersApi, railwayApi } from '../../../shared/api/endpoints';

function StatCard({ label, value, icon: Icon, color, trend }: any) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
        {trend && <div className="text-xs text-green-600 mt-0.5">↑ {trend}</div>}
      </div>
    </div>
  );
}

export default function CentralAdminDashboard() {
  const { data: bookings } = useQuery({
    queryKey: ['bookings-today'],
    queryFn: () => ticketsApi.bookings.list({ ordering: '-created_at', page_size: 10 }).then((r) => r.data),
  });
  const { data: users } = useQuery({
    queryKey: ['users-count'],
    queryFn: () => usersApi.list({ page_size: 1 }).then((r) => r.data),
  });
  const { data: trains } = useQuery({
    queryKey: ['trains-count'],
    queryFn: () => railwayApi.trains.list({ page_size: 1 }).then((r) => r.data),
  });

  return (
    <Layout portal="central_admin" title="Central Admin Dashboard">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Bookings Today"
            value={bookings?.count || 0}
            icon={Ticket}
            color="bg-brits-green"
          />
          <StatCard
            label="Active Trains"
            value={trains?.count || 0}
            icon={Train}
            color="bg-blue-500"
          />
          <StatCard
            label="Registered Users"
            value={users?.count || 0}
            icon={Users}
            color="bg-purple-500"
          />
          <StatCard
            label="Revenue Today"
            value="৳0"
            icon={DollarSign}
            color="bg-orange-500"
          />
        </div>

        {/* Portal Status Cards */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Portal Status</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'TTE Panel', status: 'online', users: 12 },
              { label: 'Agent Portals', status: 'online', users: 45 },
              { label: 'Station Counters', status: 'online', users: 28 },
              { label: 'Vending Machines', status: 'partial', users: 6 },
            ].map((p) => (
              <div key={p.label} className="p-3 border rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2 h-2 rounded-full ${p.status === 'online' ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  <span className="text-sm font-medium">{p.label}</span>
                </div>
                <div className="text-xs text-gray-500">{p.users} active sessions</div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity size={18} /> Recent Bookings
          </h2>
          {bookings?.results?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="pb-2 font-medium">PNR</th>
                    <th className="pb-2 font-medium">Passenger</th>
                    <th className="pb-2 font-medium">Route</th>
                    <th className="pb-2 font-medium">Date</th>
                    <th className="pb-2 font-medium">Amount</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.results.map((b: any) => (
                    <tr key={b.id}>
                      <td className="py-2 font-mono font-medium">{b.pnr}</td>
                      <td className="py-2">{b.passenger_name}</td>
                      <td className="py-2 text-gray-500">{b.from_station_name} → {b.to_station_name}</td>
                      <td className="py-2 text-gray-500">{b.departure_date}</td>
                      <td className="py-2 font-medium">৳{b.total_amount}</td>
                      <td className="py-2">
                        <span className={
                          b.status === 'confirmed' ? 'badge-green' :
                          b.status === 'cancelled' ? 'badge-red' : 'badge-yellow'
                        }>{b.status_display}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center text-gray-400 py-8">No bookings yet</div>
          )}
        </div>
      </div>
    </Layout>
  );
}
