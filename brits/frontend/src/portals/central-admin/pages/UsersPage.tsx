import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit2, ToggleLeft, Key } from 'lucide-react';
import toast from 'react-hot-toast';
import { Layout } from '../../../shared/components/Layout';
import { usersApi, rolesApi } from '../../../shared/api/endpoints';
import type { User } from '../../../shared/types';

const PORTAL_LABELS: Record<string, string> = {
  central_admin: 'Central Admin', admin: 'Admin',
  station_admin: 'Station Admin', station_counter: 'Counter',
  tte: 'TTE', agent: 'Agent', vending: 'Vending', e_ticket: 'E-Ticket',
};

export default function UsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    username: '', email: '', full_name: '', phone: '',
    portal: 'e_ticket', role: '', password: '', confirm_password: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => usersApi.list({ search }).then((r) => r.data),
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: () => rolesApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => usersApi.create(form),
    onSuccess: () => {
      toast.success('User created.');
      qc.invalidateQueries({ queryKey: ['users'] });
      setShowCreate(false);
      setForm({ username: '', email: '', full_name: '', phone: '', portal: 'e_ticket', role: '', password: '', confirm_password: '' });
    },
    onError: (err: any) => toast.error(JSON.stringify(err.response?.data)),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => usersApi.toggleActive(id),
    onSuccess: () => { toast.success('Status updated.'); qc.invalidateQueries({ queryKey: ['users'] }); },
  });

  return (
    <Layout portal="central_admin" title="User Management">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input-field pl-9 w-64"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New User
          </button>
        </div>

        {/* Create Form */}
        {showCreate && (
          <div className="card border-brits-green border-2">
            <h3 className="font-semibold mb-4">Create New User</h3>
            <div className="grid grid-cols-2 gap-3">
              {(['username', 'email', 'full_name', 'phone'] as const).map((f) => (
                <div key={f}>
                  <label className="label capitalize">{f.replace('_', ' ')}</label>
                  <input className="input-field" value={form[f]}
                    onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
                </div>
              ))}
              <div>
                <label className="label">Portal</label>
                <select className="input-field" value={form.portal}
                  onChange={(e) => setForm({ ...form, portal: e.target.value })}>
                  {Object.entries(PORTAL_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Role</label>
                <select className="input-field" value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="">-- No Role --</option>
                  {roles?.results?.map((r: any) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Password</label>
                <input className="input-field" type="password" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div>
                <label className="label">Confirm Password</label>
                <input className="input-field" type="password" value={form.confirm_password}
                  onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button className="btn-primary" onClick={() => createMutation.mutate()}>Create User</button>
              <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="card overflow-x-auto">
          {isLoading ? (
            <div className="text-center py-8 text-gray-400">Loading users...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Portal</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Station</th>
                  <th className="pb-3 font-medium">Last Login</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.results?.map((user: User) => (
                  <tr key={user.id}>
                    <td className="py-3">
                      <div className="font-medium">{user.full_name}</div>
                      <div className="text-gray-500 text-xs">{user.username} | {user.email}</div>
                    </td>
                    <td className="py-3">
                      <span className="badge-gray">{PORTAL_LABELS[user.portal] || user.portal}</span>
                    </td>
                    <td className="py-3 text-gray-600">{(user as any).role_name || '—'}</td>
                    <td className="py-3 text-gray-600">{user.station_name || '—'}</td>
                    <td className="py-3 text-gray-500 text-xs">
                      {user.last_login ? new Date(user.last_login).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3">
                      <span className={user.is_active ? 'badge-green' : 'badge-red'}>
                        {user.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleMutation.mutate(user.id)}
                          className="text-gray-400 hover:text-brits-green" title="Toggle Status"
                        >
                          <ToggleLeft size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
