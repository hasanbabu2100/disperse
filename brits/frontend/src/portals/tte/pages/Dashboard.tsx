import React from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Calendar, ClipboardList } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { useAuthStore } from '../../../shared/store/authStore';

export default function TTEDashboard() {
  const user = useAuthStore((s) => s.user);
  return (
    <Layout portal="tte" title="TTE Dashboard">
      <div className="space-y-4">
        <div className="card bg-gradient-to-r from-brits-green to-green-700 text-white">
          <div className="text-lg font-bold">Welcome, {user?.full_name}</div>
          <div className="text-green-100 text-sm">Traveling Ticket Examiner</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/tte/verify" className="card hover:border-brits-green border-2 border-transparent transition-colors text-center">
            <CheckSquare size={32} className="text-brits-green mx-auto mb-2" />
            <div className="font-semibold">Verify Ticket</div>
            <div className="text-sm text-gray-500">Scan QR or enter PNR</div>
          </Link>
          <Link to="/tte/assignments" className="card hover:border-brits-green border-2 border-transparent transition-colors text-center">
            <Calendar size={32} className="text-blue-500 mx-auto mb-2" />
            <div className="font-semibold">My Assignments</div>
            <div className="text-sm text-gray-500">Today's journey schedule</div>
          </Link>
          <Link to="/tte/log" className="card hover:border-brits-green border-2 border-transparent transition-colors text-center">
            <ClipboardList size={32} className="text-purple-500 mx-auto mb-2" />
            <div className="font-semibold">Verification Log</div>
            <div className="text-sm text-gray-500">Today's checks</div>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
