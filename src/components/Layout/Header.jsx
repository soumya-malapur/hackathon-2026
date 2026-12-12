import { AlertTriangle, BellRing, Menu, Siren, Volume2, VolumeX, Wifi, WifiOff, X } from 'lucide-react';
import { useBachaavBuddy } from '../../context/BachaavBuddyContext';
import { LANGUAGES } from '../../i18n/translations';

export default function Header({ onOpenMobileMenu }) {
  const {
    activeSection,
    setActiveSection,
    isOfflineMode,
    setIsOfflineMode,
    offlineCache,
    language,
    setLanguage,
    t,
    soundEnabled,
    toggleSound,
    activeEmergencyAlert,
    acknowledgeEmergencyAlert,
    floodWarnings,
    dismissFloodWarning,
  } = useBachaavBuddy();

  const SECTION_TITLES = {
    home: t.nav.home,
    map: t.nav.map,
    route: t.nav.routeNav,
    report: t.nav.reportDanger,
    shelters: t.nav.findPlace,
    shelter: t.nav.shelter,
    alerts: t.nav.alerts,
    offline: t.nav.offlineInfo,
    citizen: t.nav.citizen,
    volunteer: t.nav.volunteer,
    admin: t.nav.admin,
  };

  const activeFloodWarnings = floodWarnings.filter((w) => w.active);

  return (
    <>
      <div className="demo-banner">
        <AlertTriangle size={15} style={{ flexShrink: 0 }} />
        <span>{t.demoDisclaimer}</span>
      </div>

      {/* Visual & Audible Emergency SOS Siren Banner */}
      {activeEmergencyAlert && (
        <div className="siren-alert-banner" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Siren size={26} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>
                {t.appTitle} • {t.siren.incomingTitle} — {activeEmergencyAlert.id}
              </div>
              <div style={{ fontSize: '0.84rem' }}>
                <strong>{activeEmergencyAlert.citizenName}</strong> • {activeEmergencyAlert.location} (
                {activeEmergencyAlert.peopleCount} {t.siren.peopleShort}) — {activeEmergencyAlert.need}
              </div>
              {!soundEnabled && (
                <div style={{ fontSize: '0.76rem', color: '#fef08a', marginTop: 2 }}>
                  {t.siren.soundDisabledNote}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#ffffff', color: '#991b1b', fontWeight: 700 }}
              onClick={() => setActiveSection('volunteer')}
            >
              {t.nav.volunteer}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#0b1f3a', color: '#ffffff', fontWeight: 700 }}
              onClick={acknowledgeEmergencyAlert}
            >
              {t.siren.acknowledge}
            </button>
          </div>
        </div>
      )}

      {/* Flood Approaching Warning Banner */}
      {activeFloodWarnings.map((fw) => (
        <div key={fw.id} className="flood-warning-banner" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BellRing size={20} />
            <div>
              <strong style={{ fontSize: '0.9rem' }}>
                {t.siren.floodWarningTitle}: {fw.ward} (~{fw.etaMinutes} {t.map.min})
              </strong>
              <div style={{ fontSize: '0.82rem' }}>
                {fw.predictedRise} — {fw.message}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#ffffff', color: '#9a3412', fontWeight: 700 }}
              onClick={() => setActiveSection('map')}
            >
              {t.nav.map}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(0,0,0,0.25)', color: '#ffffff' }}
              onClick={() => dismissFloodWarning(fw.id)}
              aria-label={t.header.dismissFloodWarning}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ))}

      <header className="top-header">
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobileMenu}
            aria-label={t.header.openMenu}
          >
            <Menu size={20} />
          </button>
          <div>
            <h1 className="header-title">{SECTION_TITLES[activeSection] || t.appTitle}</h1>
            <div style={{ fontSize: '0.78rem', color: '#ea580c', fontWeight: 600 }}>
              {t.appTitle} — {t.tagline}
            </div>
          </div>
        </div>

        <div className="header-actions">
          <select
            aria-label={t.header.language}
            className="form-control"
            style={{ padding: '6px 10px', fontSize: '0.82rem' }}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`btn btn-sm ${soundEnabled ? 'btn-primary' : 'btn-outline'}`}
            onClick={toggleSound}
            title={t.siren.foregroundNote}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? t.header.soundOn : t.header.soundOff}
          </button>

          <button
            type="button"
            className={`btn btn-sm ${isOfflineMode ? 'btn-orange' : 'btn-outline'}`}
            onClick={() => setIsOfflineMode((prev) => !prev)}
          >
            {isOfflineMode ? <WifiOff size={15} /> : <Wifi size={15} />}
            {isOfflineMode ? t.header.offline : t.header.online}
          </button>

          {offlineCache && (
            <span className="badge badge-info" title={`${t.shelter.lastCached}: ${offlineCache.cachedAt}`}>
              {t.header.cachedBadge}: {offlineCache.shelters.length}
            </span>
          )}

          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setActiveSection('citizen')}
          >
            {t.header.sosQuick}
          </button>
        </div>
      </header>
    </>
  );
}
