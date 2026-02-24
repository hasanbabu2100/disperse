import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Train, Eye, EyeOff } from 'lucide-react';
import { authApi } from '../../../shared/api/endpoints';
import { useAuthStore } from '../../../shared/store/authStore';
import type { Portal } from '../../../shared/types';

type LoginForm = {
  username: string;
  password: string;
  portal: Portal;
};

const PORTAL_OPTIONS = [
  { value: 'e_ticket', label: 'E-Ticket (Online)' },
  { value: 'central_admin', label: 'Central Admin Panel' },
  { value: 'admin', label: 'Admin Panel' },
  { value: 'station_admin', label: 'Station Admin Panel' },
  { value: 'station_counter', label: 'Station Counter' },
  { value: 'tte', label: 'TTE Panel' },
  { value: 'agent', label: 'Agent Portal' },
  { value: 'vending', label: 'Vending Machine' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    defaultValues: { portal: 'e_ticket' }
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await authApi.login(data.username, data.password, data.portal);
      const { access, refresh, user } = res.data;
      setAuth(user, access, refresh);

      if (user.force_password_change) {
        toast.success('Please change your password.');
        navigate('/change-password');
        return;
      }

      toast.success(`Welcome, ${user.full_name}!`);
      const redirects: Record<string, string> = {
        central_admin: '/central-admin',
        admin: '/admin',
        station_admin: '/station-admin',
        station_counter: '/station-counter',
        tte: '/tte',
        agent: '/agent',
        vending: '/vending',
        e_ticket: '/e-ticket',
      };
      navigate(redirects[data.portal] || '/e-ticket');
    } catch (err: any) {
      const msg = err.response?.data?.non_field_errors?.[0]
        || err.response?.data?.detail
        || 'Login failed. Check credentials.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brits-dark to-brits-green flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 text-white">
            <Train size={40} className="text-brits-gold" />
            <div>
              <div className="text-2xl font-bold">BRITS</div>
              <div className="text-sm text-gray-300">Bangladesh Railway Integrated Ticketing System</div>
            </div>
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Sign In</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Portal Selection */}
            <div>
              <label className="label">Portal</label>
              <select className="input-field" {...register('portal', { required: true })}>
                {PORTAL_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Username */}
            <div>
              <label className="label">Username</label>
              <input
                type="text"
                className="input-field"
                placeholder="Enter username"
                {...register('username', { required: 'Username is required' })}
              />
              {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-field pr-10"
                  placeholder="Enter password"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/e-ticket" className="text-sm text-brits-green hover:underline">
              Book ticket without account →
            </Link>
          </div>
        </div>

        <p className="text-center text-gray-400 text-xs mt-4">
          © {new Date().getFullYear()} Bangladesh Railway | BRITS v1.0
        </p>
      </div>
    </div>
  );
}
