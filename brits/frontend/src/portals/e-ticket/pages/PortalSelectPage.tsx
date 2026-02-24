import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Train, Shield, MapPin, UserCheck, Tv2, Users } from 'lucide-react';

const portals = [
  { id: 'central_admin', label: 'Central Admin', icon: Shield, color: 'bg-purple-600', desc: 'Full system administration' },
  { id: 'admin', label: 'Admin Panel', icon: Users, color: 'bg-blue-600', desc: 'Regional administration' },
  { id: 'station_admin', label: 'Station Admin', icon: MapPin, color: 'bg-green-600', desc: 'Station management' },
  { id: 'station_counter', label: 'Station Counter', icon: Tv2, color: 'bg-teal-600', desc: 'Ticket sales counter' },
  { id: 'tte', label: 'TTE Panel', icon: UserCheck, color: 'bg-orange-600', desc: 'Ticket verification' },
  { id: 'agent', label: 'Agent Portal', icon: Users, color: 'bg-indigo-600', desc: 'Authorized agents' },
  { id: 'vending', label: 'Vending Machine', icon: Tv2, color: 'bg-red-600', desc: 'Automated kiosk' },
  { id: 'e_ticket', label: 'E-Ticket', icon: Train, color: 'bg-brits-green', desc: 'Online self-service' },
];

export default function PortalSelectPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-brits-dark flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center text-white mb-8">
          <Train size={48} className="text-brits-gold mx-auto mb-3" />
          <h1 className="text-2xl font-bold">BRITS Portal Access</h1>
          <p className="text-gray-400 text-sm mt-1">Select your portal to continue</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <button
                key={portal.id}
                onClick={() => navigate(`/login?portal=${portal.id}`)}
                className="bg-white/10 hover:bg-white/20 text-white rounded-xl p-4 text-left transition-colors"
              >
                <div className={`w-10 h-10 ${portal.color} rounded-lg flex items-center justify-center mb-3`}>
                  <Icon size={20} />
                </div>
                <div className="font-medium">{portal.label}</div>
                <div className="text-xs text-gray-400 mt-0.5">{portal.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
