import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Train, Ticket, Clock } from 'lucide-react';

// Vending machine portal - full-screen kiosk UI
// IP verification is handled by backend middleware
export default function VendingHomePage() {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-brits-dark flex flex-col items-center justify-center text-white select-none">
      {/* Header Bar */}
      <div className="absolute top-0 left-0 right-0 bg-brits-green px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Train size={28} className="text-white" />
          <div>
            <div className="font-bold text-lg">Bangladesh Railway</div>
            <div className="text-green-100 text-xs">Automated Ticket Vending Machine</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-mono font-bold">
            {time.toLocaleTimeString('en-BD', { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div className="text-green-100 text-xs">
            {time.toLocaleDateString('en-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="text-center mt-16">
        <div className="text-6xl mb-4">🚂</div>
        <h1 className="text-4xl font-bold mb-2">স্বাগতম</h1>
        <p className="text-gray-300 text-lg mb-12">Touch to buy your train ticket</p>

        <button
          onClick={() => navigate('/vending/booking')}
          className="bg-brits-green hover:bg-green-500 text-white text-2xl font-bold px-16 py-8 rounded-3xl transition-all transform hover:scale-105 shadow-2xl"
        >
          <Ticket size={48} className="mx-auto mb-3" />
          টিকিট কিনুন
          <div className="text-base font-normal mt-1">Buy Ticket</div>
        </button>

        <div className="mt-12 text-gray-400 text-sm">
          Accepts: bKash, Nagad, Debit/Credit Card
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 bg-brits-dark/80 px-8 py-2 flex items-center justify-between text-xs text-gray-400">
        <span>BRITS Vending System v1.0</span>
        <span className="flex items-center gap-1"><Clock size={12} /> Session timeout: 5 minutes</span>
      </div>
    </div>
  );
}
