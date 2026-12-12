import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * Live Realtime & Backend Integration Service
 * Connects to Supabase Realtime for citizens_sos, rescuers, shelters, hazard_reports,
 * missing_persons, and disaster_alerts when VITE_SUPABASE_URL and key are configured.
 * Falls back cleanly to Demonstration Mode otherwise.
 */
export const realtimeConfig = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  expressApiUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  channels: {
    sosLocations: 'realtime:public:citizens_sos',
    rescuerLocations: 'realtime:public:rescuers',
    shelters: 'realtime:public:bb_shelters',
    hazards: 'realtime:public:bb_hazard_reports',
    missingReports: 'realtime:public:missing_persons',
    alerts: 'realtime:public:disaster_alerts',
  },
};

export function subscribeToLiveTracking({
  onStatusChange,
  onSosChange,
  onRescuerChange,
  onShelterChange,
  onHazardChange,
  onMissingChange,
  onAlertChange,
}) {
  if (!isSupabaseConfigured || !supabase) {
    onStatusChange?.({ connected: false, mode: 'demo' });
    return () => {};
  }

  const channel = supabase
    .channel('bachaav-buddy-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'citizens_sos' }, (payload) => {
      onSosChange?.(payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rescuers' }, (payload) => {
      onRescuerChange?.(payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bb_shelters' }, (payload) => {
      onShelterChange?.(payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bb_hazard_reports' }, (payload) => {
      onHazardChange?.(payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'missing_persons' }, (payload) => {
      onMissingChange?.(payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'disaster_alerts' }, (payload) => {
      onAlertChange?.(payload);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        onStatusChange?.({ connected: true, mode: 'supabase_realtime' });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onStatusChange?.({ connected: false, mode: 'error' });
      }
    });

  return () => {
    supabase.removeChannel(channel);
  };
}
