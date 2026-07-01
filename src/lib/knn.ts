// Simple KNN implementation for rainfall prediction

interface DataPoint {
  features: number[];
  value: number;
}

function euclideanDistance(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - (b[i] || 0), 2), 0));
}

function normalize(data: number[], min: number, max: number): number {
  if (max === min) return 0;
  return (data[0] - min) / (max - min);
}

export function knnPredict(
  historicalData: { rainfall: number; recorded_at: string }[],
  k: number = 5,
  daysToPredict: number = 7
): { date: string; predicted: number }[] {
  if (historicalData.length < k + 1) {
    return Array.from({ length: daysToPredict }, (_, i) => ({
      date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
      predicted: 0,
    }));
  }

  // Aggregate daily totals
  const dailyMap = new Map<string, number>();
  historicalData.forEach((r) => {
    const day = new Date(r.recorded_at).toISOString().split('T')[0];
    dailyMap.set(day, (dailyMap.get(day) || 0) + Number(r.rainfall));
  });

  const sortedDays = Array.from(dailyMap.entries()).sort(
    (a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime()
  );

  // Create feature vectors: use last 3 days' rainfall to predict next day
  const windowSize = 3;
  const dataPoints: DataPoint[] = [];

  for (let i = windowSize; i < sortedDays.length; i++) {
    const features = sortedDays.slice(i - windowSize, i).map(([, v]) => v);
    dataPoints.push({ features, value: sortedDays[i][1] });
  }

  if (dataPoints.length < k) {
    const avg = sortedDays.reduce((s, [, v]) => s + v, 0) / sortedDays.length;
    return Array.from({ length: daysToPredict }, (_, i) => ({
      date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
      predicted: Math.round(avg * 100) / 100,
    }));
  }

  const predictions: { date: string; predicted: number }[] = [];
  let currentWindow = sortedDays.slice(-windowSize).map(([, v]) => v);

  for (let day = 0; day < daysToPredict; day++) {
    // Find k nearest neighbors
    const distances = dataPoints.map((dp, idx) => ({
      idx,
      distance: euclideanDistance(currentWindow, dp.features),
      value: dp.value,
    }));

    distances.sort((a, b) => a.distance - b.distance);
    const neighbors = distances.slice(0, k);

    // Weighted average (inverse distance)
    const totalWeight = neighbors.reduce(
      (s, n) => s + (n.distance === 0 ? 1000 : 1 / n.distance),
      0
    );
    const predicted =
      neighbors.reduce(
        (s, n) => s + n.value * (n.distance === 0 ? 1000 : 1 / n.distance),
        0
      ) / totalWeight;

    const predDate = new Date(Date.now() + (day + 1) * 86400000)
      .toISOString()
      .split('T')[0];

    predictions.push({
      date: predDate,
      predicted: Math.round(Math.max(0, predicted) * 100) / 100,
    });

    // Slide window
    currentWindow = [...currentWindow.slice(1), predicted];
  }

  return predictions;
}
