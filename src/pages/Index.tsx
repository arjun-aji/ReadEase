import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatCard } from '@/components/StatCard';
import { RainfallChart } from '@/components/RainfallChart';
import { RainfallPieChart } from '@/components/RainfallPieChart';
import { ReadingsTable } from '@/components/ReadingsTable';
import { DashboardFilters } from '@/components/DashboardFilters';
import { ExportButton } from '@/components/ExportButton';
import { useRainfallData } from '@/hooks/useRainfallData';
import { Skeleton } from '@/components/ui/skeleton';
import { CloudRain, Droplets, TrendingUp, Calendar, Activity, BrainCircuit, PieChart as PieChartIcon } from 'lucide-react';
import { format } from 'date-fns';
import { formatISTTime } from '@/lib/utils';

const Index = () => {
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [selectedPlace, setSelectedPlace] = useState('all');

  const {
    readings,
    dailyData,
    weeklyData,
    predictions,
    todayTotal,
    last7DaysAverage,
    latestReading,
    places,
    isLoading,
  } = useRainfallData({ startDate, endDate, place: selectedPlace });

  const intervalChartData = readings
    .slice(0, 100)
    .reverse()
    .map((r) => ({
      label: formatISTTime(r.recorded_at).slice(0, 5),
      value: Number(r.gauge_value),
    }));

  const dailyChartData = dailyData.map((d) => ({
    label: format(new Date(d.date), 'MMM dd'),
    value: d.total,
  }));

  const weeklyChartData = weeklyData.slice(-8).map((w) => ({
    label: format(new Date(w.weekStart), 'MMM dd'),
    value: w.total,
  }));

  const predictionChartData = predictions.map((p) => ({
    label: format(new Date(p.date), 'MMM dd'),
    value: p.predicted,
  }));

  const pieChartData = dailyData.slice(-7).map((d) => ({
    name: format(new Date(d.date), 'EEE, MMM dd'),
    value: d.total,
  }));

  const handleClearFilters = () => {
    setStartDate(undefined);
    setEndDate(undefined);
    setSelectedPlace('all');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border/50 bg-card/30 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/15 p-2">
              <CloudRain className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">ReadEase</h1>
              <p className="text-xs text-muted-foreground">Automatic Rain Gauge System</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ExportButton readings={readings} dailyData={dailyData} weeklyData={weeklyData} />
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              <span className="text-xs text-muted-foreground">Live</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <DashboardFilters
          locations={places}
          selectedLocation={selectedPlace}
          onLocationChange={setSelectedPlace}
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onClear={handleClearFilters}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Latest Reading"
            value={latestReading ? Number(latestReading.gauge_value).toFixed(2) : '—'}
            icon={Droplets}
            trend={latestReading ? formatISTTime(latestReading.recorded_at) : undefined}
          />
          <StatCard title="Today's Rainfall" value={todayTotal.toFixed(2)} icon={Calendar} />
          <StatCard title="Last 7 Days" value={last7DaysAverage.toFixed(2)} icon={TrendingUp} />
          <StatCard title="Total Readings" value={readings.length} unit="records" icon={Activity} />
        </div>

        <Tabs defaultValue="interval" className="space-y-4">
          <TabsList className="bg-secondary/50 border border-border/50">
            <TabsTrigger value="interval" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs">Interval</TabsTrigger>
            <TabsTrigger value="daily" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs">Daily</TabsTrigger>
            <TabsTrigger value="weekly" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs">Weekly</TabsTrigger>
            <TabsTrigger value="prediction" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs">
              <BrainCircuit className="h-3.5 w-3.5 mr-1" />KNN Predict
            </TabsTrigger>
            <TabsTrigger value="distribution" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs">
              <PieChartIcon className="h-3.5 w-3.5 mr-1" />Distribution
            </TabsTrigger>
          </TabsList>

          <TabsContent value="interval">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <RainfallChart title="Interval Readings" description="Raw readings from the rain gauge sensor" data={intervalChartData} type="area" />
              </div>
              <ReadingsTable readings={readings} title="Live Feed" />
            </div>
          </TabsContent>

          <TabsContent value="daily">
            <RainfallChart title="Daily Rainfall" description="Sum of all gauge readings per day" data={dailyChartData} type="bar" />
          </TabsContent>

          <TabsContent value="weekly">
            <RainfallChart title="Weekly Rainfall" description="Total gauge value per week (last 8 weeks)" data={weeklyChartData} type="bar" color="hsl(var(--chart-2))" />
          </TabsContent>

          <TabsContent value="prediction">
            <RainfallChart title="7-Day Rainfall Prediction (KNN)" description="Predicted using K-Nearest Neighbors algorithm on historical patterns" data={predictionChartData} type="line" color="hsl(var(--chart-3))" />
          </TabsContent>

          <TabsContent value="distribution">
            <RainfallPieChart title="Weekly Rainfall Distribution" description="Rainfall share by day over the last 7 days" data={pieChartData} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Index;
