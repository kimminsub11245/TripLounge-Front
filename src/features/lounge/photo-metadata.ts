// Expo returns decimal GPS on Android and flattened GPS fields on iOS.
// Also tolerate DMS/rational values from original EXIF readers.
function rational(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string' || !value.trim()) return NaN;
  const parts = value.trim().split('/');
  return parts.length === 2
    ? Number(parts[0]) / Number(parts[1])
    : Number(value);
}
function coordinate(
  value: unknown,
  reference: unknown,
  limit: number,
): number | undefined {
  const parts = Array.isArray(value)
    ? value
    : typeof value === 'string' && value.includes(',')
      ? value.split(',')
      : null;
  let result =
    parts?.length === 3
      ? rational(parts[0]) + rational(parts[1]) / 60 + rational(parts[2]) / 3600
      : rational(value);
  const ref = String(reference || '').toUpperCase();
  if (ref === 'S' || ref === 'W') result = -Math.abs(result);
  if (!Number.isFinite(result) || Math.abs(result) > limit) return undefined;
  return result;
}
export function readPhotoMetadata(
  exif: Record<string, unknown> | null | undefined,
) {
  const gps = (exif?.['{GPS}'] || exif?.GPS || {}) as Record<string, unknown>;
  const latitude = coordinate(
    exif?.GPSLatitude ?? gps.Latitude,
    exif?.GPSLatitudeRef ?? gps.LatitudeRef,
    90,
  );
  const longitude = coordinate(
    exif?.GPSLongitude ?? gps.Longitude,
    exif?.GPSLongitudeRef ?? gps.LongitudeRef,
    180,
  );
  const rawTime =
    exif?.DateTimeOriginal ?? exif?.DateTimeDigitized ?? exif?.DateTime;
  const match =
    typeof rawTime === 'string'
      ? rawTime.match(/^\d{4}:\d{2}:\d{2} (\d{2}:\d{2})/)
      : null;
  return {
    time: match?.[1] || '',
    gps:
      latitude !== undefined &&
      longitude !== undefined &&
      !(latitude === 0 && longitude === 0)
        ? { latitude, longitude }
        : null,
  };
}
