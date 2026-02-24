import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-brits-dark">
      <div className="text-center text-white">
        <ShieldOff size={64} className="text-brits-red mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
        <p className="text-gray-400 mb-6">You do not have permission to access this portal.</p>
        <Link to="/login" className="btn-primary">Return to Login</Link>
      </div>
    </div>
  );
}
