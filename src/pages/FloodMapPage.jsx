import { useEffect, useState } from 'react';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { AlertTriangle, Compass, Layers, MapPin, Minus, Navigation, Plus, Search, ShieldCheck } from 'lucide-react';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';
import { PURI_CENTER } from '../data/puriDemoData';
import { PURI_EDGES, PURI_NODES } from '../data/puriRoadNetwork';

function MapController({ center, zoomCommand }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.flyTo([center.lat, center.lng], center.zoom || 14, { duration: 0.7 });
    }
  }, [center, map]);

  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.type === 'in') map.zoomIn();
    if (zoomCommand.type === 'out') map.zoomOut();
  }, [zoomCommand, map]);

  return null;
}

function MapClickPicker({ onPickLocation }) {
  useMapEvents({
    click(e) {
      onPickLocation(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function FloodMapPage({ mode = 'map' }) {
  const {
    t,
    translateStatus,
    translateLocationSource,
    shelters,
    safeZones,
    floodZones,
    hazards,
    sosRequests,
    volunteers,
    missingCitizens,
    routeOrigin,
    activeRoute,
    computeAndShowRoute,
  } = useBachaavBuddy();

  const [mapCenter, setMapCenter] = useState({ lat: PURI_CENTER[0], lng: PURI_CENTER[1], zoom: 14 });
  const [zoomCommand, setZoomCommand] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');
  const [selectedFeature, setSelectedFeature] = useState(null);

  const [selectedNodeId, setSelectedNodeId] = useState('N_SWARGADWAR');
  const [travelMode, setTravelMode] = useState(routeOrigin?.travelMode || 'pedestrian');
  const [customOrigin, setCustomOrigin] = useState(null);

  const [layers, setLayers] = useState({
    citizens: true,
    rescuers: true,
    shelters: true,
    missingPersons: true,
    floodZones: true,
    safeZones: true,
    hazards: true,
    roadGraph: false,
  });

  useEffect(() => {
    if (!activeRoute) {
      const start = PURI_NODES.find((n) => n.id === 'N_SWARGADWAR') || PURI_NODES[0];
      computeAndShowRoute({
        originLat: start.lat,
        originLng: start.lng,
        originName: start.name,
        travelMode: 'pedestrian',
        navigateToMap: false,
      });
    }
  }, []);

  const nodeMap = new Map(PURI_NODES.map((n) => [n.id, n]));
  const verifiedHazards = hazards.filter((h) => h.status === 'verified');
  const activeSosCitizens = sosRequests.filter((s) => s.trackingStatus !== 'Rescued' && s.status !== 'Resolved');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchError('');
    const localMatches = PURI_NODES.filter((n) =>
      n.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );
    if (localMatches.length > 0) {
      setSearchResults(localMatches.map((n) => ({ name: `${n.name}, Puri`, lat: n.lat, lng: n.lng })));
      return;
    }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(
          `${searchQuery.trim()}, Puri, Odisha, India`
        )}`
      );
      const data = await res.json();
      if (!data.length) {
        setSearchError(t.map.searchNotFound);
      }
      setSearchResults(data.map((r) => ({ name: r.display_name, lat: parseFloat(r.lat), lng: parseFloat(r.lon) })));
    } catch {
      setSearchError(t.map.searchOffline);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(t.map.gpsUnsupported);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus(t.map.gpsCentered);
        setMapCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude, zoom: 15 });
      },
      () => {
        setGpsStatus(t.map.gpsDenied);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleCalculate = () => {
    if (customOrigin) {
      computeAndShowRoute({
        originLat: customOrigin.lat,
        originLng: customOrigin.lng,
        originName: `${t.map.customPin} (${customOrigin.lat.toFixed(4)}, ${customOrigin.lng.toFixed(4)})`,
        travelMode,
        navigateToMap: false,
      });
      return;
    }
    const node = PURI_NODES.find((n) => n.id === selectedNodeId) || PURI_NODES[0];
    computeAndShowRoute({
      originLat: node.lat,
      originLng: node.lng,
      originName: node.name,
      travelMode,
      navigateToMap: false,
    });
  };

  return (
    <div className="map-layout">
      <aside className="list-stack">
        {/* Search & Map Navigation */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Search size={18} color="#0b1f3a" /> {t.map.navTitle}
            </h2>
          </div>

          <div className="list-stack" style={{ gap: 10 }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: 6 }}>
              <input
                className="form-control"
                style={{ flex: 1 }}
                placeholder={t.map.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Search size={15} />
              </button>
            </form>

            {searchError && <div style={{ fontSize: '0.8rem', color: '#dc2626' }}>{searchError}</div>}
            {searchResults.length > 0 && (
              <div className="list-stack" style={{ gap: 6, maxHeight: 120, overflowY: 'auto' }}>
                {searchResults.map((r, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                    onClick={() => {
                      setMapCenter({ lat: r.lat, lng: r.lng, zoom: 15 });
                      setSearchResults([]);
                    }}
                  >
                    <MapPin size={13} /> {r.name.slice(0, 50)}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setMapCenter({ lat: PURI_CENTER[0], lng: PURI_CENTER[1], zoom: 14 })}
              >
                {t.map.centerPuri}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleUseCurrentGps}>
                <Compass size={14} /> {t.map.myGps}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setZoomCommand({ type: 'in', ts: Date.now() })}>
                <Plus size={14} />
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setZoomCommand({ type: 'out', ts: Date.now() })}>
                <Minus size={14} />
              </button>
            </div>
            {gpsStatus && <div style={{ fontSize: '0.78rem', color: '#475569' }}>{gpsStatus}</div>}
          </div>
        </section>

        {/* Detailed Selected Marker Card */}
        {selectedFeature && (
          <section className="card" style={{ borderLeft: '4px solid #f97316' }}>
            <div className="card-header" style={{ marginBottom: 8 }}>
              <h3 className="card-title">{selectedFeature.title}</h3>
              {selectedFeature.badge && <StatusBadge status={selectedFeature.badge} />}
            </div>
            <p style={{ fontSize: '0.84rem', color: '#334155', marginBottom: 6 }}>{selectedFeature.details}</p>
            {selectedFeature.extra && (
              <div style={{ fontSize: '0.78rem', color: '#475569' }}>{selectedFeature.extra}</div>
            )}
          </section>
        )}

        {/* SafeRoute Calculator */}
        <section className="card" style={mode === 'route' ? { borderLeft: '4px solid #0f766e' } : undefined}>
          <div className="card-header">
            <h2 className="card-title">
              <Navigation size={18} color="#f97316" /> {t.map.routeTitle}
            </h2>
          </div>
          {mode === 'route' && (
            <p style={{ fontSize: '0.8rem', color: '#475569', marginBottom: 10 }}>{t.map.routeNavSub}</p>
          )}

          <div className="list-stack" style={{ gap: 10 }}>
            <div className="form-group">
              <label className="form-label">{t.map.startLabel}</label>
              <select
                className="form-control"
                value={selectedNodeId}
                onChange={(e) => {
                  setCustomOrigin(null);
                  setSelectedNodeId(e.target.value);
                }}
              >
                {PURI_NODES.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">{t.shelter.travelMode}</label>
              <select
                className="form-control"
                value={travelMode}
                onChange={(e) => setTravelMode(e.target.value)}
              >
                <option value="pedestrian">{t.shelter.pedestrian}</option>
                <option value="vehicle">{t.shelter.vehicle}</option>
              </select>
            </div>

            <button type="button" className="btn btn-orange" onClick={handleCalculate}>
              <Navigation size={16} /> {t.map.computeBtn}
            </button>
          </div>

          {activeRoute && activeRoute.status !== 'no_route' && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
              <div>
                <strong>{t.map.to}:</strong> {activeRoute.targetShelter.name}
              </div>
              <div>
                {t.map.distance}: <strong>{activeRoute.totalDistanceKm} km</strong> • {t.map.estTime}{' '}
                <strong>{activeRoute.estimatedMinutes} {t.map.min}</strong>
              </div>
              <div style={{ color: '#059669', fontWeight: 600, marginTop: 4 }}>
                <ShieldCheck size={14} style={{ verticalAlign: 'middle' }} />{' '}
                {activeRoute.targetShelter.capacity - activeRoute.targetShelter.occupancy} {t.shelter.bedsFree}
              </div>
              {activeRoute.avoidedHazards.length > 0 && (
                <div style={{ marginTop: 6, color: '#9a3412', fontSize: '0.78rem' }}>
                  <AlertTriangle size={13} style={{ verticalAlign: 'middle' }} /> {t.map.avoidedPrefix}{' '}
                  {activeRoute.avoidedHazards.length} {t.map.hazardWord}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Filters & Map Legend */}
        <section className="card">
          <div className="card-header" style={{ marginBottom: 10 }}>
            <h3 className="card-title">
              <Layers size={18} color="#0b1f3a" /> {t.map.layersTitle}
            </h3>
          </div>
          <div className="list-stack" style={{ gap: 8, fontSize: '0.82rem' }}>
            {[
              { key: 'citizens', label: t.map.legendCitizens, color: '#dc2626' },
              { key: 'rescuers', label: t.map.legendRescuers, color: '#2563eb' },
              { key: 'shelters', label: t.map.legendShelters, color: '#059669' },
              { key: 'missingPersons', label: t.map.legendMissing, color: '#7c3aed' },
              { key: 'floodZones', label: t.map.legendFlood, color: '#ef4444' },
              { key: 'hazards', label: t.map.legendHazards, color: '#f59e0b' },
              { key: 'roadGraph', label: t.map.legendRoads, color: '#64748b' },
            ].map((item) => (
              <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={layers[item.key]}
                  onChange={(e) => setLayers((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                />
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: item.color,
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </section>
      </aside>

      <div className="leaflet-container-box">
        <MapContainer center={PURI_CENTER} zoom={14} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={mapCenter} zoomCommand={zoomCommand} />
          <MapClickPicker
            onPickLocation={(lat, lng) => {
              setCustomOrigin({ lat, lng });
              computeAndShowRoute({
                originLat: lat,
                originLng: lng,
                originName: `${t.map.customPin} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                travelMode,
                navigateToMap: false,
              });
            }}
          />

          {layers.roadGraph &&
            PURI_EDGES.map((edge) => {
              const a = nodeMap.get(edge.from);
              const b = nodeMap.get(edge.to);
              if (!a || !b) return null;
              return (
                <Polyline
                  key={edge.id}
                  positions={[[a.lat, a.lng], [b.lat, b.lng]]}
                  pathOptions={{ color: '#64748b', weight: 2, dashArray: '4 4', opacity: 0.6 }}
                />
              );
            })}

          {layers.safeZones &&
            safeZones.map((sz) => (
              <Circle
                key={sz.id}
                center={[sz.lat, sz.lng]}
                radius={sz.radius}
                pathOptions={{ color: '#059669', fillColor: '#10b981', fillOpacity: 0.14, dashArray: '6 4' }}
              >
                <Popup><strong>{t.map.popupSafeZone}: {sz.name}</strong></Popup>
              </Circle>
            ))}

          {layers.floodZones &&
            floodZones.map((fz) => (
              <Circle
                key={fz.id}
                center={[fz.lat, fz.lng]}
                radius={fz.radius}
                pathOptions={{
                  color: fz.risk === 'critical' ? '#dc2626' : '#ea580c',
                  fillColor: fz.risk === 'critical' ? '#ef4444' : '#f97316',
                  fillOpacity: 0.25,
                }}
                eventHandlers={{
                  click: () =>
                    setSelectedFeature({
                      title: fz.name,
                      badge: fz.risk,
                      details: fz.description,
                      extra: `${t.map.depthLabel}: ${fz.depthEstimate} • ${t.map.sourceDemo}`,
                    }),
                }}
              >
                <Popup>
                  <strong>{fz.name}</strong>
                  <div>{fz.description}</div>
                </Popup>
              </Circle>
            ))}

          {activeRoute?.pathCoordinates?.length > 1 && (
            <Polyline positions={activeRoute.pathCoordinates} pathOptions={{ color: '#0f766e', weight: 6, opacity: 0.9 }} />
          )}

          {/* Green: Relief Shelters */}
          {layers.shelters &&
            shelters.map((sh) => (
              <CircleMarker
                key={sh.id}
                center={[sh.lat, sh.lng]}
                radius={11}
                pathOptions={{ color: '#ffffff', weight: 2.5, fillColor: '#059669', fillOpacity: 0.95 }}
                eventHandlers={{
                  click: () =>
                    setSelectedFeature({
                      title: sh.name,
                      badge: sh.status,
                      details: `${sh.area} • ${sh.capacity - sh.occupancy} ${t.shelter.bedsFree}`,
                      extra: `${t.map.foodShort}: ${translateStatus(sh.foodStock)} | ${t.map.waterShort}: ${translateStatus(sh.waterStock)} | ${t.map.medShort}: ${translateStatus(sh.medicalStock)} • ${sh.phone} (${t.map.demoTag})`,
                    }),
                }}
              >
                <Popup>
                  <strong>{t.map.popupShelter}: {sh.name}</strong>
                  <div>{sh.capacity - sh.occupancy} {t.shelter.bedsFree}</div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Red / Orange: Citizens Requiring Rescue */}
          {layers.citizens &&
            activeSosCitizens.map((sos) => {
              const isImmediateDanger = sos.trackingStatus === 'Trapped' || sos.urgency === 'Critical';
              return (
                <CircleMarker
                  key={sos.id}
                  center={[sos.lat, sos.lng]}
                  radius={11}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 2.5,
                    fillColor: isImmediateDanger ? '#dc2626' : '#f97316',
                    fillOpacity: 0.95,
                  }}
                  eventHandlers={{
                    click: () =>
                      setSelectedFeature({
                        title: `${sos.id}: ${sos.citizenName} (${sos.peopleCount} ${t.siren.peopleShort})`,
                        badge: sos.trackingStatus || sos.status,
                        details: sos.need,
                        extra: `${sos.location} • ${t.tracking.sourceLabel}: ${translateLocationSource(sos.locationSource || 'Demo Location')} • ${t.map.updatedLabel}: ${sos.lastUpdated || sos.timestamp}`,
                      }),
                  }}
                >
                  <Popup>
                    <strong>{isImmediateDanger ? t.map.popupImmediateDanger : t.map.popupAwaitingRescue}: {sos.citizenName}</strong>
                    <div>{t.map.statusLabel}: {translateStatus(sos.trackingStatus)} • {translateLocationSource(sos.locationSource || 'Demo Location')}</div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Blue: Available & Assigned Rescuers */}
          {layers.rescuers &&
            volunteers.map((v) => (
              <CircleMarker
                key={v.id}
                center={[v.lat, v.lng]}
                radius={10}
                pathOptions={{
                  color: v.status === 'On Mission' ? '#fde047' : '#ffffff',
                  weight: 2.5,
                  fillColor: '#2563eb',
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: () =>
                    setSelectedFeature({
                      title: `${t.map.rescuerPrefix}: ${v.name} (${v.id})`,
                      badge: v.status,
                      details: `${v.vehicle} • ${t.map.skillsLabel}: ${v.skills.join(', ')}`,
                      extra: `${t.tracking.sourceLabel}: ${translateLocationSource(v.locationSource || 'Demo Location')} • ${t.map.updatedLabel}: ${v.lastUpdated || t.map.recentLabel}`,
                    }),
                }}
              >
                <Popup>
                  <strong>{t.map.popupRescuer}: {v.name}</strong> ({translateStatus(v.status)})
                  <div>{t.tracking.sourceLabel}: {translateLocationSource(v.locationSource || 'Demo Location')}</div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Purple: Missing-Person Last-Known Locations */}
          {layers.missingPersons &&
            missingCitizens.map((m) => (
              <CircleMarker
                key={m.id}
                center={[m.lat, m.lng]}
                radius={10}
                pathOptions={{ color: '#ffffff', weight: 2.5, fillColor: '#7c3aed', fillOpacity: 0.95 }}
                eventHandlers={{
                  click: () =>
                    setSelectedFeature({
                      title: `${t.map.missingPrefix}: ${m.name} (${m.id})`,
                      badge: m.status,
                      details: m.details,
                      extra: `${t.missing.lastSeen}: ${m.lastLocation} • ${t.missing.nearestShelterDist}: ${m.nearestShelterDistanceKm} km (${t.map.demoTag})`,
                    }),
                }}
              >
                <Popup>
                  <strong>{t.map.popupMissing}: {m.name}</strong>
                  <div>{t.missing.lastSeen}: {m.lastLocation} • {t.map.statusLabel}: {translateStatus(m.status)}</div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Verified Road Hazards */}
          {layers.hazards &&
            verifiedHazards.map((hz) => (
              <CircleMarker
                key={hz.id}
                center={[hz.lat, hz.lng]}
                radius={8}
                pathOptions={{ color: '#0f172a', weight: 2, fillColor: '#f59e0b', fillOpacity: 0.95 }}
                eventHandlers={{
                  click: () =>
                    setSelectedFeature({
                      title: hz.title,
                      badge: hz.severity,
                      details: hz.description,
                      extra: `${hz.locationName} • ${hz.reportedAt}`,
                    }),
                }}
              >
                <Popup>
                  <strong>{t.map.popupHazard}: {hz.title}</strong>
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>
      </div>
    </div>
  );
}
