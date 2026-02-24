import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Shield, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Layout } from '../../../shared/components/Layout';
import { rolesApi } from '../../../shared/api/endpoints';
import type { Role } from '../../../shared/types';

const ALL_MODULES = [
  'dashboard', 'user_management', 'role_management', 'ip_management',
  'train_management', 'station_management', 'route_management', 'schedule_management',
  'fare_management', 'ticket_management', 'booking_management', 'cancellation_management',
  'payment_management', 'agent_management', 'vending_management', 'tte_management',
  'report_revenue', 'report_occupancy', 'report_audit', 'system_settings',
  'tte_verify', 'tte_assign', 'counter_booking', 'counter_cancellation', 'counter_reprint',
  'agent_booking', 'agent_history', 'agent_commission', 'vending_booking',
  'station_reports', 'station_operations',
];

const PORTALS = [
  'central_admin', 'admin', 'station_admin', 'station_counter',
  'tte', 'agent', 'vending', 'e_ticket'
];

export default function RolesPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Role | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newRole, setNewRole] = useState({ name: '', code: '', portal: 'station_counter', description: '' });
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => rolesApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => rolesApi.create({
      ...newRole,
      menu_permissions: Object.entries(permissions).map(([module, perms]) => ({
        module,
        can_view: perms.view || false,
        can_create: perms.create || false,
        can_edit: perms.edit || false,
        can_delete: perms.delete || false,
        can_export: perms.export || false,
      })),
    }),
    onSuccess: () => {
      toast.success('Role created.');
      qc.invalidateQueries({ queryKey: ['roles'] });
      setShowCreate(false);
    },
    onError: (err: any) => toast.error(JSON.stringify(err.response?.data)),
  });

  const togglePerm = (module: string, action: string) => {
    setPermissions((prev) => ({
      ...prev,
      [module]: { ...prev[module], [action]: !prev[module]?.[action] },
    }));
  };

  return (
    <Layout portal="central_admin" title="Roles & Menu Permissions">
      <div className="grid grid-cols-3 gap-4 h-full">
        {/* Role List */}
        <div className="space-y-3">
          <button className="btn-primary w-full flex items-center gap-2" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Role
          </button>
          {data?.results?.map((role: Role) => (
            <button
              key={role.id}
              onClick={() => setSelected(role)}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                selected?.id === role.id ? 'border-brits-green bg-green-50' : 'bg-white border-gray-100 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Shield size={14} className="text-brits-green" />
                <span className="font-medium text-sm">{role.name}</span>
              </div>
              <div className="text-xs text-gray-500">{role.portal_display}</div>
              <div className="text-xs text-gray-400 mt-1">{role.user_count} users</div>
            </button>
          ))}
        </div>

        {/* Create / View Permissions */}
        <div className="col-span-2">
          {showCreate ? (
            <div className="card">
              <h3 className="font-semibold mb-4">Create Role</h3>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="label">Role Name</label>
                  <input className="input-field" value={newRole.name}
                    onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Code (slug)</label>
                  <input className="input-field" value={newRole.code}
                    onChange={(e) => setNewRole({ ...newRole, code: e.target.value.toLowerCase().replace(/\s/g, '_') })} />
                </div>
                <div>
                  <label className="label">Portal</label>
                  <select className="input-field" value={newRole.portal}
                    onChange={(e) => setNewRole({ ...newRole, portal: e.target.value })}>
                    {PORTALS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              {/* Permission Matrix */}
              <h4 className="font-medium text-sm mb-2">Menu Permissions</h4>
              <div className="overflow-auto max-h-64">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-gray-500">
                      <th className="text-left pb-1">Module</th>
                      {['view', 'create', 'edit', 'delete', 'export'].map((a) => (
                        <th key={a} className="capitalize text-center pb-1">{a}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ALL_MODULES.map((module) => (
                      <tr key={module} className="border-t">
                        <td className="py-1 text-gray-700">{module.replace(/_/g, ' ')}</td>
                        {['view', 'create', 'edit', 'delete', 'export'].map((action) => (
                          <td key={action} className="text-center">
                            <button
                              onClick={() => togglePerm(module, action)}
                              className={`w-5 h-5 rounded transition-colors ${
                                permissions[module]?.[action]
                                  ? 'bg-brits-green text-white'
                                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                              }`}
                            >
                              {permissions[module]?.[action] ? <Check size={12} /> : null}
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-3 mt-4">
                <button className="btn-primary" onClick={() => createMutation.mutate()}>Create Role</button>
                <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              </div>
            </div>
          ) : selected ? (
            <div className="card">
              <div className="flex items-center gap-3 mb-4">
                <Shield size={24} className="text-brits-green" />
                <div>
                  <h3 className="font-semibold">{selected.name}</h3>
                  <div className="text-sm text-gray-500">{selected.portal_display} | {selected.user_count} users</div>
                </div>
              </div>
              <h4 className="font-medium text-sm mb-2">Menu Permissions</h4>
              <div className="overflow-auto max-h-80">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-gray-500">
                      <th className="text-left pb-1">Module</th>
                      {['View', 'Create', 'Edit', 'Delete', 'Export'].map((a) => (
                        <th key={a} className="text-center pb-1">{a}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selected.menu_permissions.map((mp) => (
                      <tr key={mp.module} className="border-t">
                        <td className="py-1 text-gray-700">{mp.module_display}</td>
                        {[mp.can_view, mp.can_create, mp.can_edit, mp.can_delete, mp.can_export].map((v, i) => (
                          <td key={i} className="text-center">
                            {v ? <Check size={12} className="text-brits-green mx-auto" /> : <X size={12} className="text-gray-300 mx-auto" />}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="card flex items-center justify-center h-64 text-gray-400">
              Select a role to view its permissions
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
