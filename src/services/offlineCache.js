const OFFLINE_CACHE_KEY = 'bachaav_buddy_puri_offline_directory_v1';

export function saveOfflineDirectory({ shelters, emergencyContacts, disasterStatus }) {
  const payload = {
    cachedAt: new Date().toLocaleString('en-IN', { hour12: true }),
    region: 'Puri, Odisha (Demo)',
    shelters,
    emergencyContacts,
    disasterStatus,
  };
  try {
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(payload));
    return { success: true, payload };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export function loadOfflineDirectory() {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
