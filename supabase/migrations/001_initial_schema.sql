-- Bachaav Buddy – Together We Stay Safe.
-- Supabase PostgreSQL Schema for Puri, Odisha Disaster Response
-- Project ref: vvipvmnmoismjtpapnrf

-- 1. Citizen SOS Requests
CREATE TABLE IF NOT EXISTS public.citizens_sos (
  id TEXT PRIMARY KEY,
  citizen_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  people_count INTEGER NOT NULL DEFAULT 1 CHECK (people_count >= 1 AND people_count <= 200),
  urgency TEXT NOT NULL DEFAULT 'High' CHECK (urgency IN ('Critical', 'High', 'Medium', 'Low')),
  need TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Dispatched', 'Resolved')),
  tracking_status TEXT NOT NULL DEFAULT 'Need Rescue' CHECK (
    tracking_status IN ('Trapped', 'Need Rescue', 'Rescuer Assigned', 'Rescuer Reached', 'Rescued')
  ),
  location_source TEXT NOT NULL DEFAULT 'Manual Location' CHECK (
    location_source IN ('Live GPS Data', 'Last-Known Location', 'Manual Location', 'Demo Location')
  ),
  is_sharing_location BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_volunteer TEXT,
  assigned_volunteer_id TEXT,
  timestamp_label TEXT,
  last_updated_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_citizens_sos_status ON public.citizens_sos (status);
CREATE INDEX IF NOT EXISTS idx_citizens_sos_tracking_status ON public.citizens_sos (tracking_status);
CREATE INDEX IF NOT EXISTS idx_citizens_sos_updated_at ON public.citizens_sos (updated_at DESC);

-- 2. Rescuers & Volunteers
CREATE TABLE IF NOT EXISTS public.rescuers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  locality TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  skills TEXT[] NOT NULL DEFAULT '{}',
  vehicle TEXT NOT NULL DEFAULT 'On Foot',
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'On Mission', 'Off Duty')),
  location_source TEXT NOT NULL DEFAULT 'Demo Location',
  assigned_citizen_id TEXT REFERENCES public.citizens_sos(id) ON DELETE SET NULL,
  missions_completed INTEGER NOT NULL DEFAULT 0,
  last_updated_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rescuers_status ON public.rescuers (status);

-- 3. Relief Shelters
CREATE TABLE IF NOT EXISTS public.shelters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  occupancy INTEGER NOT NULL DEFAULT 0 CHECK (occupancy >= 0),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Near Capacity', 'Full')),
  food_stock TEXT NOT NULL DEFAULT 'Adequate' CHECK (food_stock IN ('Adequate', 'Low', 'Critical')),
  water_stock TEXT NOT NULL DEFAULT 'Adequate' CHECK (water_stock IN ('Adequate', 'Low', 'Critical')),
  medical_stock TEXT NOT NULL DEFAULT 'Adequate' CHECK (medical_stock IN ('Adequate', 'Low', 'Critical')),
  facilities TEXT[] NOT NULL DEFAULT '{}',
  officer TEXT NOT NULL,
  phone TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shelters_status ON public.shelters (status);

-- 4. Road & Local Hazard Reports
CREATE TABLE IF NOT EXISTS public.hazard_reports (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('waterlogged_street', 'blocked_bridge', 'downed_power_line', 'debris')
  ),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'needs_review', 'rejected')),
  location_name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  reported_by TEXT NOT NULL,
  reported_at_label TEXT,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hazard_reports_status ON public.hazard_reports (status);

-- 5. Missing Persons
CREATE TABLE IF NOT EXISTS public.missing_persons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  last_location TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Reported' CHECK (status IN ('Reported', 'Searching', 'Located', 'Reunited')),
  reported_at_label TEXT,
  nearest_shelter_name TEXT,
  nearest_shelter_distance_km TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_missing_persons_status ON public.missing_persons (status);

-- 6. Disaster Broadcast Alerts
CREATE TABLE IF NOT EXISTS public.disaster_alerts (
  id TEXT PRIMARY KEY,
  severity TEXT NOT NULL DEFAULT 'high' CHECK (severity IN ('critical', 'high', 'medium', 'info')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  area TEXT NOT NULL,
  timestamp_label TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disaster_alerts_active ON public.disaster_alerts (active);

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_citizens_sos_updated_at ON public.citizens_sos;
CREATE TRIGGER trg_citizens_sos_updated_at BEFORE UPDATE ON public.citizens_sos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rescuers_updated_at ON public.rescuers;
CREATE TRIGGER trg_rescuers_updated_at BEFORE UPDATE ON public.rescuers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_shelters_updated_at ON public.shelters;
CREATE TRIGGER trg_shelters_updated_at BEFORE UPDATE ON public.shelters FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_hazard_reports_updated_at ON public.hazard_reports;
CREATE TRIGGER trg_hazard_reports_updated_at BEFORE UPDATE ON public.hazard_reports FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_missing_persons_updated_at ON public.missing_persons;
CREATE TRIGGER trg_missing_persons_updated_at BEFORE UPDATE ON public.missing_persons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_disaster_alerts_updated_at ON public.disaster_alerts;
CREATE TRIGGER trg_disaster_alerts_updated_at BEFORE UPDATE ON public.disaster_alerts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security (RLS) on all exposed public tables
ALTER TABLE public.citizens_sos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rescuers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shelters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hazard_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missing_persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disaster_alerts ENABLE ROW LEVEL SECURITY;

-- Grant Data API table permissions to anon and authenticated roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.citizens_sos TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.rescuers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.shelters TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.hazard_reports TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.missing_persons TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.disaster_alerts TO anon, authenticated;

-- RLS Policies (prototype-friendly public read/create/update; tighten with auth.uid() / roles for production)
CREATE POLICY "Public read citizens_sos" ON public.citizens_sos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public insert citizens_sos" ON public.citizens_sos FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public update citizens_sos" ON public.citizens_sos FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Public read rescuers" ON public.rescuers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public insert rescuers" ON public.rescuers FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public update rescuers" ON public.rescuers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Public read shelters" ON public.shelters FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public update shelters" ON public.shelters FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Public read hazard_reports" ON public.hazard_reports FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public insert hazard_reports" ON public.hazard_reports FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public update hazard_reports" ON public.hazard_reports FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Public read missing_persons" ON public.missing_persons FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public insert missing_persons" ON public.missing_persons FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public update missing_persons" ON public.missing_persons FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Public read disaster_alerts" ON public.disaster_alerts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public insert disaster_alerts" ON public.disaster_alerts FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public update disaster_alerts" ON public.disaster_alerts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- Enable Supabase Realtime replication
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.citizens_sos;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rescuers;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.shelters;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.hazard_reports;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.missing_persons;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.disaster_alerts;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
