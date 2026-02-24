import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Train, Search } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { railwayApi } from '../../../shared/api/endpoints';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function TrainsPage() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['trains', search],
    queryFn: () => railwayApi.trains.list({ search }).then((r) => r.data),
  });

  return (
    <Layout portal="central_admin" title="Train Management">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input-field pl-9 w-64" placeholder="Search trains..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="card overflow-x-auto">
          {isLoading ? <div className="text-center py-8 text-gray-400">Loading...</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">Train</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Origin → Destination</th>
                  <th className="pb-3 font-medium">Days</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.results?.map((train: any) => (
                  <tr key={train.id}>
                    <td className="py-3">
                      <div className="font-medium flex items-center gap-2">
                        <Train size={14} className="text-brits-green" />
                        {train.number} - {train.name}
                      </div>
                    </td>
                    <td className="py-3 text-gray-500">{train.train_type_display}</td>
                    <td className="py-3">{train.origin_name} → {train.destination_name}</td>
                    <td className="py-3">
                      <div className="flex gap-1">
                        {DAYS.map((d, i) => (
                          <span key={d} className={`text-xs px-1 rounded ${
                            train.days_of_operation?.includes(i)
                              ? 'bg-green-100 text-green-700' : 'text-gray-300'
                          }`}>{d[0]}</span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3">
                      <span className={train.is_active ? 'badge-green' : 'badge-red'}>
                        {train.is_active ? 'Active' : 'Inactive'}
                      </span>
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
