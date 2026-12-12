import {
  AlertOctagon,
  ArrowRight,
  BellRing,
  Building2,
  CloudRain,
  Compass,
  Home,
  Map as MapIcon,
  Navigation,
  PhoneCall,
  ShieldAlert,
  Siren,
  UserCheck,
  Users,
  Wind,
} from 'lucide-react';
import EmergencyCallPanel from '../components/Common/EmergencyCallPanel';
import StatCard from '../components/Common/StatCard';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';

export default function HomeDashboard({ mode = 'home' }) {
  const {
    disasterStatus,
    alerts,
    shelters,
    sosRequests,
    hazards,
    volunteers,
    floodWarnings,
    setActiveSection,
    triggerFloodApproachingWarning,
    t,
  } = useBachaavBuddy();

  const openShelters = shelters.filter((s) => s.status !== 'Full');
  const totalAvailableBeds = shelters.reduce((sum, s) => sum + Math.max(0, s.capacity - s.occupancy), 0);
  const activeSosCount = sosRequests.filter((s) => s.status !== 'Resolved').length;
  const verifiedHazardCount = hazards.filter((h) => h.status === 'verified').length;
  const availableVolunteers = volunteers.filter((v) => v.status === 'Available').length;
  const activeAlerts = alerts.filter((a) => a.active);

  const quickActions = [
    { id: 'citizen', title: t.nav.citizen, desc: t.home.descCitizen, icon: Users, color: '#dc2626' },
    { id: 'map', title: t.nav.map, desc: t.home.descMap, icon: MapIcon, color: '#f97316' },
    { id: 'volunteer', title: t.nav.volunteer, desc: t.home.descVolunteer, icon: UserCheck, color: '#059669' },
    { id: 'shelter', title: t.nav.shelter, desc: t.home.descShelter, icon: Building2, color: '#1d4ed8' },
    { id: 'admin', title: t.nav.admin, desc: t.home.descAdmin, icon: ShieldAlert, color: '#0b1f3a' },
  ];

  if (mode === 'alerts') {
    return (
      <div className="list-stack" style={{ gap: 20 }}>
        <section className="card" style={{ borderLeft: '4px solid #ea580c' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <BellRing size={20} color="#ea580c" /> {t.alertsPage.title}
              </h2>
              <p style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>{t.alertsPage.subtitle}</p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveSection('admin')}>
              {t.home.manageAlerts}
            </button>
          </div>
        </section>

        <div className="grid-2">
          <section className="card">
            <div className="card-header">
              <h3 className="card-title">
                <AlertOctagon size={18} color="#dc2626" /> {t.alertsPage.activeAdvisories} ({activeAlerts.length})
              </h3>
            </div>
            {activeAlerts.length === 0 ? (
              <div style={{ padding: 14, background: '#f8fafc', borderRadius: 8, color: '#64748b', fontSize: '0.86rem' }}>
                {t.alertsPage.noActiveAlerts}
              </div>
            ) : (
              <div className="list-stack">
                {activeAlerts.map((alert) => (
                  <div key={alert.id} className="list-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <StatusBadge status={alert.severity} />
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{alert.timestamp}</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#0b1f3a' }}>{alert.title}</div>
                    <p style={{ fontSize: '0.86rem', color: '#334155' }}>{alert.message}</p>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {t.home.area}: {alert.area}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h3 className="card-title">
                <BellRing size={18} color="#ea580c" /> {t.alertsPage.floodWarningsTitle} ({floodWarnings.length})
              </h3>
            </div>
            <div className="list-stack">
              {floodWarnings.map((fw) => (
                <div key={fw.id} className="list-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ color: '#0b1f3a' }}>{fw.ward}</strong>
                    <span className={`badge ${fw.active ? 'badge-critical' : 'badge-medium'}`}>
                      {fw.active ? t.alertsPage.activeLabel : t.alertsPage.standbyLabel}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                    {t.alertsPage.etaPrefix}: ~{fw.etaMinutes} {t.map.min} • {fw.predictedRise}
                  </div>
                  <p style={{ fontSize: '0.84rem', color: '#334155' }}>{fw.message}</p>
                  <div>
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      onClick={() => triggerFloodApproachingWarning(fw.id)}
                    >
                      <BellRing size={14} /> {t.alertsPage.testWarningBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="list-stack" style={{ gap: 20 }}>
      {/* 5 Prominent Citizen Actions */}
      <section aria-label={t.home.quickActionsAria}>
        <div className="action-hero-grid">
          <button type="button" className="action-hero-card emergency" onClick={() => setActiveSection('citizen')}>
            <Siren size={32} color="#dc2626" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#dc2626' }}>{t.homeCards.sosEmergency}</div>
              <div style={{ fontSize: '0.84rem', color: '#7f1d1d', marginTop: 4 }}>{t.sos.buttonSub}</div>
            </div>
          </button>

          <button type="button" className="action-hero-card" onClick={() => setActiveSection('citizen')}>
            <Home size={32} color="#059669" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0b1f3a' }}>{t.homeCards.nearestShelter}</div>
              <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>{t.homeCards.findPlaceSub}</div>
            </div>
          </button>

          <button type="button" className="action-hero-card" onClick={() => setActiveSection('map')}>
            <Navigation size={32} color="#0f766e" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0b1f3a' }}>{t.homeCards.safeRoute}</div>
              <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>{t.homeCards.findRouteSub}</div>
            </div>
          </button>

          <button type="button" className="action-hero-card" onClick={() => setActiveSection('citizen')}>
            <Compass size={32} color="#2563eb" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0b1f3a' }}>{t.homeCards.shareLocation}</div>
              <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>{t.tracking.startSharing}</div>
            </div>
          </button>

          <button type="button" className="action-hero-card" onClick={() => setActiveSection('citizen')}>
            <PhoneCall size={32} color="#ea580c" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0b1f3a' }}>{t.homeCards.emergencyCall}</div>
              <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>{t.homeCards.emergencyHelpSub}</div>
            </div>
          </button>
        </div>
      </section>

      {/* Current Disaster Status Hero */}
      <section
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0b1f3a 0%, #132b4f 65%, #1e3f6e 100%)',
          color: '#ffffff',
          border: 'none',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span className="badge" style={{ background: '#f97316', color: '#ffffff' }}>
                {t.home.disasterBanner.alertLevelOrange}
              </span>
              <span style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                {t.home.updated}: {disasterStatus.lastUpdated}
              </span>
            </div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: 6 }}>
              {t.home.disasterBanner.eventTitle}
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: '0.92rem', maxWidth: 720 }}>
              {t.home.affectedWards}: {disasterStatus.affectedWards.join(' • ')}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-orange btn-lg-touch" onClick={() => setActiveSection('map')}>
              <Navigation size={18} /> {t.nav.map}
            </button>
            <button type="button" className="btn btn-danger btn-lg-touch" onClick={() => setActiveSection('citizen')}>
              <AlertOctagon size={18} /> {t.header.sosQuick}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.3)' }}
              onClick={() => triggerFloodApproachingWarning('FAW-02')}
            >
              <BellRing size={15} /> {t.siren.triggerFloodTest}
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            marginTop: 18,
            paddingTop: 16,
            borderTop: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CloudRain size={20} color="#f97316" />
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t.home.rainfall}</div>
              <div style={{ fontWeight: 700 }}>{t.home.disasterBanner.rainfallVal}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Wind size={20} color="#f97316" />
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t.home.wind}</div>
              <div style={{ fontWeight: 700 }}>{t.home.disasterBanner.windVal}</div>
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t.home.surge}</div>
            <div style={{ fontWeight: 700 }}>{t.home.disasterBanner.surgeVal}</div>
          </div>
        </div>
      </section>

      {/* Key Metrics */}
      <div className="grid-4">
        <StatCard
          label={t.shelter.openShelters}
          value={`${openShelters.length} / ${shelters.length}`}
          sub={`${totalAvailableBeds} ${t.shelter.bedsFree}`}
          icon={Building2}
          iconBg="#d1fae5"
          iconColor="#059669"
        />
        <StatCard
          label={t.home.activeSos}
          value={activeSosCount}
          sub={`${sosRequests.filter((s) => s.status === 'Pending').length} ${t.home.awaitingDispatch}`}
          icon={AlertOctagon}
          iconBg="#fee2e2"
          iconColor="#dc2626"
        />
        <StatCard
          label={t.home.verifiedHazards}
          value={verifiedHazardCount}
          sub={`${hazards.filter((h) => h.status === 'pending').length} ${t.home.pendingVerification}`}
          icon={ShieldAlert}
          iconBg="#ffedd5"
          iconColor="#ea580c"
        />
        <StatCard
          label={t.home.availableRescuers}
          value={availableVolunteers}
          sub={`${volunteers.length} ${t.home.totalRegistered}`}
          icon={UserCheck}
          iconBg="#dbeafe"
          iconColor="#1d4ed8"
        />
      </div>

      {/* Prominent Emergency Voice Calling Panel */}
      <EmergencyCallPanel />

      {/* Emergency Alert Summary & Quick Access */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <AlertOctagon size={18} color="#ea580c" /> {t.home.alertSummary} ({activeAlerts.length})
            </h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveSection('admin')}>
              {t.home.manageAlerts}
            </button>
          </div>
          <div className="list-stack">
            {activeAlerts.map((alert) => (
              <div key={alert.id} className="list-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <StatusBadge status={alert.severity} />
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{alert.timestamp}</span>
                </div>
                <div style={{ fontWeight: 700, color: '#0b1f3a' }}>{alert.title}</div>
                <p style={{ fontSize: '0.86rem', color: '#334155' }}>{alert.message}</p>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  {t.home.area}: {alert.area}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">{t.home.quickAccess}</h3>
          </div>
          <div className="list-stack">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className="list-item"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#ffffff',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div className="stat-icon" style={{ background: `${item.color}18`, color: item.color }}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#0b1f3a', fontSize: '0.95rem' }}>{item.title}</div>
                      <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{item.desc}</div>
                    </div>
                  </div>
                  <ArrowRight size={18} color="#64748b" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
