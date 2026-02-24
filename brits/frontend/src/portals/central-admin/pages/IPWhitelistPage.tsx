import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Globe, Trash2, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Layout } from '../../../shared/components/Layout';
import { ipApi } from '../../../shared/api/endpoints';
import type { IPWhitelist } from '../../../shared/types';

const IP_TYPES = [
  { value: 'vending', label: 'Vending Machine' },
  { value: 'agent', label: 'Agent' },
  { value: 'station_admin', label: 'Station Admin' },
  { value: 'station_counter', label: 'Station Counter' },
  { value: 'admin', label: 'Admin Panel' },
];

export default function IPWhitelistPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ ip_address: '', ip_type: 'vending', label: '', notes: '' });
  const [filter, setFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['ip-whitelist', filter],
    queryFn: () => ipApi.list({ ip_type: filter || undefined }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => ipApi.create(form),
    onSuccess: () => {
      toast.success('IP added to whitelist.');
      qc.invalidateQueries({ queryKey: ['ip-whitelist'] });
      setShowCreate(false);
      setForm({ ip_address: '', ip_type: 'vending', label: '', notes: '' });
    },
    onError: (err: any) => toast.error(JSON.stringify(err.response?.data)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ipApi.delete(id),
    onSuccess: () => { toast.success('IP removed.'); qc.invalidateQueries({ queryKey: ['ip-whitelist'] }); },
  });

  const typeColors: Record<string, string> = {
    vending: 'badge-red', agent: 'badge-yellow',
    station_admin: 'badge-green', station_counter: 'badge-gray', admin: 'bg-purple-100 text-purple-800 badge-gray',
  };

  return (
    <Layout portal="central_admin" title="IP Whitelist Management">
      <div className="space-y-4">
        {/* Info Banner */}
        <div className="card bg-blue-50 border-blue-200">
          <div className="flex items-start gap-3">
            <Globe size={20} className="text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-700">
              <strong>IP-Based Access Control:</strong> Vending machines, agents, station admins, and counters
              can only access their portals from whitelisted IPs. Unauthorized IPs receive 403 Forbidden.
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <select className="input-field w-48" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All Types</option>
            {IP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Add IP
          </button>
        </div>

        {showCreate && (
          <div className="card border-brits-green border-2">
            <h3 className="font-semibold mb-4">Add IP to Whitelist</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">IP Address</label>
                <input className="input-field" placeholder="192.168.1.100"
                  value={form.ip_address} onChange={(e) => setForm({ ...form, ip_address: e.target.value })} />
              </div>
              <div>
                <label className="label">Portal Type</label>
                <select className="input-field" value={form.ip_type}
                  onChange={(e) => setForm({ ...form, ip_type: e.target.value })}>
                  {IP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Label / Description</label>
                <input className="input-field" placeholder="e.g. Dhaka Station Vending Machine #1"
                  value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
              </div>
              <div className="col-span-2">
                <label className="label">Notes</label>
                <input className="input-field" value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button className="btn-primary" onClick={() => createMutation.mutate()}>Add IP</button>
              <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </div>
        )}

        <div className="card overflow-x-auto">
          {isLoading ? (
            <div className="text-center py-8 text-gray-400">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">IP Address</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Label</th>
                  <th className="pb-3 font-medium">Station</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.results?.map((ip: IPWhitelist) => (
                  <tr key={ip.id}>
                    <td className="py-3 font-mono">{ip.ip_address}</td>
                    <td className="py-3">
                      <span className={typeColors[ip.ip_type] || 'badge-gray'}>{ip.ip_type_display}</span>
                    </td>
                    <td className="py-3">{ip.label}</td>
                    <td className="py-3 text-gray-500">{ip.station_name || '—'}</td>
                    <td className="py-3">
                      {ip.is_active
                        ? <span className="badge-green flex items-center gap-1 w-fit"><Check size={10} /> Active</span>
                        : <span className="badge-red flex items-center gap-1 w-fit"><X size={10} /> Inactive</span>}
                    </td>
                    <td className="py-3">
                      <button onClick={() => deleteMutation.mutate(ip.id)}
                        className="text-red-400 hover:text-red-600">
                        <Trash2 size={16} />
                      </button>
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
