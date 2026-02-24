import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Train, Users, BarChart3, Calendar } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '../../../shared/components/Layout';
import { ticketsApi } from '../../../shared/api/endpoints';

export default function AdminDashboard() {
  const { data } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => ticketsApi.bookings.list({ page_size: 5 }).then((r) => r.data),
  });

  const adminModules = [
    { label: 'Bookings', path: '/admin/bookings', icon: Ticket, color: 'bg-brits-green' },
    { label: 'Trains', path: '/admin/trains', icon: Train, color: 'bg-blue-500' },
    { label: 'Schedules', path: '/admin/schedules', icon: Calendar, color: 'bg-purple-500' },
    { label: 'Users', path: '/admin/users', icon: Users, color: 'bg-orange-500' },
    { label: 'Reports', path: '/admin/reports', icon: BarChart3, color: 'bg-teal-500' },
  ];

  return (
    <Layout portal="admin" title="Admin Panel">
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {adminModules.map((m) => (
            <Link key={m.path} to={m.path}
              className="card hover:shadow-md transition-shadow text-center">
              <div className={`w-10 h-10 ${m.color} rounded-xl flex items-center justify-center mx-auto mb-2`}>
                <m.icon size={20} className="text-white" />
              </div>
              <div className="text-sm font-medium">{m.label}</div>
            </Link>
          ))}
        </div>

        <div className="card">
          <h2 className="font-semibold mb-3">Recent Bookings</h2>
          {data?.results?.map((b: any) => (
            <div key={b.id} className="flex items-center justify-between py-2 border-b last:border-0 text-sm">
              <div>
                <span className="font-mono font-bold">{b.pnr}</span>
                <span className="ml-2 text-gray-600">{b.passenger_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>৳{b.total_amount}</span>
                <span className={b.status === 'confirmed' ? 'badge-green' : 'badge-yellow'}>
                  {b.status_display}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
