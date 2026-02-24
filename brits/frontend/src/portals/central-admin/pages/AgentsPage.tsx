import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { Layout } from '../../../shared/components/Layout';
import { agentsApi } from '../../../shared/api/endpoints';

export default function AgentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showDeposit, setShowDeposit] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['agents', search],
    queryFn: () => agentsApi.list({ search }).then((r) => r.data),
  });

  const depositMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      agentsApi.creditDeposit(id, amount),
    onSuccess: () => {
      toast.success('Credit deposited.');
      qc.invalidateQueries({ queryKey: ['agents'] });
      setShowDeposit(null);
      setDepositAmount('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed'),
  });

  return (
    <Layout portal="central_admin" title="Agent Management">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input-field pl-9 w-64" placeholder="Search agents..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="card overflow-x-auto">
          {isLoading ? <div className="text-center py-8 text-gray-400">Loading...</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">Agent Code</th>
                  <th className="pb-3 font-medium">Business</th>
                  <th className="pb-3 font-medium">Contact</th>
                  <th className="pb-3 font-medium">Commission</th>
                  <th className="pb-3 font-medium">Balance</th>
                  <th className="pb-3 font-medium">Station</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.results?.map((agent: any) => (
                  <tr key={agent.id}>
                    <td className="py-3 font-mono font-bold">{agent.agent_code}</td>
                    <td className="py-3">
                      <div>{agent.business_name}</div>
                      <div className="text-xs text-gray-400">{agent.trade_license}</div>
                    </td>
                    <td className="py-3">
                      <div>{agent.contact_person}</div>
                      <div className="text-xs text-gray-400">{agent.phone}</div>
                    </td>
                    <td className="py-3">{agent.commission_percent}%</td>
                    <td className={`py-3 font-bold ${agent.current_balance < 0 ? 'text-red-600' : 'text-brits-green'}`}>
                      ৳{agent.current_balance}
                    </td>
                    <td className="py-3 text-gray-500">{agent.station_name || '—'}</td>
                    <td className="py-3">
                      <span className={agent.is_active ? 'badge-green' : 'badge-red'}>
                        {agent.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => setShowDeposit(agent.id)}
                        className="text-brits-green hover:text-green-700 flex items-center gap-1 text-xs"
                      >
                        <DollarSign size={14} /> Deposit
                      </button>
                      {showDeposit === agent.id && (
                        <div className="flex gap-1 mt-1">
                          <input type="number" className="input-field w-20 text-xs py-1"
                            placeholder="Amount" value={depositAmount}
                            onChange={(e) => setDepositAmount(e.target.value)} />
                          <button
                            className="btn-primary text-xs py-1 px-2"
                            onClick={() => depositMutation.mutate({ id: agent.id, amount: Number(depositAmount) })}
                          >Go</button>
                        </div>
                      )}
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
