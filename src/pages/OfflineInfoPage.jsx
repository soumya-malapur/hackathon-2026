import { Building2, HardDriveDownload, Phone, WifiOff } from 'lucide-react';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';

export default function OfflineInfoPage() {
  const { t, isOfflineMode, offlineCache, cacheDirectoryOffline, emergencyContacts, shelters } = useBachaavBuddy();
  const cachedShelters = offlineCache?.shelters || shelters;
  const cachedContacts = offlineCache?.emergencyContacts || emergencyContacts;

  return (
    <div className="list-stack" style={{ gap: 20 }}>
      <section className="card" style={{ borderLeft: `4px solid ${isOfflineMode ? '#dc2626' : '#059669'}` }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h2 className="card-title">
              <WifiOff size={20} color={isOfflineMode ? '#dc2626' : '#059669'} />{' '}
              {isOfflineMode ? t.offlinePage.titleActive : t.offlinePage.titleReady}
            </h2>
            <p style={{ fontSize: '0.86rem', color: '#334155', marginTop: 4 }}>{t.offlinePage.desc}</p>
            <p style={{ fontSize: '0.82rem', color: '#475569', marginTop: 4 }}>{t.offlinePage.honestNotice}</p>
            {offlineCache && (
              <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 600, marginTop: 6 }}>
                {t.shelter.lastCached}: {offlineCache.cachedAt} ({offlineCache.shelters.length} {t.shelter.sheltersStored})
              </div>
            )}
          </div>
          <button type="button" className="btn btn-orange btn-lg-touch" onClick={cacheDirectoryOffline}>
            <HardDriveDownload size={18} /> {t.shelter.cacheBtn}
          </button>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Building2 size={18} color="#059669" /> {t.offlinePage.cachedSheltersTitle} ({cachedShelters.length})
            </h3>
          </div>
          <div className="list-stack">
            {cachedShelters.map((s) => (
              <div key={s.id} className="list-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{s.name}</strong>
                  <StatusBadge status={s.status} />
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                  {s.area} • {s.capacity - s.occupancy} {t.shelter.bedsFree} • {s.phone}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Phone size={18} color="#dc2626" /> {t.offlinePage.cachedContactsTitle}
            </h3>
          </div>
          <div className="list-stack">
            {cachedContacts.map((c) => (
              <div key={c.name} className="list-item" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{(c.key && t.contacts?.[c.key]) || c.name}</strong>
                  <div style={{ fontSize: '0.82rem', color: '#475569' }}>{c.number}</div>
                </div>
                <a href={`tel:${c.number.split('/')[0].replace(/[^0-9+]/g, '')}`} className="btn btn-danger btn-sm" style={{ textDecoration: 'none' }}>
                  {t.call.callNow}
                </a>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
