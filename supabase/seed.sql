-- Bachaav Buddy – Initial Puri, Odisha Seed Data (Idempotent)

INSERT INTO public.shelters (id, name, area, lat, lng, capacity, occupancy, status, food_stock, water_stock, medical_stock, facilities, officer, phone)
VALUES
  ('SH-01', 'Puri District Collectorate Relief Center', 'Collectorate Square / Grand Road', 19.8165, 85.8295, 450, 310, 'Open', 'Adequate', 'Adequate', 'Adequate', ARRAY['Backup Generator', 'Medical Desk', 'Drinking Water', 'Women & Child Zone'], 'R. Mohanty (Demo)', '+91-6752-220101'),
  ('SH-02', 'SCS Autonomous College Cyclone Shelter', 'Station Road', 19.8195, 85.8365, 600, 420, 'Open', 'Adequate', 'Low', 'Adequate', ARRAY['Elevated 2nd Floor', 'Solar Backup', 'Community Kitchen'], 'S. Panda (Demo)', '+91-6752-220102'),
  ('SH-03', 'Puri Municipal High School Camp', 'Hospital Square / Red Cross Rd', 19.8085, 85.8240, 300, 285, 'Near Capacity', 'Low', 'Adequate', 'Low', ARRAY['First Aid', 'Drinking Water', 'Wheelchair Ramp'], 'B. Nayak (Demo)', '+91-6752-220103'),
  ('SH-04', 'Gopabandhu Ayurveda College Annex', 'VIP Road', 19.8120, 85.8170, 250, 140, 'Open', 'Adequate', 'Adequate', 'Adequate', ARRAY['24x7 Medical Team', 'Infant Care', 'Clean Sanitation'], 'Dr. A. Tripathy (Demo)', '+91-6752-220104'),
  ('SH-05', 'Talabania Indoor Stadium Relief Hub', 'Talabania / Grid Station Rd', 19.8230, 85.8490, 800, 390, 'Open', 'Adequate', 'Adequate', 'Adequate', ARRAY['Large Capacity', 'Helipad Staging', 'Ambulance Bay', 'Community Kitchen'], 'K. Behera (Demo)', '+91-6752-220105'),
  ('SH-06', 'Baliapanda Coastal High-Ground Camp', 'Baliapanda Inland', 19.7960, 85.8050, 350, 350, 'Full', 'Low', 'Low', 'Critical', ARRAY['Elevated Platform', 'Solar Lighting'], 'M. Swain (Demo)', '+91-6752-220106')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.citizens_sos (id, citizen_name, phone, location, lat, lng, people_count, urgency, need, status, tracking_status, location_source, is_sharing_location, assigned_volunteer, assigned_volunteer_id, timestamp_label, last_updated_label)
VALUES
  ('SOS-201', 'Narayan & Laxmi Jena', '+91-94370-11201', 'Chakratirtha Road, Lane 3', 19.8038, 85.8460, 2, 'Critical', 'Elderly couple stranded on ground floor; water rising.', 'Pending', 'Trapped', 'Demo Location', false, NULL, NULL, '22:12 IST', '22:12 IST'),
  ('SOS-202', 'Bikash Sahoo (Family of 5)', '+91-94370-11202', 'Pentakota Fishing Colony', 19.8010, 85.8390, 5, 'High', 'Need inflatable boat evacuation and dry shelter.', 'Dispatched', 'Rescuer Assigned', 'Demo Location', false, 'VOL-01 (Biswajit Rout)', 'VOL-01', '21:55 IST', '22:08 IST'),
  ('SOS-203', 'Ananya Patra', '+91-94370-11203', 'Swargadwar Sea Beach Rd', 19.7972, 85.8240, 3, 'High', 'Infant medicine & safe transport to Gopabandhu Annex.', 'Pending', 'Need Rescue', 'Demo Location', false, NULL, NULL, '22:20 IST', '22:20 IST'),
  ('SOS-204', 'Ramesh Barik', '+91-94370-11204', 'Baliapanda Ward 12', 19.7950, 85.8090, 4, 'Medium', 'Power outage & drinking water shortage.', 'Resolved', 'Rescued', 'Demo Location', false, 'VOL-03 (Debashis Kar)', 'VOL-03', '20:45 IST', '21:30 IST')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.rescuers (id, name, phone, locality, lat, lng, skills, vehicle, status, location_source, assigned_citizen_id, missions_completed, last_updated_label)
