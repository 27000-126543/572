export function formatDate(
  date: Date | string | number | null | undefined,
  format: 'short' | 'medium' | 'long' | 'full' = 'medium'
): string {
  if (date === null || date === undefined) return '-';

  const d = date instanceof Date ? date : new Date(date);

  if (isNaN(d.getTime())) return '-';

  const optionsMap: Record<string, Intl.DateTimeFormatOptions> = {
    short: {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
    },
    medium: {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    },
    long: {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    },
    full: {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    },
  };

  return new Intl.DateTimeFormat('zh-CN', optionsMap[format]).format(d);
}

export function formatRelativeTime(
  date: Date | string | number | null | undefined
): string {
  if (date === null || date === undefined) return '-';

  const d = date instanceof Date ? date : new Date(date);

  if (isNaN(d.getTime())) return '-';

  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const absMs = Math.abs(diffMs);
  const isPast = diffMs < 0;

  const units: Array<{ unit: Intl.RelativeTimeFormatUnit; ms: number }> = [
    { unit: 'year', ms: 365 * 24 * 60 * 60 * 1000 },
    { unit: 'month', ms: 30 * 24 * 60 * 60 * 1000 },
    { unit: 'week', ms: 7 * 24 * 60 * 60 * 1000 },
    { unit: 'day', ms: 24 * 60 * 60 * 1000 },
    { unit: 'hour', ms: 60 * 60 * 1000 },
    { unit: 'minute', ms: 60 * 1000 },
    { unit: 'second', ms: 1000 },
  ];

  for (const { unit, ms } of units) {
    if (absMs >= ms || unit === 'second') {
      const value = Math.round(diffMs / ms);
      const formatter = new Intl.RelativeTimeFormat('zh-CN', { numeric: 'auto' });
      return formatter.format(value, unit);
    }
  }

  if (absMs < 1000) {
    return isPast ? '刚刚' : '马上';
  }

  return formatDate(d);
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

export function formatFileSize(
  bytes: number | null | undefined,
  decimals = 2
): string {
  if (bytes === null || bytes === undefined || isNaN(bytes) || bytes < 0) {
    return '-';
  }

  if (bytes === 0) return '0 B';

  const k = 1024;
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    SIZE_UNITS.length - 1
  );

  const value = bytes / Math.pow(k, i);
  const rounded = parseFloat(value.toFixed(decimals));

  return `${rounded} ${SIZE_UNITS[i]}`;
}

export function formatVersion(
  version: string | null | undefined,
  options?: { prefix?: boolean; highlight?: boolean }
): string {
  if (version === null || version === undefined || version.trim() === '') {
    return 'v0.0.0';
  }

  let v = version.trim();

  if (options?.prefix && !v.startsWith('v')) {
    v = `v${v}`;
  }

  const semverRegex = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-.]+))?(?:\+([0-9A-Za-z-.]+))?$/;
  const match = v.match(semverRegex);

  if (match) {
    const [, major, minor, patch, prerelease, build] = match;
    let result = options?.prefix ? 'v' : '';
    result += `${major}.${minor}.${patch}`;
    if (prerelease) result += `-${prerelease}`;
    if (build) result += `+${build}`;
    return result;
  }

  return v;
}
