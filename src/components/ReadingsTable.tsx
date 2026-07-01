import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatISTDateTime } from '@/lib/utils';
import { RainReading } from '@/hooks/useRainfallData';

interface ReadingsTableProps {
  readings: RainReading[];
  title?: string;
}

export function ReadingsTable({ readings, title = 'Recent Readings' }: ReadingsTableProps) {
  return (
    <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-[300px] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50 hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs">Time</TableHead>
                <TableHead className="text-muted-foreground text-xs">Place</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right">Gauge (mm)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {readings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground text-sm py-8">
                    No readings yet. Waiting for data from the rain gauge...
                  </TableCell>
                </TableRow>
              ) : (
                readings.slice(0, 50).map((r) => (
                  <TableRow key={r.id} className="border-border/30">
                    <TableCell className="text-sm text-foreground/80">
                      {formatISTDateTime(r.recorded_at)}
                    </TableCell>
                    <TableCell className="text-sm text-foreground/70">
                      {r.place}
                    </TableCell>
                    <TableCell className="text-sm font-mono text-right text-primary font-medium">
                      {Number(r.gauge_value).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
