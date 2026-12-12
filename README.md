# Bachaav Buddy – Together We Stay Safe.

Disaster Relief Shelter Coordination & Flood SafeRoute Navigator built with **React + Vite + JavaScript** and **Leaflet + OpenStreetMap** for **Puri, Odisha, India** (Bay of Bengal coastal region).

> **Demonstration Notice:** All shelter capacities, hazard reports, SOS requests, and flood zones in this frontend prototype are realistic demonstration data for Puri, Odisha and do **not** represent live government, IMD, or OSDMA data feeds.

## Key Features Implemented

1. **Home Dashboard**: Current disaster status overview, emergency alert summary, live key metrics, and quick access to all modules.
2. **Citizen Dashboard**: One-tap Emergency SOS dispatch, nearest open shelter finder, hazard-aware safe evacuation route launcher, family safety check-in tracker, and citizen hazard reporting.
3. **Volunteer Dashboard**: Volunteer registration, duty availability toggle (`Available`, `On Mission`, `Off Duty`), and rescue request acceptance/resolution.
4. **Shelter Resource Console & Offline Caching**: Real-time shelter bed occupancy, food/water/medical stock controls, and `localStorage` caching of the shelter directory and emergency contacts for offline access.
5. **Interactive Crisis Map & Hazard-Aware SafeRoute**: Leaflet + OpenStreetMap centered on Puri (`19.8135° N, 85.8312° E`) with shelters, elevated safe zones, flood-risk areas, severity-tagged road hazards, and a Dijkstra-based SafeRoute engine that avoids confirmed `high`/`critical` road hazards and routes to the nearest open shelter with available capacity.
6. **Admin Command Dashboard**: Citizen hazard verification queue (verifying a hazard dynamically updates map markers and SafeRoute weights), SOS assignment, volunteer activity, shelter overview, and disaster alert publisher.

## Project Structure

```text
src/
├── components/
│   ├── Common/          # StatCard, StatusBadge
│   └── Layout/          # Sidebar, Header
├── context/             # BachaavBuddyContext (global state & actions)
├── data/                # puriDemoData.js, puriRoadNetwork.js
├── pages/               # Home, Citizen, Volunteer, Shelter, FloodMap, Admin
├── services/            # apiClient.js (future backend), offlineCache.js
├── utils/               # safeRouteEngine.js (hazard-aware Dijkstra routing)
├── App.jsx
├── main.jsx
└── index.css
```

## Getting Started

```bash
npm install
npm run dev
```

## Future Backend Integration

1. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` and `VITE_USE_DEMO_DATA=false`.
2. Implement matching REST endpoints in `src/services/apiClient.js` for `/shelters`, `/hazards`, `/sos`, `/volunteers`, and `/alerts`.
