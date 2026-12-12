import { useState } from 'react';
import Header from './components/Layout/Header';
import Sidebar from './components/Layout/Sidebar';
import { BachaavBuddyProvider, useBachaavBuddy } from './context/BachaavBuddyContext';
import AdminDashboard from './pages/AdminDashboard';
import CitizenDashboard from './pages/CitizenDashboard';
import FloodMapPage from './pages/FloodMapPage';
import HomeDashboard from './pages/HomeDashboard';
import OfflineInfoPage from './pages/OfflineInfoPage';
import ShelterDashboard from './pages/ShelterDashboard';
import VolunteerDashboard from './pages/VolunteerDashboard';

function BachaavBuddyShell() {
  const { activeSection, t } = useBachaavBuddy();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSection = () => {
    switch (activeSection) {
      case 'map':
        return <FloodMapPage mode="map" />;
      case 'route':
        return <FloodMapPage mode="route" />;
      case 'report':
        return <CitizenDashboard mode="report" />;
      case 'citizen':
        return <CitizenDashboard mode="citizen" />;
      case 'shelters':
        return <ShelterDashboard mode="find" />;
      case 'shelter':
        return <ShelterDashboard mode="manage" />;
      case 'offline':
        return <OfflineInfoPage />;
      case 'volunteer':
        return <VolunteerDashboard />;
      case 'admin':
        return <AdminDashboard />;
      case 'alerts':
        return <HomeDashboard mode="alerts" />;
      case 'home':
      default:
        return <HomeDashboard mode="home" />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="main-wrapper">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="page-content" style={{ flex: 1 }}>
          {renderSection()}
        </main>
        <footer
          style={{
            padding: '14px 24px',
            borderTop: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#475569',
            fontSize: '0.8rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <strong>{t.footer.rights}</strong>
          <span>{t.footer.note}</span>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BachaavBuddyProvider>
      <BachaavBuddyShell />
    </BachaavBuddyProvider>
  );
}
