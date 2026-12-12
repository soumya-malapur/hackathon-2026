import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

const nowIstLabel = () =>
  new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }) + ' IST';

const mapSos = (r) => ({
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

const mapRescuer = (r) => ({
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

const mapShelter = (r) => ({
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

const mapHazard = (r) => ({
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

const mapMissing = (r) => ({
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

const mapAlert = (r) => ({
  id: r.id,
  severity: r.severity,
  title: r.title,
  message: r.message,
  area: r.area,
  timestamp: r.timestamp_label,
  active: r.active,
});

router.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, database: 'connected', service: 'bachaav-buddy-api' });
  } catch (err) {
    res.status(503).json({ ok: false, database: 'disconnected', error: err.message });
  }
});

router.get('/bootstrap', async (_req, res, next) => {
  try {
    const [sosRes, rescuerRes, shelterRes, hazardRes, missingRes, alertRes] = await Promise.all([
      query('SELECT * FROM public.citizens_sos ORDER BY created_at DESC'),
      query('SELECT * FROM public.rescuers ORDER BY id ASC'),
      query('SELECT * FROM public.bb_shelters ORDER BY id ASC'),
      query('SELECT * FROM public.bb_hazard_reports ORDER BY created_at DESC'),
      query('SELECT * FROM public.missing_persons ORDER BY created_at DESC'),
      query('SELECT * FROM public.disaster_alerts ORDER BY created_at DESC'),
    ]);

    res.json({
      sosRequests: sosRes.rows.map(mapSos),
      volunteers: rescuerRes.rows.map(mapRescuer),
      shelters: shelterRes.rows.map(mapShelter),
      hazards: hazardRes.rows.map(mapHazard),
      missingCitizens: missingRes.rows.map(mapMissing),
      alerts: alertRes.rows.map(mapAlert),
    });
  } catch (err) {
    next(err);
  }
});

// SOS endpoints
router.get('/sos', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM public.citizens_sos ORDER BY created_at DESC');
    res.json(rows.map(mapSos));
  } catch (err) {
    next(err);
  }
});

router.post('/sos', async (req, res, next) => {
  try {
    const b = req.body;
    const now = b.timestamp || nowIstLabel();
    const id = b.id || `SOS-${Math.floor(210 + Math.random() * 780)}`;
    const trackingStatus = b.trackingStatus || (b.urgency === 'Critical' ? 'Trapped' : 'Need Rescue');
    const { rows } = await query(
      `INSERT INTO public.citizens_sos
       (id, citizen_name, phone, location, lat, lng, people_count, urgency, need, status, tracking_status, location_source, is_sharing_location, timestamp_label, last_updated_label)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        id,
        b.citizenName,
        b.phone,
        b.location,
        Number(b.lat),
        Number(b.lng),
        Number(b.peopleCount) || 1,
        b.urgency || 'Critical',
        b.need,
        b.status || 'Pending',
        trackingStatus,
        b.locationSource || 'Manual Location',
        Boolean(b.isSharingLocation),
        now,
        now,
      ]
    );
    res.status(201).json(mapSos(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/sos/:id/location', async (req, res, next) => {
  try {
    const { lat, lng, locationSource, isSharingLocation } = req.body;
    const now = nowIstLabel();
    const { rows } = await query(
      `UPDATE public.citizens_sos
       SET lat = $2, lng = $3, location_source = COALESCE($4, location_source),
           is_sharing_location = COALESCE($5, is_sharing_location), last_updated_label = $6
       WHERE id = $1
       RETURNING *`,
      [req.params.id, Number(lat), Number(lng), locationSource, isSharingLocation, now]
    );
    if (!rows.length) return res.status(404).json({ error: 'SOS not found' });
    res.json(mapSos(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/sos/:id/status', async (req, res, next) => {
  try {
    const { trackingStatus, status, assignedVolunteer, assignedVolunteerId } = req.body;
    const now = nowIstLabel();
    const computedStatus =
      status ||
      (trackingStatus === 'Rescued'
        ? 'Resolved'
        : ['Rescuer Assigned', 'Rescuer Reached'].includes(trackingStatus)
        ? 'Dispatched'
        : 'Pending');

    const { rows } = await query(
      `UPDATE public.citizens_sos
       SET tracking_status = COALESCE($2, tracking_status),
           status = $3,
           assigned_volunteer = COALESCE($4, assigned_volunteer),
           assigned_volunteer_id = COALESCE($5, assigned_volunteer_id),
           last_updated_label = $6
       WHERE id = $1
       RETURNING *`,
      [req.params.id, trackingStatus, computedStatus, assignedVolunteer || null, assignedVolunteerId || null, now]
    );
    if (!rows.length) return res.status(404).json({ error: 'SOS not found' });
    res.json(mapSos(rows[0]));
  } catch (err) {
    next(err);
  }
});

// Rescuers endpoints
router.get('/rescuers', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM public.rescuers ORDER BY id ASC');
    res.json(rows.map(mapRescuer));
  } catch (err) {
    next(err);
  }
});

router.post('/rescuers', async (req, res, next) => {
  try {
    const b = req.body;
    const now = nowIstLabel();
    const id = b.id || `VOL-${Math.floor(10 + Math.random() * 89)}`;
    const { rows } = await query(
      `INSERT INTO public.rescuers
       (id, name, phone, locality, lat, lng, skills, vehicle, status, location_source, last_updated_label)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        id,
        b.name,
        b.phone,
        b.locality,
        Number(b.lat) || 19.8135,
        Number(b.lng) || 85.8312,
        Array.isArray(b.skills) ? b.skills : [],
        b.vehicle || 'On Foot',
        b.status || 'Available',
        b.locationSource || 'Manual Location',
        now,
      ]
    );
    res.status(201).json(mapRescuer(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/rescuers/:id/location', async (req, res, next) => {
  try {
    const { lat, lng, locationSource } = req.body;
    const now = nowIstLabel();
    const { rows } = await query(
      `UPDATE public.rescuers
       SET lat = $2, lng = $3, location_source = COALESCE($4, location_source), last_updated_label = $5
       WHERE id = $1
       RETURNING *`,
      [req.params.id, Number(lat), Number(lng), locationSource, now]
    );
    if (!rows.length) return res.status(404).json({ error: 'Rescuer not found' });
    res.json(mapRescuer(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/rescuers/:id/status', async (req, res, next) => {
  try {
    const { status, assignedCitizenId } = req.body;
    const now = nowIstLabel();
    const { rows } = await query(
      `UPDATE public.rescuers
       SET status = COALESCE($2, status),
           assigned_citizen_id = $3,
           last_updated_label = $4
       WHERE id = $1
       RETURNING *`,
      [req.params.id, status, assignedCitizenId || null, now]
    );
    if (!rows.length) return res.status(404).json({ error: 'Rescuer not found' });
    res.json(mapRescuer(rows[0]));
  } catch (err) {
    next(err);
  }
});

// Shelters endpoints
router.get('/shelters', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM public.bb_shelters ORDER BY id ASC');
    res.json(rows.map(mapShelter));
  } catch (err) {
    next(err);
  }
});

router.patch('/shelters/:id', async (req, res, next) => {
  try {
    const { occupancy, foodStock, waterStock, medicalStock, status } = req.body;
    const { rows } = await query(
      `UPDATE public.bb_shelters
       SET occupancy = COALESCE($2, occupancy),
           food_stock = COALESCE($3, food_stock),
           water_stock = COALESCE($4, water_stock),
           medical_stock = COALESCE($5, medical_stock),
           status = COALESCE($6, status)
       WHERE id = $1
       RETURNING *`,
      [req.params.id, occupancy, foodStock, waterStock, medicalStock, status]
    );
    if (!rows.length) return res.status(404).json({ error: 'Shelter not found' });
    res.json(mapShelter(rows[0]));
  } catch (err) {
    next(err);
  }
});

// Hazards endpoints
router.get('/hazards', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM public.bb_hazard_reports ORDER BY created_at DESC');
    res.json(rows.map(mapHazard));
  } catch (err) {
    next(err);
  }
});

router.post('/hazards', async (req, res, next) => {
  try {
    const b = req.body;
    const id = b.id || `HZ-${Math.floor(10 + Math.random() * 89)}`;
    const now = b.reportedAt || nowIstLabel();
    const { rows } = await query(
      `INSERT INTO public.bb_hazard_reports
       (id, title, category, severity, status, location_name, lat, lng, reported_by, reported_at_label, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        id,
        b.title,
        b.category,
        b.severity || 'medium',
        b.status || 'pending',
        b.locationName,
        Number(b.lat),
        Number(b.lng),
        b.reportedBy || 'Citizen Reporter',
        now,
        b.description || '',
      ]
    );
    res.status(201).json(mapHazard(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/hazards/:id/verify', async (req, res, next) => {
  try {
    const { status } = req.body;
    const { rows } = await query(
      `UPDATE public.bb_hazard_reports SET status = $2 WHERE id = $1 RETURNING *`,
      [req.params.id, status]
    );
    if (!rows.length) return res.status(404).json({ error: 'Hazard not found' });
    res.json(mapHazard(rows[0]));
  } catch (err) {
    next(err);
  }
});

// Missing persons endpoints
router.get('/missing', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM public.missing_persons ORDER BY created_at DESC');
    res.json(rows.map(mapMissing));
  } catch (err) {
    next(err);
  }
});

router.post('/missing', async (req, res, next) => {
  try {
    const b = req.body;
    const id = b.id || `MIS-${Math.floor(302 + Math.random() * 680)}`;
    const now = b.reportedAt || nowIstLabel();
    const { rows } = await query(
      `INSERT INTO public.missing_persons
       (id, name, mobile, last_location, lat, lng, details, status, reported_at_label, nearest_shelter_name, nearest_shelter_distance_km)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        id,
        b.name,
        b.mobile,
        b.lastLocation,
        Number(b.lat),
        Number(b.lng),
        b.details || '',
        b.status || 'Reported',
        now,
        b.nearestShelterName || '',
        String(b.nearestShelterDistanceKm || ''),
      ]
    );
    res.status(201).json(mapMissing(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/missing/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const { rows } = await query(
      `UPDATE public.missing_persons SET status = $2 WHERE id = $1 RETURNING *`,
      [req.params.id, status]
    );
    if (!rows.length) return res.status(404).json({ error: 'Missing person report not found' });
    res.json(mapMissing(rows[0]));
  } catch (err) {
    next(err);
  }
});

// Alerts endpoints
router.post('/alerts', async (req, res, next) => {
  try {
    const b = req.body;
    const id = b.id || `ALT-${Math.floor(10 + Math.random() * 89)}`;
    const now = b.timestamp || nowIstLabel();
    const { rows } = await query(
      `INSERT INTO public.disaster_alerts (id, severity, title, message, area, timestamp_label, active)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [id, b.severity || 'high', b.title, b.message, b.area || 'Puri District', now, b.active ?? true]
    );
    res.status(201).json(mapAlert(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/alerts/:id/toggle', async (req, res, next) => {
  try {
    const { rows } = await query(
      `UPDATE public.disaster_alerts SET active = NOT active WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Alert not found' });
    res.json(mapAlert(rows[0]));
  } catch (err) {
    next(err);
  }
});

export default router;
