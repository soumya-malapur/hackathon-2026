# Bachaav Buddy – Backend & Realtime Integration Architecture

This document defines the backend architecture for connecting the **Bachaav Buddy** React + Vite frontend (`src/services/apiClient.js`, `src/services/realtimeService.js`) to **Node.js + Express**, **Supabase Postgres**, and **Supabase Realtime**.

## 1. Supabase Database Schema (PostgreSQL + PostGIS)

- `citizens_sos`: `id`, `citizen_name`, `phone`, `lat`, `lng`, `people_count`, `urgency`, `need`, `tracking_status` (`Trapped` | `Need Rescue` | `Rescuer Assigned` | `Rescuer Reached` | `Rescued`), `location_source` (`Live GPS Data` | `Last-Known Location` | `Manual Location`), `is_sharing_location`, `assigned_rescuer_id`, `updated_at`
- `rescuers`: `id`, `name`, `phone`, `locality`, `lat`, `lng`, `vehicle`, `skills`, `availability_status`, `location_source`, `assigned_sos_id`, `updated_at`
- `shelters`: `id`, `name`, `area`, `lat`, `lng`, `capacity`, `occupancy`, `food_stock`, `water_stock`, `medical_stock`, `status`, `updated_at`
- `hazard_reports`: `id`, `category`, `title`, `description`, `location_name`, `lat`, `lng`, `status`, `reported_at`
- `missing_persons`: `id`, `name`, `mobile_masked`, `last_location`, `lat`, `lng`, `details`, `status` (`Reported` | `Searching` | `Located` | `Reunited`), `reported_at`

## 2. Node.js + Express API Endpoints

- `POST /api/v1/sos` — Create SOS dispatch & trigger rescuer notification
- `PATCH /api/v1/sos/:id/location` — Update opt-in live citizen GPS coordinates
- `PATCH /api/v1/sos/:id/status` — Update rescue tracking status or assign rescuer
- `PATCH /api/v1/rescuers/:id/location` — Update rescuer GPS coordinates while on mission
- `POST /api/v1/hazards` — Submit citizen hazard report
- `PATCH /api/v1/hazards/:id/verify` — Admin verification
- `GET /api/v1/shelters` & `PATCH /api/v1/shelters/:id` — Shelter directory & resource updates

## 3. Supabase Realtime Subscriptions

Enable Supabase Realtime replication on `citizens_sos`, `rescuers`, `hazard_reports`, and `missing_persons`, and subscribe via `src/services/realtimeService.js` (`realtime:public:citizens_sos`, `realtime:public:rescuers`, `realtime:public:missing_persons`).
