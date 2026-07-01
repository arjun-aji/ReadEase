import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { RainReading } from '@/hooks/useRainfallData';
import { format, subDays, subMonths, startOfDay, endOfDay } from 'date-fns';
import { formatISTExport } from '@/lib/utils';

interface ExportButtonProps {
  readings: RainReading[];
  dailyData: { date: string; total: number }[];
  weeklyData: { weekStart: string; total: number }[];
}

export function ExportButton({ readings, dailyData, weeklyData }: ExportButtonProps) {
  const handleExport = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Last 24 Hours Readings
    const now = new Date();
    const last24h = readings.filter(
      (r) => new Date(r.recorded_at) >= subDays(now, 1)
    );
    const sheet1Data = last24h.map((r) => ({
      'Recorded At': formatISTExport(r.recorded_at),
      'Place': r.place,
      'Gauge Value (mm)': Number(r.gauge_value).toFixed(2),
    }));
    const ws1 = XLSX.utils.json_to_sheet(sheet1Data.length ? sheet1Data : [{ 'Recorded At': 'No data', Place: '', 'Gauge Value (mm)': '' }]);
    ws1['!cols'] = [{ wch: 22 }, { wch: 15 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Last 24 Hours');

    // Sheet 2: Weekly Average
    const last7Days = dailyData.filter(
      (d) => new Date(d.date) >= subDays(now, 7)
    );
    const weekAvg = last7Days.length > 0
      ? last7Days.reduce((s, d) => s + d.total, 0) / last7Days.length
      : 0;
    const sheet2Data = [
      ...last7Days.map((d) => ({
        'Date': d.date,
        'Daily Total (mm)': d.total.toFixed(2),
      })),
      { 'Date': 'WEEKLY AVERAGE', 'Daily Total (mm)': weekAvg.toFixed(2) },
    ];
    const ws2 = XLSX.utils.json_to_sheet(sheet2Data);
    ws2['!cols'] = [{ wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Week Average');

    // Sheet 3: Monthly Average
    const last30Days = dailyData.filter(
      (d) => new Date(d.date) >= subDays(now, 30)
    );
    const monthAvg = last30Days.length > 0
      ? last30Days.reduce((s, d) => s + d.total, 0) / last30Days.length
      : 0;
    const monthTotal = last30Days.reduce((s, d) => s + d.total, 0);
    const sheet3Data = [
      ...last30Days.map((d) => ({
        'Date': d.date,
        'Daily Total (mm)': d.total.toFixed(2),
      })),
      { 'Date': 'MONTH TOTAL', 'Daily Total (mm)': monthTotal.toFixed(2) },
      { 'Date': 'MONTH AVERAGE', 'Daily Total (mm)': monthAvg.toFixed(2) },
    ];
    const ws3 = XLSX.utils.json_to_sheet(sheet3Data);
    ws3['!cols'] = [{ wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Month Average');

    // Sheet 4: All Daily Summaries
    const sheet4Data = dailyData.map((d) => ({
      'Date': d.date,
      'Total Gauge Value (mm)': d.total.toFixed(2),
    }));
    const ws4 = XLSX.utils.json_to_sheet(sheet4Data.length ? sheet4Data : [{ Date: 'No data', 'Total Gauge Value (mm)': '' }]);
    ws4['!cols'] = [{ wch: 18 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, ws4, 'All Daily');

    XLSX.writeFile(wb, `ReadEase_Report_${format(now, 'yyyy-MM-dd')}.xlsx`);
  };

  return (
    <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5 bg-secondary/50 border-border/50" onClick={handleExport}>
      <Download className="h-3.5 w-3.5" />
      Export XL
    </Button>
  );
}
