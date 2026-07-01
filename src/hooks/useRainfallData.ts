import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useMemo } from 'react';
import { knnPredict } from '@/lib/knn';
import { startOfWeek, format, subDays } from 'date-fns';

export interface RainReading {
  id: number;
  gauge_value: number;
  place: string;
  recorded_at: string;
}

interface Filters {
  startDate?: Date;
  endDate?: Date;
  place?: string;
}

export function useRainfallData(filters?: Filters) {
  const { data: readings = [], isLoading, error } = useQuery({
    queryKey: ['rain-readings', filters?.startDate?.toISOString(), filters?.endDate?.toISOString(), filters?.place],
    queryFn: async () => {
      let query = supabase
        .from('rain_reading')
        .select('*')
        .order('recorded_at', { ascending: false })
        .limit(5000);

      if (filters?.startDate) {
        query = query.gte('recorded_at', filters.startDate.toISOString());
      }
      if (filters?.endDate) {
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        query = query.lte('recorded_at', end.toISOString());
      }
      if (filters?.place && filters.place !== 'all') {
        query = query.eq('place', filters.place);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data as unknown as RainReading[]) || [];
    },
    refetchInterval: 30000,
  });

  const dailyData = useMemo(() => {
    const map = new Map<string, number>();
    readings.forEach((r) => {
      const day = format(new Date(r.recorded_at), 'yyyy-MM-dd');
      map.set(day, (map.get(day) || 0) + Number(r.gauge_value));
    });
    return Array.from(map.entries())
      .map(([date, total]) => ({ date, total: Math.round(total * 100) / 100 }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [readings]);

  const weeklyData = useMemo(() => {
    const map = new Map<string, number>();
    readings.forEach((r) => {
      const week = format(startOfWeek(new Date(r.recorded_at), { weekStartsOn: 1 }), 'yyyy-MM-dd');
      map.set(week, (map.get(week) || 0) + Number(r.gauge_value));
    });
    return Array.from(map.entries())
      .map(([weekStart, total]) => ({ weekStart, total: Math.round(total * 100) / 100 }))
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  }, [readings]);

  const predictions = useMemo(() => {
    const mapped = readings.map(r => ({ rainfall: Number(r.gauge_value), recorded_at: r.recorded_at }));
    return knnPredict(mapped, 5, 7);
  }, [readings]);

  const todayTotal = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return dailyData.find((d) => d.date === today)?.total || 0;
  }, [dailyData]);

  const last7DaysAverage = useMemo(() => {
    const cutoff = subDays(new Date(), 7);
    const last7Days = dailyData.filter((d) => new Date(d.date) >= cutoff);
    if (last7Days.length === 0) return 0;
    const total = last7Days.reduce((s, d) => s + Number(d.total), 0);
    return total / 7; // divide by 7 always for true average
  }, [dailyData]);

  const places = useMemo(() => {
    const set = new Set(readings.map((r) => r.place));
    return Array.from(set).sort();
  }, [readings]);

  const latestReading = readings[0] || null;

  return {
    readings,
    dailyData,
    weeklyData,
    predictions,
    todayTotal: Math.round(todayTotal * 100) / 100,
    last7DaysAverage: Math.round(last7DaysAverage * 100) / 100,
    latestReading,
    places,
    isLoading,
    error,
  };
}
