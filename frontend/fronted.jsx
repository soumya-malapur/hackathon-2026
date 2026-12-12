import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Popup, Circle, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { recommendGlobalShelters } from "../utils/safeRouting";

function ChangeView({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 14);
  }, [center, map]);
  return null;
}

function MapClickHandler({ mode, setUserLoc, setHazards, setShelters }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      if (mode === "user") {
        setUserLoc({ lat, lng });
      } else if (mode === "flood") {
        setHazards((prev) => [
          ...prev,
          { id: Date.now(), lat, lng, radius: 300, status: "verified" }
        ]);
      } else if (mode === "shelter") {
        setShelters((prev) => [
          ...prev,
          { id: Date.now(), name: `Relief Shelter #${prev.length + 1}`, lat, lng, capacity: 150, occupied: 30 }
        ]);
      }
    }
  });
  return null;
}

export default function SafeRouteMap() {
  const [searchQuery, setSearchQuery] = useState("");
  const [mapCenter, setMapCenter] = useState([15.3524, 75.1376]);
  const [userLoc, setUserLoc] = useState({ lat: 15.3524, lng: 75.1376 });
  const [clickMode, setClickMode] = useState("user");
  const [hazards, setHazards] = useState([]);
  const [shelters, setShelters] = useState([
    { id: 1, name: "KLE Tech Relief Center", lat: 15.3692, lng: 75.1215, capacity: 200, occupied: 80 },
    { id: 2, name: "Nehru Stadium Shelter", lat: 15.3485, lng: 75.1455, capacity: 150, occupied: 45 }
  ]);
  const [bestShelter, setBestShelter] = useState(null);

  const handleGlobalSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const base = "https://photon." + "komoot.io/api/?q=";
      const url = base + encodeURIComponent(searchQuery) + "&bbox=68.1,6.5,97.4,35.7&limit=1";
      const res = await fetch(url);
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].geometry.coordinates;
        const cityName = data.features[0].properties.name || searchQuery;
        setMapCenter([lat, lng]);
        setUserLoc({ lat, lng });
        setShelters([
          { id: Date.now() + 1, name: `${cityName} North Shelter`, lat: lat + 0.015, lng: lng + 0.012, capacity: 200, occupied: 50 },
          { id: Date.now() + 2, name: `${cityName} South Shelter`, lat: lat - 0.014, lng: lng - 0.011, capacity: 180, occupied: 30 }
        ]);
        setHazards([]);
      } else {
        alert("City not found in India. Try searching an Indian city like Bengaluru or Mumbai.");
      }
    } catch (err) {
      console.error("Search error:", err);
      alert("Could not search city. Check your internet connection.");
    }
  };
  useEffect(() => {
    let active = true;
    recommendGlobalShelters(userLoc, shelters, hazards).then((ranked) => {
      if (active) setBestShelter(ranked[0] || null);
    });
    return () => {
      active = false;
    };
  }, [userLoc, shelters, hazards]);

  return (
    <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
      <h2>FloodGuard Global Safe-Route Navigator</h2>

      <form onSubmit={handleGlobalSearch} style={{ display: "flex", gap: "8px" }}>
        <input
          type="text"
          placeholder="Search any city in the world (e.g., Hubballi, Mumbai, Tokyo, London)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "1px solid #ccc" }}
        />
        <button type="submit" style={{ padding: "8px 16px", background: "#111827", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>
          Go to City
        </button>
      </form>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button onClick={() => setClickMode("user")} style={{ padding: "8px 12px", background: clickMode === "user" ? "#2563eb" : "#e5e7eb", color: clickMode === "user" ? "white" : "black", border: "none", borderRadius: "6px", cursor: "pointer" }}>
          Click Map: Set My Location
        </button>
        <button onClick={() => setClickMode("flood")} style={{ padding: "8px 12px", background: clickMode === "flood" ? "#dc2626" : "#e5e7eb", color: clickMode === "flood" ? "white" : "black", border: "none", borderRadius: "6px", cursor: "pointer" }}>
          Click Map: Report Verified Flood
        </button>
        <button onClick={() => setClickMode("shelter")} style={{ padding: "8px 12px", background: clickMode === "shelter" ? "#059669" : "#e5e7eb", color: clickMode === "shelter" ? "white" : "black", border: "none", borderRadius: "6px", cursor: "pointer" }}>
          Click Map: Add Shelter
        </button>
        {hazards.length > 0 && (
          <button onClick={() => setHazards([])} style={{ padding: "8px 12px", background: "#f59e0b", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>
            Clear All Floods ({hazards.length})
          </button>
        )}
      </div>

      {bestShelter && (
        <div style={{ padding: "12px", background: bestShelter.route.isFlooded ? "#fef2f2" : "#ecfdf5", border: `1px solid ${bestShelter.route.isFlooded ? "#ef4444" : "#10b981"}`, borderRadius: "8px" }}>
          <strong>Best Shelter:</strong> {bestShelter.name} |{" "}
          <strong>Distance:</strong> {bestShelter.route.distanceKm} km |{" "}
          <strong>Open Beds:</strong> {bestShelter.availableBeds} |{" "}
          <strong>Status:</strong> {bestShelter.route.isFlooded ? "Warning: All routes partially flooded" : "100% Flood-Free Safe Route"}
        </div>
      )}

      <MapContainer center={mapCenter} zoom={14} style={{ height: "460px", width: "100%", borderRadius: "8px" }}>
        <ChangeView center={mapCenter} />
        <MapClickHandler mode={clickMode} setUserLoc={setUserLoc} setHazards={setHazards} setShelters={setShelters} />
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <Marker position={[userLoc.lat, userLoc.lng]}>
          <Popup><strong>Your Location</strong></Popup>
        </Marker>

        {shelters.map((s) => (
          <Marker key={s.id} position={[s.lat, s.lng]}>
            <Popup>
              <strong>{s.name}</strong><br />
              Available Beds: {s.capacity - s.occupied} / {s.capacity}
            </Popup>
          </Marker>
        ))}

        {hazards.map((h) => (
          <Circle key={h.id} center={[h.lat, h.lng]} radius={h.radius} pathOptions={{ color: "red", fillColor: "red", fillOpacity: 0.4 }} />
        ))}

        {bestShelter && bestShelter.route.path.length > 0 && (
          <Polyline positions={bestShelter.route.path} color={bestShelter.route.isFlooded ? "orange" : "#16a34a"} weight={6} />
        )}
      </MapContainer>
    </div>
  );
}