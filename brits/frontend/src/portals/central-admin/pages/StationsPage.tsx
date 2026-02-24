import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Search } from 'lucide-react';
import { Layout } from '../../../shared/components/Layout';
import { railwayApi } from '../../../shared/api/endpoints';

export default function StationsPage() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['stations', search],
    queryFn: () => railwayApi.stations.list({ search }).then((r) => r.data),
  });

  return (
    <Layout portal="central_admin" title="Station Management">
      <div className="space-y-4">
        <div className="relative w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pl-9" placeholder="Search stations..."
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="card overflow-x-auto">
          {isLoading ? <div className="text-center py-8 text-gray-400">Loading...</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">Code</th>
                  <th className="pb-3 font-medium">Station Name</th>
                  <th className="pb-3 font-medium">Division</th>
                  <th className="pb-3 font-medium">District</th>
                  <th className="pb-3 font-medium">Counter</th>
                  <th className="pb-3 font-medium">Vending</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.results?.map((s: any) => (
                  <tr key={s.id}>
                    <td className="py-3 font-mono font-bold text-brits-green">{s.code}</td>
                    <td className="py-3">
                      <div>{s.name}</div>
                      {s.name_bn && <div className="text-xs text-gray-500 font-bangla">{s.name_bn}</div>}
                    </td>
                    <td className="py-3 text-gray-500">{s.division || '—'}</td>
                    <td className="py-3 text-gray-500">{s.district}</td>
                    <td className="py-3 text-center">
                      {s.has_counter ? '✓' : '—'}
                    </td>
                    <td className="py-3 text-center">
                      {s.has_vending ? '✓' : '—'}
                    </td>
                    <td className="py-3">
                      <span className={s.is_active ? 'badge-green' : 'badge-red'}>
                        {s.is_active ? 'Active' : 'Inactive'}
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
