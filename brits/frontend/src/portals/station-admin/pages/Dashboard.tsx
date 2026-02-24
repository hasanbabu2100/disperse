import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Train, Ticket, Users, BarChart3 } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { useAuthStore } from '../../../shared/store/authStore';
import { ticketsApi, railwayApi } from '../../../shared/api/endpoints';

export default function StationAdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: schedules } = useQuery({
    queryKey: ['station-schedules'],
    queryFn: () => railwayApi.schedules.list({ ordering: 'departure_date', page_size: 10 }).then((r) => r.data),
  });

  return (
    <Layout portal="station_admin" title={`Station Admin - ${user?.station_name || 'Station'}`}>
      <div className="space-y-4">
        <div className="card bg-gradient-to-r from-green-700 to-brits-green text-white">
          <div className="font-bold text-lg">{user?.station_name || 'My Station'}</div>
          <div className="text-green-100 text-sm">{user?.full_name} | Station Administrator</div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Today\'s Trains', value: 0, icon: Train, color: 'text-blue-500' },
            { label: 'Tickets Sold', value: 0, icon: Ticket, color: 'text-green-500' },
            { label: 'Active Staff', value: 0, icon: Users, color: 'text-purple-500' },
            { label: 'Revenue Today', value: '৳0', icon: BarChart3, color: 'text-orange-500' },
          ].map((s) => (
            <div key={s.label} className="card text-center">
              <s.icon size={28} className={`${s.color} mx-auto mb-2`} />
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <h2 className="font-semibold mb-3">Upcoming Trains</h2>
          {schedules?.results?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 border-b">
                  <th className="pb-2 text-left font-medium">Train</th>
                  <th className="pb-2 text-left font-medium">Date</th>
                  <th className="pb-2 text-left font-medium">Time</th>
                  <th className="pb-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {schedules.results.map((s: any) => (
                  <tr key={s.id}>
                    <td className="py-2 font-medium">{s.train_number} - {s.train_name}</td>
                    <td className="py-2 text-gray-500">{s.departure_date}</td>
                    <td className="py-2 text-gray-500">{s.departure_time}</td>
                    <td className="py-2">
                      <span className={s.status === 'scheduled' ? 'badge-green' : 'badge-yellow'}>
                        {s.status_display}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center text-gray-400 py-6">No upcoming trains</div>
          )}
        </div>
      </div>
    </Layout>
  );
}
