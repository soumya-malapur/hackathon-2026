import { useState } from 'react';
import { CheckCircle2, LifeBuoy, MapPin, ShieldCheck, Siren, UserPlus, Volume2, VolumeX } from 'lucide-react';
import MobileInput from '../components/Common/MobileInput';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';
import { haversineDistanceMeters } from '../utils/safeRouteEngine';
import { validateIndianMobile } from '../utils/validation';

function formatDist(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export default function VolunteerDashboard() {
  const {
    t,
    translateStatus,
    volunteers,
    sosRequests,
    registerVolunteer,
    updateVolunteerStatus,
    acceptRescueRequest,
    resolveSosRequest,
    sharingRescuerIds,
    startRescuerLocationSharing,
    stopRescuerLocationSharing,
    soundEnabled,
    toggleSound,
    activeEmergencyAlert,
    acknowledgeEmergencyAlert,
  } = useBachaavBuddy();

  const [activeVolunteerId, setActiveVolunteerId] = useState(volunteers[1]?.id || volunteers[0]?.id);
  const [regForm, setRegForm] = useState({
    name: '',
    phone: '',
    locality: 'Grand Road',
    vehicle: '',
    skills: 'First Aid, Evacuation',
  });
  const [regSuccess, setRegSuccess] = useState('');

  const activeVolunteer = volunteers.find((v) => v.id === activeVolunteerId) || volunteers[0];
  const phoneValid = validateIndianMobile(regForm.phone).isValid;

  const handleRegister = (e) => {
    e.preventDefault();
    if (!regForm.name.trim() || !phoneValid) return;
    const created = registerVolunteer({
      name: regForm.name.trim(),
      phone: regForm.phone,
      locality: regForm.locality,
      vehicle: regForm.vehicle.trim() || t.volunteer.defaultVehicle,
      skills: regForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setActiveVolunteerId(created.id);
    setRegSuccess(`${t.volunteer.regSuccessPrefix} ${created.name} (${created.id}) ${t.volunteer.regSuccessSuffix}`);
    setRegForm({ name: '', phone: '', locality: 'Grand Road', vehicle: '', skills: 'First Aid, Evacuation' });
  };

  return (
    <div className="list-stack" style={{ gap: 20 }}>
      {/* Rescuer Siren & Notification Panel */}
      {activeEmergencyAlert && (
        <section className="card" style={{ border: '2px solid #dc2626', background: '#fef2f2' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Siren size={28} color="#dc2626" />
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991b1b' }}>
                  {t.siren.incomingTitle} ({activeEmergencyAlert.id})
                </h2>
                <div style={{ fontSize: '0.88rem', color: '#7f1d1d' }}>
                  <strong>{activeEmergencyAlert.citizenName}</strong> • {activeEmergencyAlert.location} •{' '}
                  {activeEmergencyAlert.peopleCount} {t.siren.peopleWord}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#991b1b', marginTop: 2 }}>
                  {activeEmergencyAlert.need}
                </div>
              </div>
            </div>

            <button type="button" className="btn btn-danger" onClick={acknowledgeEmergencyAlert}>
              {t.siren.acknowledge}
            </button>
          </div>
        </section>
      )}

      {/* Active Volunteer Availability Bar */}
      {activeVolunteer && (
        <section className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>{t.volunteer.activeProfile}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
              <select
                className="form-control"
                value={activeVolunteer.id}
                onChange={(e) => setActiveVolunteerId(e.target.value)}
              >
                {volunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} — {v.name} ({v.locality})
                  </option>
                ))}
              </select>
              <StatusBadge status={activeVolunteer.status} />
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: 6 }}>{t.siren.foregroundNote}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${soundEnabled ? 'btn-primary' : 'btn-outline'}`}
              onClick={toggleSound}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {soundEnabled ? t.header.soundOn : t.header.soundOff}
            </button>

            {['Available', 'On Mission', 'Off Duty'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${activeVolunteer.status === st ? 'btn-orange' : 'btn-outline'}`}
                onClick={() => updateVolunteerStatus(activeVolunteer.id, st)}
              >
                {translateStatus(st)}
              </button>
            ))}

            {!sharingRescuerIds[activeVolunteer.id] ? (
              <button
                type="button"
                className="btn btn-success btn-sm"
                onClick={() => startRescuerLocationSharing(activeVolunteer.id)}
              >
                {t.tracking.shareRescuerLoc}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => stopRescuerLocationSharing(activeVolunteer.id)}
              >
                {t.tracking.stopRescuerLoc}
              </button>
            )}
          </div>
        </section>
      )}

      <div className="grid-2">
        {/* Available Rescue Requests */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <LifeBuoy size={20} color="#dc2626" /> {t.volunteer.availableRequests}
            </h2>
            <span className="badge badge-critical">
              {sosRequests.filter((r) => r.status === 'Pending').length} {t.volunteer.pendingBadge}
            </span>
          </div>

          <div className="list-stack">
            {sosRequests.map((req) => {
              const distMeters =
                activeVolunteer && req.lat && req.lng
                  ? haversineDistanceMeters(activeVolunteer.lat, activeVolunteer.lng, req.lat, req.lng)
                  : null;

              return (
                <div key={req.id} className="list-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ color: '#0b1f3a' }}>
                      {req.id}: {req.citizenName} ({req.peopleCount} {t.siren.peopleShort})
                    </strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <StatusBadge status={req.urgency} />
                      <StatusBadge status={req.status} />
                    </div>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#334155' }}>{req.need}</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    <MapPin size={13} style={{ verticalAlign: 'middle' }} /> {req.location}
                    {distMeters !== null && ` (${formatDist(distMeters)} ${t.rescuer.fromYou})`} • {req.timestamp} • {req.phone}
                  </div>
                  {req.assignedVolunteer && (
                    <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600 }}>
                      {t.volunteer.assigned}: {req.assignedVolunteer}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    {req.status === 'Pending' && activeVolunteer && (
                      <button
                        type="button"
                        className="btn btn-orange btn-sm"
                        onClick={() => {
                          acceptRescueRequest(req.id, `${activeVolunteer.id} (${activeVolunteer.name})`, activeVolunteer.id);
                        }}
                      >
                        {t.volunteer.acceptBtn}
                      </button>
                    )}
                    {req.status === 'Dispatched' && (
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => {
                          resolveSosRequest(req.id);
                          if (activeVolunteer) updateVolunteerStatus(activeVolunteer.id, 'Available');
                        }}
                      >
                        <CheckCircle2 size={14} /> {t.volunteer.markRescued}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Volunteer Registration & Roster */}
        <div className="list-stack">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <UserPlus size={20} color="#0b1f3a" /> {t.volunteer.regTitle}
              </h2>
            </div>

            <form onSubmit={handleRegister} className="form-grid">
              <div className="form-group">
                <label className="form-label">{t.volunteer.fullName} *</label>
                <input
                  required
                  className="form-control"
                  placeholder={t.volunteer.fullNamePlaceholder}
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                />
              </div>

              <MobileInput
                id="volunteer-mobile"
                label={t.sos.phoneLabel}
                value={regForm.phone}
                onChange={(val) => setRegForm({ ...regForm, phone: val })}
                t={t}
              />

              <div className="form-group">
                <label className="form-label">{t.volunteer.locality}</label>
                <select
                  className="form-control"
                  value={regForm.locality}
                  onChange={(e) => setRegForm({ ...regForm, locality: e.target.value })}
                >
                  <option>Grand Road</option>
                  <option>Swargadwar</option>
                  <option>Chakratirtha</option>
                  <option>Talabania</option>
                  <option>VIP Road</option>
                  <option>Baliapanda</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t.volunteer.vehicle}</label>
                <input
                  className="form-control"
                  placeholder={t.volunteer.vehiclePlaceholder}
                  value={regForm.vehicle}
                  onChange={(e) => setRegForm({ ...regForm, vehicle: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label className="form-label">{t.volunteer.skills}</label>
                <input
                  className="form-control"
                  value={regForm.skills}
                  onChange={(e) => setRegForm({ ...regForm, skills: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary btn-lg-touch" disabled={!regForm.name.trim() || !phoneValid}>
                  {t.volunteer.regBtn}
                </button>
              </div>
            </form>

            {regSuccess && (
              <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#d1fae5', color: '#065f46', fontSize: '0.84rem' }}>
                {regSuccess}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h3 className="card-title">
                <ShieldCheck size={18} color="#059669" /> {t.volunteer.rosterTitle} ({volunteers.length})
              </h3>
            </div>
            <div className="list-stack">
              {volunteers.map((v) => (
                <div key={v.id} className="list-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{v.name}</strong>
                    <StatusBadge status={v.status} />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                    {v.locality} • {v.vehicle} • {v.skills.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
