export function formatLength(feet: number, unit: 'ft' | 'm'): string {
  if (unit === 'm') {
    return `${(feet * 0.3048).toFixed(1)} m`;
  }
  return `${feet}'-0"`;
}

export function formatAreaWithUnits(areaSqFt: number, unit: 'ft' | 'm'): string {
  if (unit === 'm') {
    const sqM = (areaSqFt * 0.092903).toFixed(1);
    return `${sqM} sq.m.`;
  }
  return `${areaSqFt.toLocaleString('en-IN')} sq.ft.`;
}

export function sqFtToCents(areaSqFt: number): string {
  return `${(areaSqFt / 435.6).toFixed(2)} cents`;
}

export function sqFtToSqYards(areaSqFt: number): string {
  return `${Math.round(areaSqFt / 9).toLocaleString('en-IN')} sq.yds`;
}

export function formatCountdownMmSs(remainingMs: number): string {
  const safe = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCampaignCountdown(endAtIso: string, nowMs: number): {
  expired: boolean;
  label: string;
} {
  const diff = new Date(endAtIso).getTime() - nowMs;
  if (diff <= 0) {
    return { expired: true, label: 'Expired' };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) {
    return {
      expired: false,
      label: `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`,
    };
  }
  return {
    expired: false,
    label: `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`,
  };
}
