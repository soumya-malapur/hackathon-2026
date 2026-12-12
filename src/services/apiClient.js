import { isSupabaseConfigured, supabase } from './supabaseClient';

/**
 * Backend Integration Client
 * Supports:
 * 1. Direct Supabase Data API (@supabase/supabase-js) when VITE_SUPABASE_URL & key are set
 * 2. Node.js + Express REST API (VITE_API_BASE_URL) when VITE_USE_DEMO_DATA=false
 * 3. Built-in Demonstration Mode fallback when neither is configured
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
const USE_DEMO_DATA = import.meta.env.VITE_USE_DEMO_DATA !== 'false';

export const apiConfig = {
  baseUrl: API_BASE_URL,
  useDemoData: USE_DEMO_DATA && !isSupabaseConfigured,
  useSupabaseDirect: isSupabaseConfigured,
};

export async function apiRequest(endpoint, options = {}) {
  if (apiConfig.useDemoData) {
    return { ok: true, demo: true, endpoint, options };
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

// Row mappers from Supabase snake_case to frontend camelCase
export const mapSosRow = (r) => ({
  id: r.id,
  citizenName: r.citizen_name,
  phone: r.phone,
  location: r.location,
  lat: r.lat,
  lng: r.lng,
  peopleCount: r.people_count,
  urgency: r.urgency,
  need: r.need,
  status: r.status,
  trackingStatus: r.tracking_status,
  locationSource: r.location_source,
  isSharingLocation: r.is_sharing_location,
  assignedVolunteer: r.assigned_volunteer,
  assignedVolunteerId: r.assigned_volunteer_id,
  timestamp: r.timestamp_label,
  lastUpdated: r.last_updated_label,
});

export const mapRescuerRow = (r) => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  locality: r.locality,
  lat: r.lat,
  lng: r.lng,
  skills: r.skills || [],
  vehicle: r.vehicle,
  status: r.status,
  locationSource: r.location_source,
  assignedCitizenId: r.assigned_citizen_id,
  missionsCompleted: r.missions_completed,
  lastUpdated: r.last_updated_label,
});

export const mapShelterRow = (r) => ({
  id: r.id,
  name: r.name,
  area: r.area,
  lat: r.lat,
  lng: r.lng,
  capacity: r.capacity,
  occupancy: r.occupancy,
  status: r.status,
  foodStock: r.food_stock,
  waterStock: r.water_stock,
  medicalStock: r.medical_stock,
  facilities: r.facilities || [],
  officer: r.officer,
  phone: r.phone,
});

export const mapHazardRow = (r) => ({
  id: r.id,
  title: r.title,
  category: r.category,
  severity: r.severity,
  status: r.status,
  locationName: r.location_name,
  lat: r.lat,
  lng: r.lng,
  reportedBy: r.reported_by,
  reportedAt: r.reported_at_label,
  description: r.description,
});

export const mapMissingRow = (r) => ({
  id: r.id,
  name: r.name,
  mobile: r.mobile,
  lastLocation: r.last_location,
  lat: r.lat,
  lng: r.lng,
  details: r.details,
  status: r.status,
  reportedAt: r.reported_at_label,
  nearestShelterName: r.nearest_shelter_name,
  nearestShelterDistanceKm: r.nearest_shelter_distance_km,
});

export const mapAlertRow = (r) => ({
  id: r.id,
  severity: r.severity,
  title: r.title,
  message: r.message,
  area: r.area,
  timestamp: r.timestamp_label,
  active: r.active,
});

export async function fetchInitialBackendData() {
  if (isSupabaseConfigured && supabase) {
    const [sosRes, rescuerRes, shelterRes, hazardRes, missingRes, alertRes] = await Promise.all([
      supabase.from('citizens_sos').select('*').order('created_at', { ascending: false }),
      supabase.from('rescuers').select('*').order('id', { ascending: true }),
      supabase.from('bb_shelters').select('*').order('id', { ascending: true }),
      supabase.from('bb_hazard_reports').select('*').order('created_at', { ascending: false }),
      supabase.from('missing_persons').select('*').order('created_at', { ascending: false }),
      supabase.from('disaster_alerts').select('*').order('created_at', { ascending: false }),
    ]);

    return {
      sosRequests: sosRes.data?.length ? sosRes.data.map(mapSosRow) : null,
      volunteers: rescuerRes.data?.length ? rescuerRes.data.map(mapRescuerRow) : null,
      shelters: shelterRes.data?.length ? shelterRes.data.map(mapShelterRow) : null,
      hazards: hazardRes.data?.length ? hazardRes.data.map(mapHazardRow) : null,
      missingCitizens: missingRes.data?.length ? missingRes.data.map(mapMissingRow) : null,
      alerts: alertRes.data?.length ? alertRes.data.map(mapAlertRow) : null,
    };
  }

  if (!USE_DEMO_DATA) {
    return apiRequest('/bootstrap');
  }

  return null;
}

export async function syncMutation(table, action, payload) {
  if (isSupabaseConfigured && supabase) {
    try {
      if (action === 'insert') {
        await supabase.from(table).insert(payload);
      } else if (action === 'update') {
        const { id, ...rest } = payload;
        await supabase.from(table).update(rest).eq('id', id);
      }
    } catch (err) {
      console.warn(`[Supabase sync:${table}]`, err.message);
    }
    return;
  }

  if (!USE_DEMO_DATA) {
    try {
      const id = payload?.id;
      const expressMap = {
        citizens_sos: {
          insert: { method: 'POST', path: '/sos', body: {
            id: payload.id,
            citizenName: payload.citizen_name,
            phone: payload.phone,
            location: payload.location,
            lat: payload.lat,
            lng: payload.lng,
            peopleCount: payload.people_count,
            urgency: payload.urgency,
            need: payload.need,
            status: payload.status,
            trackingStatus: payload.tracking_status,
            locationSource: payload.location_source,
            isSharingLocation: payload.is_sharing_location,
            timestamp: payload.timestamp_label,
          } },
          update: { method: 'PATCH', path: `/sos/${id}/status`, body: {
            trackingStatus: payload.tracking_status,
            status: payload.status,
            assignedVolunteer: payload.assigned_volunteer,
            assignedVolunteerId: payload.assigned_volunteer_id,
          } },
        },
        rescuers: {
          insert: { method: 'POST', path: '/rescuers', body: payload },
          update: { method: 'PATCH', path: `/rescuers/${id}/status`, body: {
            status: payload.status,
            assignedCitizenId: payload.assigned_citizen_id,
          } },
        },
        bb_shelters: {
          update: { method: 'PATCH', path: `/shelters/${id}`, body: {
            occupancy: payload.occupancy,
            foodStock: payload.food_stock,
            waterStock: payload.water_stock,
            medicalStock: payload.medical_stock,
            status: payload.status,
          } },
        },
        bb_hazard_reports: {
          insert: { method: 'POST', path: '/hazards', body: {
            id: payload.id,
            title: payload.title,
            category: payload.category,
            severity: payload.severity,
            status: payload.status,
            locationName: payload.location_name,
            lat: payload.lat,
            lng: payload.lng,
            reportedBy: payload.reported_by,
            reportedAt: payload.reported_at_label,
            description: payload.description,
          } },
          update: { method: 'PATCH', path: `/hazards/${id}/verify`, body: { status: payload.status } },
        },
        missing_persons: {
          insert: { method: 'POST', path: '/missing', body: {
            id: payload.id,
            name: payload.name,
            mobile: payload.mobile,
            lastLocation: payload.last_location,
            lat: payload.lat,
            lng: payload.lng,
            details: payload.details,
            status: payload.status,
            reportedAt: payload.reported_at_label,
            nearestShelterName: payload.nearest_shelter_name,
            nearestShelterDistanceKm: payload.nearest_shelter_distance_km,
          } },
          update: { method: 'PATCH', path: `/missing/${id}/status`, body: { status: payload.status } },
        },
      };

      const route = expressMap[table]?.[action];
      if (route) {
        await apiRequest(route.path, {
          method: route.method,
          body: JSON.stringify(route.body),
        });
      }
    } catch (err) {
      console.warn(`[Express sync:${table}]`, err.message);
    }
  }
}