VALUES
  ('VOL-01', 'Biswajit Rout', '9861044001', 'Talabania', 19.8218, 85.8472, ARRAY['Boat Rescue', 'Swift-Water', 'First Aid'], 'Inflatable Dinghy + 4x4 Pickup', 'On Mission', 'Demo Location', 'SOS-202', 4, '22:10 IST'),
  ('VOL-02', 'Meera Parida', '9861044002', 'Grand Road', 19.8142, 85.8321, ARRAY['Medical Triage', 'First Aid', 'Coordination'], 'Two-Wheeler', 'Available', 'Demo Location', NULL, 6, '22:15 IST'),
  ('VOL-03', 'Debashis Kar', '9861044003', 'VIP Road', 19.8105, 85.8188, ARRAY['Logistics', 'Food & Water Distribution'], 'Mini Van', 'Available', 'Demo Location', NULL, 3, '22:18 IST'),
  ('VOL-04', 'Satyajit Panda', '9861044004', 'Station Road', 19.8178, 85.8392, ARRAY['Debris Clearance', 'Power Safety'], 'Utility Truck', 'Off Duty', 'Demo Location', NULL, 2, '21:40 IST')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.hazard_reports (id, title, category, severity, status, location_name, lat, lng, reported_by, reported_at_label, description)
VALUES
  ('HZ-01', 'Marine Drive Submerged near Swargadwar', 'waterlogged_street', 'critical', 'verified', 'Marine Drive (Swargadwar–Chakratirtha)', 19.7985, 85.8310, 'ODRAF Patrol (Demo)', '21:15 IST', 'Knee-to-waist deep water across 400m stretch; impassable for vehicles.'),
  ('HZ-02', 'Downed 11kV Electric Pole on Pentakota Link', 'downed_power_line', 'critical', 'verified', 'Pentakota – CT Road Link', 19.8022, 85.8425, 'Citizen Report #104 (Verified)', '21:35 IST', 'Live wires submerged in rainwater. Complete roadblock enforced.'),
  ('HZ-03', 'Flooded Culvert near Mangala Ghat', 'blocked_bridge', 'high', 'verified', 'Mangala Ghat Approach', 19.8215, 85.8275, 'Municipal Ward Officer (Demo)', '20:50 IST', 'Overflowing culvert; detour via Grand Road recommended.'),
  ('HZ-04', 'Uprooted Banyan Tree on VIP Road South', 'debris', 'medium', 'verified', 'VIP Road – Hospital Link', 19.8102, 85.8205, 'Volunteer Team Alpha', '21:50 IST', 'One lane blocked; passable for pedestrians and two-wheelers with caution.'),
  ('HZ-05', 'Ankle-deep Waterlogging at Station Square', 'waterlogged_street', 'low', 'verified', 'Puri Railway Station Frontage', 19.8172, 85.8408, 'Traffic Police (Demo)', '22:00 IST', 'Slow traffic movement; drainage pumps active.'),
  ('HZ-06', 'Submerged Transformer near Chakratirtha Lane 4', 'downed_power_line', 'high', 'pending', 'Chakratirtha Road East', 19.8068, 85.8470, 'Citizen: Subham Das', '22:18 IST', 'Water reaching transformer plinth; sparking observed earlier.'),
  ('HZ-07', 'Fallen Scaffolding Blocking Red Cross Road', 'debris', 'high', 'pending', 'Red Cross Road', 19.8118, 85.8265, 'Citizen: Priya Mishra', '22:22 IST', 'Tin sheets and bamboo blocking vehicle passage near Municipal School.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.missing_persons (id, name, mobile, last_location, lat, lng, details, status, reported_at_label, nearest_shelter_name, nearest_shelter_distance_km)
VALUES
  ('MIS-301', 'Gouranga Behera (Age 68)', '9437088101', 'Swargadwar Sea Beach Rd', 19.7965, 85.8235, 'Wearing white dhoti & blue shirt; last seen near Swargadwar Market before surge.', 'Searching', '21:45 IST', 'Puri Municipal High School Camp', '1.34')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.disaster_alerts (id, severity, title, message, area, timestamp_label, active)
VALUES
  ('ALT-01', 'critical', 'Coastal Storm Surge & Waterlogging — Swargadwar to Chakratirtha', 'High tide combined with heavy rainfall is causing 2–3 ft waterlogging along Marine Drive. Avoid coastal roads and move to inland shelters.', 'Swargadwar, Chakratirtha, Marine Drive', '22:05 IST', true),
  ('ALT-02', 'high', 'Downed 11kV Feeder Line near Pentakota Road', 'Power utility teams notified. Road segment closed for vehicles and pedestrians due to live wire hazard.', 'Pentakota Coastal Ward', '21:40 IST', true),
  ('ALT-03', 'medium', 'Musa River & Mangala Ghat Rising Water Level', 'Low-lying approaches near Mangala Ghat are experiencing slow drainage. Use Grand Road or VIP Road corridors.', 'Mangala Ghat / Atharnala', '21:10 IST', true),
  ('ALT-04', 'info', 'Talabania Relief Hub Operating at Extra Capacity', 'Additional dry rations, drinking water tankers, and 2 medical teams deployed at Talabania Indoor Stadium.', 'Talabania', '20:30 IST', true)
ON CONFLICT (id) DO NOTHING;
