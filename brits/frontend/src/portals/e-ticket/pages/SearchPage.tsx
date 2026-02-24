import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Train, Clock, Users, ArrowRight } from 'lucide-react';
import { railwayApi } from '../../../shared/api/endpoints';
import type { TrainSearchResult, FareOption } from '../../../shared/types';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedFare, setSelectedFare] = useState<{ train: TrainSearchResult; fare: FareOption } | null>(null);

  const searchData = {
    from_station: searchParams.get('from_station') || '',
    to_station: searchParams.get('to_station') || '',
    journey_date: searchParams.get('journey_date') || '',
    passengers: Number(searchParams.get('passengers') || 1),
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ['train-search', searchData],
    queryFn: () => railwayApi.search(searchData).then((r) => r.data),
    enabled: !!(searchData.from_station && searchData.to_station && searchData.journey_date),
  });

  const handleSelect = (train: TrainSearchResult, fare: FareOption) => {
    const params = new URLSearchParams({
      train_id: train.train_id,
      schedule_id: train.schedule_id || '',
      from_station_code: train.from_station.code,
      to_station_code: train.to_station.code,
      coach_class: fare.coach_class,
      fare_per_ticket: String(fare.total_fare),
      journey_date: searchData.journey_date,
      passengers: String(searchData.passengers),
    });
    navigate(`/e-ticket/booking?${params.toString()}`);
  };

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-brits-green border-t-transparent" />
    </div>
  );

  return (
    <div className="min-h-screen bg-brits-light">
      {/* Header */}
      <div className="bg-brits-dark text-white px-4 py-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2 text-sm mb-1">
            <span>{searchData.from_station}</span>
            <ArrowRight size={14} />
            <span>{searchData.to_station}</span>
            <span className="ml-4 text-gray-300">{searchData.journey_date}</span>
            <span className="ml-4 text-gray-300">{searchData.passengers} pax</span>
          </div>
          <h1 className="text-lg font-semibold">Available Trains</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {error && (
          <div className="card text-center text-red-600">
            Search failed. Check station codes and try again.
          </div>
        )}

        {data?.results?.length === 0 && (
          <div className="card text-center text-gray-500">
            No trains available for the selected route and date.
          </div>
        )}

        {data?.results?.map((train) => (
          <div key={train.train_id} className="card">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="font-semibold text-gray-900">
                  {train.train_number} - {train.train_name}
                </div>
                <div className="text-sm text-gray-500">{train.train_type}</div>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${
                train.status === 'Scheduled' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {train.status}
              </span>
            </div>

            <div className="flex items-center gap-4 mb-4">
              <div className="text-center">
                <div className="font-bold text-lg">{train.departure}</div>
                <div className="text-xs text-gray-500">{train.from_station.name}</div>
              </div>
              <div className="flex-1 border-t border-gray-300 relative">
                <Train size={16} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-gray-400 bg-white px-1" />
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{train.arrival}</div>
                <div className="text-xs text-gray-500">{train.to_station.name}</div>
              </div>
            </div>

            {/* Classes */}
            <div className="grid grid-cols-2 gap-2">
              {train.fares.map((fare) => (
                <button
                  key={fare.coach_class}
                  onClick={() => handleSelect(train, fare)}
                  disabled={fare.available_seats === 0}
                  className={`p-3 rounded-lg border-2 text-left transition-colors ${
                    fare.available_seats > 0
                      ? 'border-brits-green hover:bg-green-50 cursor-pointer'
                      : 'border-gray-200 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="text-sm font-medium text-gray-800">{fare.coach_class_display}</div>
                  <div className="text-lg font-bold text-brits-green">৳{fare.total_fare}</div>
                  <div className="text-xs text-gray-500">
                    {fare.available_seats > 0 ? `${fare.available_seats} seats` : 'Sold out'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
