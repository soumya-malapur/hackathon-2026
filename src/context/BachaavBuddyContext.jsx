import { createContext, useContext, useEffect, useState } from 'react';
import {
  EMERGENCY_CONTACTS,
  FLOOD_APPROACHING_WARNINGS,
  INITIAL_ALERTS,
  INITIAL_DISASTER_STATUS,
  INITIAL_FAMILY_MEMBERS,
  INITIAL_FLOOD_ZONES,
  INITIAL_HAZARDS,
  INITIAL_MISSING_CITIZENS,
  INITIAL_SAFE_ZONES,
  INITIAL_SHELTERS,
  INITIAL_SOS_REQUESTS,
  INITIAL_VOLUNTEERS,
} from '../data/puriDemoData';
import { PURI_NODES } from '../data/puriRoadNetwork';
import { TRANSLATIONS } from '../i18n/translations';
import {
  fetchInitialBackendData,
  mapAlertRow,
  mapHazardRow,
  mapMissingRow,
  mapRescuerRow,
  mapShelterRow,
  mapSosRow,
  syncMutation,
} from '../services/apiClient';
import { loadOfflineDirectory, saveOfflineDirectory } from '../services/offlineCache';
import { subscribeToLiveTracking } from '../services/realtimeService';
import { calculateSafeRoute, haversineDistanceMeters } from '../utils/safeRouteEngine';
import { playWarningTone, startSiren, stopSiren } from '../utils/sirenAudio';

const BachaavBuddyContext = createContext(null);
const LANG_STORAGE_KEY = 'bachaav_buddy_lang';

