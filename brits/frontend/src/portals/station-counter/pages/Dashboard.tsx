import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Search, RefreshCw, Printer } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { useAuthStore } from '../../../shared/store/authStore';

export default function CounterDashboard() {
  const user = useAuthStore((s) => s.user);
  return (
    <Layout portal="station_counter" title="Station Counter">
      <div className="space-y-4">
        <div className="card bg-gradient-to-r from-teal-600 to-teal-700 text-white">
          <div className="font-bold">{user?.station_name || 'Station Counter'}</div>
          <div className="text-teal-100 text-sm">Counter Staff: {user?.full_name}</div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Link to="/station-counter/booking" className="card hover:border-brits-green border-2 border-transparent text-center">
            <Ticket size={32} className="text-brits-green mx-auto mb-2" />
            <div className="font-semibold">New Booking</div>
            <div className="text-sm text-gray-500">Issue new ticket</div>
          </Link>
          <Link to="/station-counter/find" className="card hover:border-blue-500 border-2 border-transparent text-center">
            <Search size={32} className="text-blue-500 mx-auto mb-2" />
            <div className="font-semibold">Find Booking</div>
            <div className="text-sm text-gray-500">Search by PNR/phone</div>
          </Link>
          <Link to="/station-counter/cancel" className="card hover:border-red-500 border-2 border-transparent text-center">
            <RefreshCw size={32} className="text-red-500 mx-auto mb-2" />
            <div className="font-semibold">Cancel / Refund</div>
            <div className="text-sm text-gray-500">Process cancellation</div>
          </Link>
          <Link to="/station-counter/reprint" className="card hover:border-purple-500 border-2 border-transparent text-center">
            <Printer size={32} className="text-purple-500 mx-auto mb-2" />
            <div className="font-semibold">Reprint Ticket</div>
            <div className="text-sm text-gray-500">Print duplicate ticket</div>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
