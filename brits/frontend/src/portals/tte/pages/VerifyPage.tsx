import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckSquare, X, Check, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Layout } from '../../../shared/components/Layout';
import { ticketsApi } from '../../../shared/api/endpoints';

export default function TTEVerifyPage() {
  const [pnr, setPnr] = useState('');
  const [result, setResult] = useState<any>(null);
  const [verifyResult, setVerifyResult] = useState('valid');
  const [penalty, setPenalty] = useState('0');

  const verifyMutation = useMutation({
    mutationFn: () => ticketsApi.tteVerify({ pnr: pnr.toUpperCase(), result: verifyResult, penalty_amount: Number(penalty) }),
    onSuccess: (res) => {
      setResult(res.data);
      toast.success(`Ticket verified: ${res.data.result}`);
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Verification failed'),
  });

  const resultConfig = {
    valid: { icon: Check, color: 'text-green-500', label: 'Valid Ticket' },
    invalid: { icon: X, color: 'text-red-500', label: 'Invalid Ticket' },
    no_seat: { icon: AlertTriangle, color: 'text-yellow-500', label: 'No Seat (Penalty)' },
    wrong_class: { icon: AlertTriangle, color: 'text-orange-500', label: 'Wrong Class' },
  };

  return (
    <Layout portal="tte" title="Ticket Verification">
      <div className="max-w-lg mx-auto space-y-4">
        <div className="card">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <CheckSquare size={20} /> Verify Ticket
          </h2>

          <div className="space-y-3">
            <div>
              <label className="label">PNR Number</label>
              <input
                className="input-field text-lg tracking-widest uppercase"
                placeholder="Enter PNR"
                value={pnr}
                onChange={(e) => setPnr(e.target.value.toUpperCase())}
                maxLength={10}
              />
            </div>

            <div>
              <label className="label">Verification Result</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(resultConfig).map(([v, { label, color }]) => (
                  <label key={v} className={`flex items-center gap-2 p-2 border rounded-lg cursor-pointer ${
                    verifyResult === v ? 'border-brits-green bg-green-50' : 'border-gray-200'
                  }`}>
                    <input type="radio" value={v} checked={verifyResult === v}
                      onChange={() => setVerifyResult(v)} className="sr-only" />
                    <span className={`text-sm font-medium ${color}`}>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {verifyResult === 'no_seat' && (
              <div>
                <label className="label">Penalty Amount (৳)</label>
                <input className="input-field" type="number" value={penalty}
                  onChange={(e) => setPenalty(e.target.value)} />
              </div>
            )}

            <button
              className="btn-primary w-full py-3"
              disabled={!pnr || verifyMutation.isPending}
              onClick={() => verifyMutation.mutate()}
            >
              {verifyMutation.isPending ? 'Verifying...' : 'Verify Ticket'}
            </button>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className={`card border-2 ${
            result.result === 'valid' ? 'border-green-400 bg-green-50' :
            result.result === 'invalid' ? 'border-red-400 bg-red-50' : 'border-yellow-400 bg-yellow-50'
          }`}>
            <div className="flex items-center gap-3">
              {result.result === 'valid'
                ? <Check size={32} className="text-green-500" />
                : <X size={32} className="text-red-500" />}
              <div>
                <div className="font-bold text-lg">
                  {result.result === 'valid' ? 'VALID TICKET' : result.result.toUpperCase().replace('_', ' ')}
                </div>
                <div className="text-sm">Passenger: <strong>{result.passenger}</strong></div>
                <div className="text-sm text-gray-600">Ticket: {result.ticket_number}</div>
                {result.penalty_amount > 0 && (
                  <div className="text-sm font-bold text-red-600">Penalty: ৳{result.penalty_amount}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
