export const KAABA_COORDS = {
  latitude: 21.422487,
  longitude: 39.826206,
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Returns great-circle initial bearing (0..360 deg from True North) toward the Kaaba.
 */
export function calculateQiblaBearing(
  latitude: number,
  longitude: number,
): number {
  const lat1 = toRad(latitude);
  const lat2 = toRad(KAABA_COORDS.latitude);
  const dLon = toRad(KAABA_COORDS.longitude - longitude);

  const y = Math.sin(dLon);
  const x =
    Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLon);
  const bearing = toDeg(Math.atan2(y, x));
  return (bearing + 360) % 360;
}

/**
 * Returns distance in kilometers to Makkah using the Haversine formula.
 */
export function calculateDistanceToKaabaKm(
  latitude: number,
  longitude: number,
): number {
  const R = 6371;
  const dLat = toRad(KAABA_COORDS.latitude - latitude);
  const dLon = toRad(KAABA_COORDS.longitude - longitude);
  const lat1 = toRad(latitude);
  const lat2 = toRad(KAABA_COORDS.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

const COMPASS_POINTS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];

export function bearingToCardinal(bearing: number): string {
  const idx = Math.round(((bearing % 360) + 360) % 360 / 22.5) % 16;
  return COMPASS_POINTS[idx];
}

/**
 * Shortest signed angle delta (-180..+180) to rotate from phoneHeading to qiblaBearing.
 */
export function shortestAngleDelta(
  qiblaBearing: number,
  phoneHeading: number,
): number {
  return ((qiblaBearing - phoneHeading + 540) % 360) - 180;
}
