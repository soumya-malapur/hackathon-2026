import { useState } from 'react';
import { Building2, Database, HardDriveDownload, MapPin, Navigation, Phone, RefreshCw, Search, WifiOff } from 'lucide-react';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';
import { haversineDistanceMeters } from '../utils/safeRouteEngine';

const STOCK_LEVELS = ['Adequate', 'Low', 'Critical'];

export default function ShelterDashboard({ mode = 'manage' }) {
  const {
    t,
    translateStatus,
    shelters,
    citizenLocation,
    updateShelterResources,
    computeAndShowRoute,
    offlineCache,
    isOfflineMode,
    cacheDirectoryOffline,
    emergencyContacts,
  } = useBachaavBuddy();

  const [cacheMessage, setCacheMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOpenOnly, setFilterOpenOnly] = useState(false);

  const handleCacheNow = () => {
    const res = cacheDirectoryOffline();
    if (res.success) {
      setCacheMessage(`${t.shelter.lastCached}: ${shelters.length} ${t.shelter.sheltersStored}`);
    } else {
      setCacheMessage(`${t.shelter.errorPrefix}: ${res.error}`);
    }
  };

  const baseShelters = isOfflineMode && offlineCache ? offlineCache.shelters : shelters;
  const displayedShelters = baseShelters
    .filter((s) => {
      if (filterOpenOnly && (s.status === 'Full' || s.occupancy >= s.capacity)) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.trim().toLowerCase();
      return s.name.toLowerCase().includes(q) || s.area.toLowerCase().includes(q);
    })
    .map((s) => ({
      ...s,
      distanceMeters: haversineDistanceMeters(citizenLocation.lat, citizenLocation.lng, s.lat, s.lng),
    }))
    .sort((a, b) => (mode === 'find' ? a.distanceMeters - b.distanceMeters : 0));

  return (
    <div className="list-stack" style={{ gap: 20 }}>
      {/* Find a Shelter Search & Filter Bar */}
      {mode === 'find' && (
        <section className="card" style={{ borderLeft: '4px solid #059669' }}>
          <div className="card-header" style={{ marginBottom: 10 }}>
            <div>
              <h2 className="card-title">
                <Search size={20} color="#059669" /> {t.shelter.findTitle}
              </h2>
              <p style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>{t.shelter.findSub}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="form-control"
              style={{ flex: 1, minWidth: 220 }}
              placeholder={t.shelter.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button
              type="button"
              className={`btn btn-sm ${!filterOpenOnly ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilterOpenOnly(false)}
            >
              {t.shelter.filterAll}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterOpenOnly ? 'btn-success' : 'btn-outline'}`}
              onClick={() => setFilterOpenOnly(true)}
            >
              {t.shelter.filterOpen}
            </button>
          </div>
        </section>
      )}

      {/* Offline Caching Banner & Controls */}
      <section className="card" style={{ borderLeft: '4px solid #f97316' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
          <div>
            <h2 className="card-title">
              <Database size={20} color="#f97316" /> {t.shelter.cacheTitle}
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#475569', marginTop: 4 }}>
              {t.shelter.cacheDesc}
            </p>
            {offlineCache && (
              <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600, marginTop: 6 }}>
                {t.shelter.lastCached}: {offlineCache.cachedAt} ({offlineCache.shelters.length} {t.shelter.sheltersStored})
              </div>
            )}
          </div>

          <button type="button" className="btn btn-orange btn-lg-touch" onClick={handleCacheNow}>
            <HardDriveDownload size={16} /> {t.shelter.cacheBtn}
          </button>
        </div>

        {cacheMessage && (
          <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#d1fae5', color: '#065f46', fontSize: '0.84rem' }}>
            {cacheMessage}
          </div>
        )}

        {isOfflineMode && (
          <div
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 8,
              background: '#ffedd5',
              color: '#9a3412',
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <WifiOff size={16} /> {t.shelter.offlineNotice}
          </div>
        )}
      </section>

      {/* Shelter Resource Console Grid */}
      {displayedShelters.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>
          {t.shelter.noSheltersMatch}
        </div>
      ) : (
      <div className="grid-2">
        {displayedShelters.map((shelter) => {
          const pct = Math.min(100, Math.round((shelter.occupancy / shelter.capacity) * 100));
          const barColor = pct >= 95 ? '#dc2626' : pct >= 80 ? '#f97316' : '#059669';

          return (
            <div key={shelter.id} className="card">
              <div className="card-header" style={{ marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>{shelter.id} • {shelter.area}</div>
                  <h3 className="card-title" style={{ marginTop: 2 }}>
                    <Building2 size={18} color="#0b1f3a" /> {shelter.name}
                  </h3>
                </div>
                <StatusBadge status={shelter.status} />
              </div>

              {/* Capacity Bar */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 5 }}>
                  <span>
                    {t.shelter.occupancy}: <strong>{shelter.occupancy}</strong> / {shelter.capacity} {t.shelter.beds}
                  </span>
                  <span style={{ fontWeight: 700, color: barColor }}>{pct}% {t.shelter.fullLabel}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
                </div>

                {!isOfflineMode && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{t.shelter.adjustOccupancy}:</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateShelterResources(shelter.id, { occupancy: Math.max(0, shelter.occupancy - 10) })}
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateShelterResources(shelter.id, { occupancy: Math.min(shelter.capacity, shelter.occupancy + 10) })}
                    >
                      +10
                    </button>
                  </div>
                )}
              </div>

              {/* Food, Water, Medical Stock Controls */}
              <div className="grid-3" style={{ gap: 10, marginBottom: 12 }}>
                {[
                  { key: 'foodStock', label: t.shelter.foodStock },
                  { key: 'waterStock', label: t.shelter.waterStock },
                  { key: 'medicalStock', label: t.shelter.medicalStock },
                ].map((item) => (
                  <div key={item.key} style={{ background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 4 }}>{item.label}</div>
                    {isOfflineMode ? (
                      <StatusBadge status={shelter[item.key]} />
                    ) : (
                      <select
                        className="form-control"
                        style={{ width: '100%', padding: '5px 8px', fontSize: '0.8rem' }}
                        value={shelter[item.key]}
                        onChange={(e) => updateShelterResources(shelter.id, { [item.key]: e.target.value })}
                      >
                        {STOCK_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {translateStatus(lvl)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>

                <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span>{t.shelter.inCharge}: {shelter.officer}</span>
                <span>
                  <Phone size={12} style={{ verticalAlign: 'middle' }} /> {shelter.phone}
                </span>
              </div>
              {mode === 'find' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#059669' }}>
                    <MapPin size={13} style={{ verticalAlign: 'middle' }} />{' '}
                    {shelter.distanceMeters < 1000
                      ? `${Math.round(shelter.distanceMeters)} m`
                      : `${(shelter.distanceMeters / 1000).toFixed(2)} km`}{' '}
                    {t.rescuer.away}
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href={`tel:${shelter.phone.replace(/[^0-9+]/g, '')}`}
                      className="btn btn-outline btn-sm"
                      style={{ textDecoration: 'none' }}
                    >
                      <Phone size={14} /> {t.shelter.callShelter}
                    </a>
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      onClick={() =>
                        computeAndShowRoute({
                          originLat: citizenLocation.lat,
                          originLng: citizenLocation.lng,
                          originName: citizenLocation.name,
                          travelMode: 'pedestrian',
                          navigateToMap: true,
                        })
                      }
                    >
                      <Navigation size={14} /> {t.shelter.routeAction}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* Cached Emergency Contacts */}
      <section className="card">
        <div className="card-header">
          <h3 className="card-title">
            <RefreshCw size={18} color="#0b1f3a" /> {t.shelter.contactsTitle}
          </h3>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t.shelter.agency}</th>
                <th>{t.shelter.category}</th>
                <th>{t.shelter.helpline}</th>
              </tr>
            </thead>
            <tbody>
              {(isOfflineMode && offlineCache ? offlineCache.emergencyContacts : emergencyContacts).map((c) => (
                <tr key={c.name}>
                  <td><strong>{(c.key && t.contacts?.[c.key]) || c.name}</strong></td>
                  <td><StatusBadge status={c.type} /></td>
                  <td><strong>{c.number}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
