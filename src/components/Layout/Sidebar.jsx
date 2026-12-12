import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  Globe,
  Home,
  LayoutGrid,
  Map as MapIcon,
  Navigation,
  ShieldAlert,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { useBachaavBuddy } from '../../context/BachaavBuddyContext';
import { LANGUAGES } from '../../i18n/translations';

function BachaavBuddyLogo() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L4 5.5V11.5C4 16.5 7.4 20.9 12 22C16.6 20.9 20 16.5 20 11.5V5.5L12 2Z"
        fill="#FFFFFF"
        fillOpacity="0.2"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M12 7V15M8 11H16" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { activeSection, setActiveSection, sosRequests, hazards, missingCitizens, language, setLanguage, t } =
    useBachaavBuddy();
  const pendingSos = sosRequests.filter((s) => s.status === 'Pending').length;
  const pendingHazards = hazards.filter((h) => h.status === 'pending').length;
  const activeMissing = missingCitizens.filter((m) => m.status !== 'Reunited').length;

  const MAIN_NAV_ITEMS = [
    { id: 'home', label: t.nav.home, icon: LayoutGrid },
    { id: 'map', label: t.nav.map, icon: MapIcon },
    { id: 'route', label: t.nav.routeNav, icon: Navigation },
    { id: 'report', label: t.nav.reportDanger, icon: AlertTriangle },
    { id: 'shelters', label: t.nav.findPlace, icon: Home },
    { id: 'shelter', label: t.nav.shelter, icon: Building2 },
    { id: 'alerts', label: t.nav.alerts, icon: Bell },
    { id: 'offline', label: t.nav.offlineInfo, icon: WifiOff },
  ];

  const OPS_NAV_ITEMS = [
    { id: 'citizen', label: t.nav.citizen, icon: Users },
    { id: 'volunteer', label: t.nav.volunteer, icon: UserCheck, badge: pendingSos, badgeClass: 'badge-critical' },
    { id: 'admin', label: t.nav.admin, icon: ShieldAlert, badge: pendingHazards + activeMissing, badgeClass: 'badge-high' },
  ];

  const handleSelect = (id) => {
    setActiveSection(id);
    onClose();
  };

  return (
    <>
      <div className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <BachaavBuddyLogo />
          </div>
          <div>
            <div className="brand-title">{t.appTitle}</div>
            <span className="brand-subtitle" style={{ color: '#fdba74', fontWeight: 600 }}>
              {t.tagline}
            </span>
            <span className="brand-subtitle">{t.appSubtitle}</span>
          </div>
        </div>

        {/* Language Selector in Main Navigation */}
        <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <label
            htmlFor="sidebar-lang-select"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', color: '#cbd5e1', marginBottom: 6 }}
          >
            <Globe size={13} /> {t.header.language}
          </label>
          <select
            id="sidebar-lang-select"
            className="form-control"
            style={{ width: '100%', padding: '7px 10px', fontSize: '0.84rem', background: '#132b4f', color: '#ffffff', borderColor: '#334155' }}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </div>

        <nav className="sidebar-nav" aria-label={t.nav.mainGroup}>
          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', color: '#94a3b8', padding: '4px 10px', fontWeight: 700 }}>
            {t.nav.mainGroup}
          </div>
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <Icon size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
              </button>
            );
          })}

          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', color: '#94a3b8', padding: '10px 10px 4px', fontWeight: 700, borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 6 }}>
            {t.nav.opsGroup}
          </div>
          {OPS_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <Icon size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge > 0 && <span className={`badge ${item.badgeClass}`}>{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f97316', fontWeight: 600 }}>
            <Activity size={14} /> {t.nav.prototypeMode}
          </div>
          <div style={{ marginTop: 4 }}>{t.nav.regionFooter}</div>
        </div>
      </aside>
    </>
  );
}
