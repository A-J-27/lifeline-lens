export const DISTRICT_PRESETS = [
  { id: 'anand', label: 'Anand, Gujarat (22.55, 72.95)' },
  { id: 'kheda', label: 'Kheda, Gujarat (22.75, 72.68)' },
  { id: 'barabanki', label: 'Barabanki, UP (26.92, 81.20)' },
  { id: 'nashik', label: 'Nashik, Maharashtra (20.00, 73.78)' },
  { id: 'sikar', label: 'Sikar, Rajasthan (27.61, 75.14)' },
  { id: 'cuttack', label: 'Cuttack, Odisha (20.46, 85.88)' },
];

/**
 * Round GPS coordinates to ~5 km grid (0.05 degree) inside the browser
 * so exact user coordinates never leave the device.
 */
export function roundLatLngToFiveKm(lat, lng) {
  const rLat = (Math.round(lat / 0.05) * 0.05).toFixed(2);
  const rLng = (Math.round(lng / 0.05) * 0.05).toFixed(2);
  return `Local ~5km Grid (${rLat}, ${rLng})`;
}

export function requestCoarseGridLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is unavailable in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve(roundLatLngToFiveKm(pos.coords.latitude, pos.coords.longitude));
      },
      () => {
        reject(new Error('Could not get approximate location. Using selected district.'));
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
  });
}