export function BachaavBuddyProvider({ children }) {
  const [activeSection, setActiveSection] = useState('home');

  // Multilingual support persisted in localStorage
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved && TRANSLATIONS[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (langCode) => {
    if (!TRANSLATIONS[langCode]) return;
    setLanguageState(langCode);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, langCode);
    } catch {
      // ignore storage errors
    }
  };

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  // Helper to translate status strings consistently across all 4 languages
  const translateStatus = (raw) => {
    const key = String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[\s/-]+/g, '_');
    return t.statuses?.[key] || raw;
  };

  // Helper to translate location source labels consistently
  const translateLocationSource = (raw) => {
    const key = String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_');
    return t.tracking?.sources?.[key] || raw;
  };

  // Adjustable text size for elderly & accessibility ('standard' | 'large' | 'xlarge')
  const [textSize, setTextSize] = useState(() => {
    try {
      return localStorage.getItem('bachaav_buddy_text_size') || 'standard';
    } catch {
      return 'standard';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
    try {
      localStorage.setItem('bachaav_buddy_text_size', textSize);
    } catch {
      // ignore
    }
  }, [textSize]);

  // Emergency Help modal state (accessible in 1-2 taps from anywhere)
  const [emergencyHelpOpen, setEmergencyHelpOpen] = useState(false);

  // Keep browser tab title and html lang synced with active language
  useEffect(() => {
    document.title = `${t.appTitle} – ${t.tagline}`;
    document.documentElement.lang = language;
  }, [t.appTitle, t.tagline, language]);

  // Core state
  const [disasterStatus] = useState(INITIAL_DISASTER_STATUS);
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [shelters, setShelters] = useState(INITIAL_SHELTERS);
  const [safeZones] = useState(INITIAL_SAFE_ZONES);
  const [floodZones] = useState(INITIAL_FLOOD_ZONES);
  const [hazards, setHazards] = useState(INITIAL_HAZARDS);
  const [sosRequests, setSosRequests] = useState(INITIAL_SOS_REQUESTS);
  const [volunteers, setVolunteers] = useState(INITIAL_VOLUNTEERS);
  const [familyMembers, setFamilyMembers] = useState(INITIAL_FAMILY_MEMBERS);
  const [missingCitizens, setMissingCitizens] = useState(INITIAL_MISSING_CITIZENS);

  // Siren & Flood Approaching Warning state
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeEmergencyAlert, setActiveEmergencyAlert] = useState(null);
  const [floodWarnings, setFloodWarnings] = useState(FLOOD_APPROACHING_WARNINGS);

  // Citizen GPS / manual location & opt-in live sharing
  const [citizenLocation, setCitizenLocation] = useState({
    lat: PURI_NODES[0].lat,
    lng: PURI_NODES[0].lng,
    name: PURI_NODES[0].name,
    source: 'Demo Location',
    lastUpdated: 'Not shared yet',
    gpsError: null,
  });
  const [isCitizenSharing, setIsCitizenSharing] = useState(false);
  const [activeCitizenSosId, setActiveCitizenSosId] = useState(null);
  const [citizenWatchRef, setCitizenWatchRef] = useState(null);

  // Rescuer live sharing
  const [sharingRescuerIds, setSharingRescuerIds] = useState({});

  // Offline cache state
  const [offlineCache, setOfflineCache] = useState(() => loadOfflineDirectory());
  const [isOfflineMode, setIsOfflineMode] = useState(!navigator.onLine);

  // Active safe route state
  const [routeOrigin, setRouteOrigin] = useState({
    name: 'Swargadwar Sea Beach',
    lat: 19.7965,
    lng: 85.8235,
    travelMode: 'pedestrian',
  });
  const [activeRoute, setActiveRoute] = useState(null);

  useEffect(() => {
    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      stopSiren();
    };
  }, []);

  useEffect(() => {
    if (!offlineCache) {
      const res = saveOfflineDirectory({
        shelters,
        emergencyContacts: EMERGENCY_CONTACTS,
        disasterStatus,
      });
      if (res.success) setOfflineCache(res.payload);
    }
  }, []);

  // Load live backend data & subscribe to Supabase Realtime when configured
  const [realtimeStatus, setRealtimeStatus] = useState({ connected: false, mode: 'demo' });

  useEffect(() => {
    let active = true;
    fetchInitialBackendData()
      .then((data) => {
        if (!active || !data) return;
        if (data.sosRequests) setSosRequests(data.sosRequests);
        if (data.volunteers) setVolunteers(data.volunteers);
        if (data.shelters) setShelters(data.shelters);
        if (data.hazards) setHazards(data.hazards);
        if (data.missingCitizens) setMissingCitizens(data.missingCitizens);
        if (data.alerts) setAlerts(data.alerts);
      })
      .catch((err) => {
        console.warn('[BachaavBuddy] Initial backend fetch skipped/failed, using demo data:', err.message);
      });

    const upsertById = (setter, mapper) => (payload) => {
      if (!payload?.new) return;
      const item = mapper(payload.new);
      setter((prev) => {
        const idx = prev.findIndex((x) => x.id === item.id);
        if (idx === -1) return [item, ...prev];
        const next = [...prev];
        next[idx] = item;
        return next;
      });
    };

    const unsubscribe = subscribeToLiveTracking({
      onStatusChange: setRealtimeStatus,
      onSosChange: upsertById(setSosRequests, mapSosRow),
      onRescuerChange: upsertById(setVolunteers, mapRescuerRow),
      onShelterChange: upsertById(setShelters, mapShelterRow),
      onHazardChange: upsertById(setHazards, mapHazardRow),
      onMissingChange: upsertById(setMissingCitizens, mapMissingRow),
      onAlertChange: upsertById(setAlerts, mapAlertRow),
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (!next) stopSiren();
      return next;
    });
  };

  const acknowledgeEmergencyAlert = () => {
    stopSiren();
    setActiveEmergencyAlert(null);
  };

  const triggerFloodApproachingWarning = (warningId) => {
    setFloodWarnings((prev) =>
      prev.map((w) => (w.id === warningId ? { ...w, active: true } : w))
    );
    if (soundEnabled) {
      playWarningTone();
    }
  };

  const dismissFloodWarning = (warningId) => {
    setFloodWarnings((prev) =>
      prev.map((w) => (w.id === warningId ? { ...w, active: false } : w))
    );
  };

  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      setCitizenLocation((prev) => ({
        ...prev,
        source: 'Manual Location',
        gpsError: t.tracking.gpsErrorUnsupported,
      }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' IST';
        setCitizenLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          name: `GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
          source: 'Live GPS Data',
          lastUpdated: now,
          gpsError: null,
        });
      },
      () => {
        setCitizenLocation((prev) => ({
          ...prev,
          source: 'Manual Location',
          gpsError: 'denied',
        }));
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const setManualCitizenLocation = (node) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setCitizenLocation({
      lat: node.lat,
      lng: node.lng,
      name: node.name,
      source: 'Manual Location',
      lastUpdated: now,
      gpsError: null,
    });
  };

  const startCitizenLocationSharing = (sosId = null) => {
    setIsCitizenSharing(true);
    if (sosId) setActiveCitizenSosId(sosId);

    const updateCoords = (lat, lng, sourceLabel) => {
      const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' IST';
      setCitizenLocation({
        lat,
        lng,
        name: `${sourceLabel} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        source: sourceLabel,
        lastUpdated: now,
        gpsError: null,
      });
      const targetSosId = sosId || activeCitizenSosId;
      if (targetSosId) {
        setSosRequests((prev) =>
          prev.map((req) =>
            req.id === targetSosId
              ? { ...req, lat, lng, locationSource: sourceLabel, isSharingLocation: true, lastUpdated: now }
              : req
          )
        );
      }
    };

    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => updateCoords(pos.coords.latitude, pos.coords.longitude, 'Live GPS Data'),
        () => {
          setCitizenLocation((prev) => ({ ...prev, gpsError: 'denied', source: 'Manual Location' }));
        },
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
      setCitizenWatchRef(watchId);
    } else {
      setCitizenLocation((prev) => ({ ...prev, gpsError: 'unavailable', source: 'Manual Location' }));
    }
  };

  const stopCitizenLocationSharing = () => {
    if (citizenWatchRef !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(citizenWatchRef);
      setCitizenWatchRef(null);
    }
    setIsCitizenSharing(false);
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setCitizenLocation((prev) => ({
      ...prev,
      source: 'Last-Known Location',
      lastUpdated: now,
    }));
    if (activeCitizenSosId) {
      setSosRequests((prev) =>
        prev.map((req) =>
          req.id === activeCitizenSosId
            ? { ...req, locationSource: 'Last-Known Location', isSharingLocation: false, lastUpdated: now }
            : req
        )
      );
    }
  };

  const startRescuerLocationSharing = (volId) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' IST';
    setSharingRescuerIds((prev) => ({ ...prev, [volId]: true }));
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setVolunteers((prev) =>
            prev.map((v) =>
              v.id === volId
                ? { ...v, lat: pos.coords.latitude, lng: pos.coords.longitude, locationSource: 'Live GPS Data', lastUpdated: now }
                : v
            )
          );
        },
        () => {
          setVolunteers((prev) =>
            prev.map((v) => (v.id === volId ? { ...v, locationSource: 'Demo Location', lastUpdated: now } : v))
          );
        }
      );
    }
  };

  const stopRescuerLocationSharing = (volId) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setSharingRescuerIds((prev) => ({ ...prev, [volId]: false }));
    setVolunteers((prev) =>
      prev.map((v) => (v.id === volId ? { ...v, locationSource: 'Last-Known Location', lastUpdated: now } : v))
    );
  };

  const cacheDirectoryOffline = () => {
    const res = saveOfflineDirectory({
      shelters,
      emergencyContacts: EMERGENCY_CONTACTS,
      disasterStatus,
    });
    if (res.success) {
      setOfflineCache(res.payload);
    }
    return res;
  };

  const computeAndShowRoute = ({ originLat, originLng, originName, travelMode = 'pedestrian', navigateToMap = true }) => {
    const result = calculateSafeRoute({
      originLat,
      originLng,
      travelMode,
      shelters,
      hazards,
    });
    setRouteOrigin({ name: originName || 'Selected Location', lat: originLat, lng: originLng, travelMode });
    setActiveRoute(result);
    if (navigateToMap) {
      setActiveSection('map');
    }
    return result;
  };

  const submitSos = (sosData) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    const newSos = {
      id: `SOS-${Math.floor(210 + Math.random() * 780)}`,
      status: 'Pending',
      trackingStatus: sosData.urgency === 'Critical' ? 'Trapped' : 'Need Rescue',
      locationSource: citizenLocation.source || 'Manual Location',
      isSharingLocation: isCitizenSharing,
      assignedVolunteer: null,
      assignedVolunteerId: null,
      timestamp: now,
      lastUpdated: now,
      ...sosData,
    };
    setSosRequests((prev) => [newSos, ...prev]);
    setActiveCitizenSosId(newSos.id);

    syncMutation('citizens_sos', 'insert', {
      id: newSos.id,
      citizen_name: newSos.citizenName,
      phone: newSos.phone,
      location: newSos.location,
      lat: newSos.lat,
      lng: newSos.lng,
      people_count: newSos.peopleCount,
      urgency: newSos.urgency,
      need: newSos.need,
      status: newSos.status,
      tracking_status: newSos.trackingStatus,
      location_source: newSos.locationSource,
      is_sharing_location: newSos.isSharingLocation,
      timestamp_label: newSos.timestamp,
      last_updated_label: newSos.lastUpdated,
    });

    setActiveEmergencyAlert(newSos);
    if (soundEnabled) {
      startSiren({ durationMs: 12000 });
    }
    return newSos;
  };

  const updateSosTrackingStatus = (sosId, trackingStatus) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setSosRequests((prev) =>
      prev.map((req) => {
        if (req.id !== sosId) return req;
        const status =
          trackingStatus === 'Rescued'
            ? 'Resolved'
            : ['Rescuer Assigned', 'Rescuer Reached'].includes(trackingStatus)
            ? 'Dispatched'
            : 'Pending';
        return { ...req, trackingStatus, status, lastUpdated: now };
      })
    );
    const syncedStatus =
      trackingStatus === 'Rescued'
        ? 'Resolved'
        : ['Rescuer Assigned', 'Rescuer Reached'].includes(trackingStatus)
        ? 'Dispatched'
        : 'Pending';
    syncMutation('citizens_sos', 'update', {
      id: sosId,
      tracking_status: trackingStatus,
      status: syncedStatus,
      last_updated_label: now,
    });
  };

  const acceptRescueRequest = (sosId, volunteerLabel, volunteerId = null) => {
    stopSiren();
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setSosRequests((prev) =>
      prev.map((req) =>
        req.id === sosId
          ? {
              ...req,
              status: 'Dispatched',
              trackingStatus: 'Rescuer Assigned',
              assignedVolunteer: volunteerLabel,
              assignedVolunteerId: volunteerId,
              lastUpdated: now,
            }
          : req
      )
    );
    if (volunteerId) {
      setVolunteers((prev) =>
        prev.map((v) => (v.id === volunteerId ? { ...v, status: 'On Mission', assignedCitizenId: sosId, lastUpdated: now } : v))
      );
      syncMutation('rescuers', 'update', {
        id: volunteerId,
        status: 'On Mission',
        assigned_citizen_id: sosId,
        last_updated_label: now,
      });
    }
    syncMutation('citizens_sos', 'update', {
      id: sosId,
      status: 'Dispatched',
      tracking_status: 'Rescuer Assigned',
      assigned_volunteer: volunteerLabel,
      assigned_volunteer_id: volunteerId,
      last_updated_label: now,
    });
    if (activeEmergencyAlert?.id === sosId) {
      setActiveEmergencyAlert(null);
    }
  };

  const resolveSosRequest = (sosId) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setSosRequests((prev) =>
      prev.map((req) => (req.id === sosId ? { ...req, status: 'Resolved', trackingStatus: 'Rescued', lastUpdated: now } : req))
    );
    syncMutation('citizens_sos', 'update', {
      id: sosId,
      status: 'Resolved',
      tracking_status: 'Rescued',
      last_updated_label: now,
    });
  };

  const registerVolunteer = (volData) => {
    const baseNode = PURI_NODES.find((n) => n.name.toLowerCase().includes(String(volData.locality || '').toLowerCase())) || PURI_NODES[7];
    const newVol = {
      id: `VOL-0${volunteers.length + 1}`,
      status: 'Available',
      missionsCompleted: 0,
      lat: baseNode.lat + (Math.random() - 0.5) * 0.004,
      lng: baseNode.lng + (Math.random() - 0.5) * 0.004,
      ...volData,
    };
    setVolunteers((prev) => [newVol, ...prev]);
    syncMutation('rescuers', 'insert', {
      id: newVol.id,
      name: newVol.name,
      phone: newVol.phone,
      locality: newVol.locality,
      lat: newVol.lat,
      lng: newVol.lng,
      skills: newVol.skills || [],
      vehicle: newVol.vehicle,
      status: newVol.status,
      location_source: 'Manual Location',
      missions_completed: 0,
    });
    return newVol;
  };

  const updateVolunteerStatus = (volId, status) => {
    setVolunteers((prev) => prev.map((v) => (v.id === volId ? { ...v, status } : v)));
    syncMutation('rescuers', 'update', { id: volId, status });
  };

  const updateShelterResources = (shelterId, updates) => {
    let syncedPayload = null;
    setShelters((prev) =>
      prev.map((s) => {
        if (s.id !== shelterId) return s;
        const next = { ...s, ...updates };
        if (next.occupancy >= next.capacity) {
          next.occupancy = next.capacity;
          next.status = 'Full';
        } else if (next.occupancy / next.capacity >= 0.9) {
          next.status = 'Near Capacity';
        } else {
          next.status = 'Open';
        }
        syncedPayload = {
          id: shelterId,
          occupancy: next.occupancy,
          food_stock: next.foodStock,
          water_stock: next.waterStock,
          medical_stock: next.medicalStock,
          status: next.status,
        };
        return next;
      })
    );
    if (syncedPayload) syncMutation('bb_shelters', 'update', syncedPayload);
  };

  const submitCitizenHazard = (hazardData) => {
    const newHazard = {
      id: `HZ-${Math.floor(10 + Math.random() * 89)}`,
      status: 'pending',
      reportedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST',
      ...hazardData,
    };
    setHazards((prev) => [newHazard, ...prev]);
    syncMutation('bb_hazard_reports', 'insert', {
      id: newHazard.id,
      title: newHazard.title,
      category: newHazard.category,
      severity: newHazard.severity,
      status: newHazard.status,
      location_name: newHazard.locationName,
      lat: newHazard.lat,
      lng: newHazard.lng,
      reported_by: newHazard.reportedBy,
      reported_at_label: newHazard.reportedAt,
      description: newHazard.description,
    });
    return newHazard;
  };

  const verifyHazard = (hazardId, decision) => {
    setHazards((prev) =>
      prev.map((h) => (h.id === hazardId ? { ...h, status: decision } : h))
    );
    syncMutation('bb_hazard_reports', 'update', { id: hazardId, status: decision });
  };

  const publishAlert = (alertData) => {
    const newAlert = {
      id: `ALT-${Math.floor(10 + Math.random() * 89)}`,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST',
      active: true,
      ...alertData,
    };
    setAlerts((prev) => [newAlert, ...prev]);
  };

  const toggleAlert = (alertId) => {
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, active: !a.active } : a)));
  };

  const updateFamilyStatus = (memberId, status, location) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setFamilyMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, status, location: location || m.location, updated: now } : m))
    );
  };

  const addFamilyMember = (member) => {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    setFamilyMembers((prev) => [...prev, { id: `FAM-${Date.now()}`, updated: now, ...member }]);
  };

  const reportMissingCitizen = ({ name, mobile, lastLocation, lat, lng, details }) => {
    let nearest = shelters[0];
    let minMeters = Infinity;
    for (const s of shelters) {
      const d = haversineDistanceMeters(lat, lng, s.lat, s.lng);
      if (d < minMeters) {
        minMeters = d;
        nearest = s;
      }
    }

    const report = {
      id: `MIS-${Math.floor(302 + Math.random() * 680)}`,
      name,
      mobile,
      lastLocation,
      lat,
      lng,
      details,
      status: 'Reported',
      reportedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST',
      nearestShelterName: nearest?.name || 'Puri Collectorate Center',
      nearestShelterDistanceKm: (minMeters / 1000).toFixed(2),
    };
    setMissingCitizens((prev) => [report, ...prev]);
    syncMutation('missing_persons', 'insert', {
      id: report.id,
      name: report.name,
      mobile: report.mobile,
      last_location: report.lastLocation,
      lat: report.lat,
      lng: report.lng,
      details: report.details,
      status: report.status,
      reported_at_label: report.reportedAt,
      nearest_shelter_name: report.nearestShelterName,
      nearest_shelter_distance_km: report.nearestShelterDistanceKm,
    });
    return report;
  };

  const updateMissingCitizenStatus = (reportId, status) => {
    setMissingCitizens((prev) =>
      prev.map((m) => (m.id === reportId ? { ...m, status } : m))
    );
    syncMutation('missing_persons', 'update', { id: reportId, status });
  };

  return (
    <BachaavBuddyContext.Provider
      value={{
        language,
        setLanguage,
        textSize,
        setTextSize,
        emergencyHelpOpen,
        setEmergencyHelpOpen,
        t,
        translateStatus,
        translateLocationSource,
        activeSection,
        setActiveSection,
        disasterStatus,
        alerts,
        shelters,
        safeZones,
        floodZones,
        hazards,
        sosRequests,
        volunteers,
        familyMembers,
        missingCitizens,
        emergencyContacts: EMERGENCY_CONTACTS,
        offlineCache,
        isOfflineMode,
        realtimeStatus,
        setIsOfflineMode,
        cacheDirectoryOffline,
        soundEnabled,
        toggleSound,
        activeEmergencyAlert,
        acknowledgeEmergencyAlert,
        floodWarnings,
        triggerFloodApproachingWarning,
        dismissFloodWarning,
        citizenLocation,
        isCitizenSharing,
        activeCitizenSosId,
        requestGpsLocation,
        setManualCitizenLocation,
        startCitizenLocationSharing,
        stopCitizenLocationSharing,
        sharingRescuerIds,
        startRescuerLocationSharing,
        stopRescuerLocationSharing,
        updateSosTrackingStatus,
        routeOrigin,
        activeRoute,
        computeAndShowRoute,
        submitSos,
        acceptRescueRequest,
        resolveSosRequest,
        registerVolunteer,
        updateVolunteerStatus,
        updateShelterResources,
        submitCitizenHazard,
        verifyHazard,
        publishAlert,
        toggleAlert,
        updateFamilyStatus,
        addFamilyMember,
        reportMissingCitizen,
        updateMissingCitizenStatus,
      }}
    >
      {children}
    </BachaavBuddyContext.Provider>
  );
}

export function useBachaavBuddy() {
  const ctx = useContext(BachaavBuddyContext);
  if (!ctx) throw new Error('useBachaavBuddy must be used within BachaavBuddyProvider');
  return ctx;
}
