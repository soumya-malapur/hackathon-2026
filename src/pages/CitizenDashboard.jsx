import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  MapPin,
  Navigation,
  PhoneCall,
  Plus,
  Search,
  Siren,
  UserCheck,
} from 'lucide-react';
import EmergencyCallPanel from '../components/Common/EmergencyCallPanel';
import MobileInput from '../components/Common/MobileInput';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';
import { HAZARD_CATEGORIES } from '../data/puriDemoData';
import { PURI_NODES } from '../data/puriRoadNetwork';
import { haversineDistanceMeters } from '../utils/safeRouteEngine';
import { maskMobileNumber, validateIndianMobile } from '../utils/validation';

function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export default function CitizenDashboard({ mode = 'citizen' }) {
  const {
    t,
    translateLocationSource,
    shelters,
    volunteers,
    familyMembers,
    missingCitizens,
    citizenLocation,
    isCitizenSharing,
    requestGpsLocation,
    setManualCitizenLocation,
    startCitizenLocationSharing,
    stopCitizenLocationSharing,
    submitSos,
    submitCitizenHazard,
    computeAndShowRoute,
    updateFamilyStatus,
    addFamilyMember,
    reportMissingCitizen,
  } = useBachaavBuddy();

  const [selectedOriginId, setSelectedOriginId] = useState('N_SWARGADWAR');
  const [travelMode, setTravelMode] = useState('pedestrian');
  const [rescuerSort, setRescuerSort] = useState('nearest');

  const [sosForm, setSosForm] = useState({
    citizenName: '',
    phone: '',
    location: 'Swargadwar Sea Beach Rd',
    peopleCount: 2,
    urgency: 'Critical',
    need: '',
  });
  const [sosConfirmed, setSosConfirmed] = useState(null);

  const [missingForm, setMissingForm] = useState({
    name: '',
    mobile: '',
    nodeId: 'N_SWARGADWAR',
    details: '',
  });
  const [missingConfirmed, setMissingConfirmed] = useState(null);

  const [hazardForm, setHazardForm] = useState({
    title: '',
    category: 'waterlogged_street',
    severity: 'high',
    nodeId: 'N_CHAKRATIRTHA',
    description: '',
    reportedBy: '',
  });
  const [hazardFeedback, setHazardFeedback] = useState('');

  const [newFamily, setNewFamily] = useState({ name: '', relation: '', location: '' });

  useEffect(() => {
    if (mode === 'report') {
      const el = document.getElementById('hazard-report-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [mode]);

  const originNode = PURI_NODES.find((n) => n.id === selectedOriginId) || PURI_NODES[0];
  const sosPhoneValid = validateIndianMobile(sosForm.phone).isValid;
  const missingPhoneValid = validateIndianMobile(missingForm.mobile).isValid;

  // Nearest open shelters sorted by distance from citizenLocation
  const nearestShelters = shelters
    .filter((s) => s.status !== 'Full' && s.occupancy < s.capacity)
    .map((s) => ({
      ...s,
      distanceMeters: haversineDistanceMeters(citizenLocation.lat, citizenLocation.lng, s.lat, s.lng),
      availableBeds: s.capacity - s.occupancy,
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  // Rescuers with distance from citizenLocation
  const rescuersWithDistance = volunteers
    .map((v) => ({
      ...v,
      distanceMeters: haversineDistanceMeters(citizenLocation.lat, citizenLocation.lng, v.lat, v.lng),
    }))
    .sort((a, b) => {
      if (rescuerSort === 'available') {
        if (a.status === 'Available' && b.status !== 'Available') return -1;
        if (a.status !== 'Available' && b.status === 'Available') return 1;
      }
      return a.distanceMeters - b.distanceMeters;
    });

  const handleQuickSos = (e) => {
    e.preventDefault();
    if (!sosPhoneValid) return;
    const created = submitSos({
      citizenName: sosForm.citizenName || t.sos.defaultName,
      phone: `+91-${sosForm.phone}`,
      location: sosForm.location || citizenLocation.name,
      lat: citizenLocation.lat,
      lng: citizenLocation.lng,
      peopleCount: Number(sosForm.peopleCount) || 1,
      urgency: sosForm.urgency,
      need: sosForm.need || t.sos.defaultNeed,
    });
    setSosConfirmed(created);
    setSosForm((prev) => ({ ...prev, need: '' }));
  };

  const handleMissingSubmit = (e) => {
    e.preventDefault();
    if (!missingForm.name.trim() || !missingPhoneValid) return;
    const locNode = PURI_NODES.find((n) => n.id === missingForm.nodeId) || PURI_NODES[0];
    const created = reportMissingCitizen({
      name: missingForm.name.trim(),
      mobile: missingForm.mobile,
      lastLocation: locNode.name,
      lat: locNode.lat,
      lng: locNode.lng,
      details: missingForm.details.trim() || t.missing.defaultDetails,
    });
    setMissingConfirmed(created);
    setMissingForm({ name: '', mobile: '', nodeId: 'N_SWARGADWAR', details: '' });
  };

  const handleHazardSubmit = (e) => {
    e.preventDefault();
    const locNode = PURI_NODES.find((n) => n.id === hazardForm.nodeId) || PURI_NODES[0];
    const categoryLabel = t.hazard.categories[hazardForm.category] || hazardForm.category.replace('_', ' ');
    submitCitizenHazard({
      title: hazardForm.title || `${t.hazard.reportedPrefix} ${categoryLabel} ${t.hazard.nearPreposition} ${locNode.name}`,
      category: hazardForm.category,
      severity: hazardForm.severity,
      locationName: locNode.name,
      lat: locNode.lat,
      lng: locNode.lng,
      reportedBy: hazardForm.reportedBy || t.hazard.defaultReporter,
      description: hazardForm.description || t.hazard.defaultDescription,
    });
    setHazardFeedback(t.hazard.submittedMsg);
    setHazardForm((prev) => ({ ...prev, title: '', description: '' }));
  };

  const handleAddFamily = (e) => {
    e.preventDefault();
    if (!newFamily.name.trim()) return;
    addFamilyMember({
      name: newFamily.name.trim(),
      relation: newFamily.relation.trim() || t.family.defaultRelation,
      status: 'Needs Check-in',
      location: newFamily.location.trim() || 'Puri',
    });
    setNewFamily({ name: '', relation: '', location: '' });
  };

  return (
    <div className="list-stack" style={{ gap: 20 }}>
      {/* Live Citizen Location Sharing (Consent-Based) */}
      <section className="card" style={{ borderLeft: `4px solid ${isCitizenSharing ? '#059669' : '#2563eb'}` }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h2 className="card-title">
              <Compass size={20} color={isCitizenSharing ? '#059669' : '#2563eb'} /> {t.homeCards.shareLocation}
            </h2>
            <div style={{ fontSize: '0.84rem', color: '#334155', marginTop: 4 }}>
              <strong>{isCitizenSharing ? t.tracking.sharingActive : t.tracking.sharingStopped}</strong>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>
              {citizenLocation.name} • {t.tracking.sourceLabel}: <strong>{translateLocationSource(citizenLocation.source)}</strong> •{' '}
              {t.tracking.lastUpdated}:{' '}
              {citizenLocation.lastUpdated === 'Not shared yet'
                ? t.tracking.notSharedYet
                : citizenLocation.lastUpdated || t.tracking.na}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!isCitizenSharing ? (
              <button type="button" className="btn btn-success btn-lg-touch" onClick={() => startCitizenLocationSharing()}>
                <Compass size={18} /> {t.tracking.startSharing}
              </button>
            ) : (
              <button type="button" className="btn btn-danger btn-lg-touch" onClick={stopCitizenLocationSharing}>
                {t.tracking.stopSharing}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Top Row: Large SOS Button + Safe Evacuation Route Finder */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Siren size={20} color="#dc2626" /> {t.sos.sectionTitle}
            </h2>
            <StatusBadge status="Critical" />
          </div>

          <button
            type="button"
            className="sos-hero-btn"
            onClick={() => {
              const created = submitSos({
                citizenName: sosForm.citizenName || t.sos.oneTapName,
                phone: sosPhoneValid ? `+91-${sosForm.phone}` : '112',
                location: citizenLocation.name,
                lat: citizenLocation.lat,
                lng: citizenLocation.lng,
                peopleCount: Number(sosForm.peopleCount) || 1,
                urgency: 'Critical',
                need: t.sos.oneTapNeed,
              });
              setSosConfirmed(created);
            }}
          >
            <Siren size={36} />
            <span>{t.sos.buttonTitle}</span>
            <span style={{ fontSize: '0.84rem', fontWeight: 500, opacity: 0.94 }}>
              {t.sos.buttonSub} ({citizenLocation.name})
            </span>
          </button>

          {sosConfirmed && (
            <div
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                background: '#d1fae5',
                color: '#065f46',
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <CheckCircle2 size={18} />
              <span>
                <strong>{sosConfirmed.id}</strong> — {t.sos.confirmedPrefix} <strong>{sosConfirmed.location}</strong> (
                {sosConfirmed.timestamp}).
              </span>
            </div>
          )}

          <form onSubmit={handleQuickSos} className="form-grid" style={{ marginTop: 16 }}>
            <div className="form-group">
              <label className="form-label">{t.sos.nameLabel}</label>
              <input
                className="form-control"
                placeholder={t.sos.namePlaceholder}
                value={sosForm.citizenName}
                onChange={(e) => setSosForm({ ...sosForm, citizenName: e.target.value })}
              />
            </div>

            <MobileInput
              id="sos-mobile"
              label={t.sos.phoneLabel}
              value={sosForm.phone}
              onChange={(val) => setSosForm({ ...sosForm, phone: val })}
              t={t}
            />

            <div className="form-group">
              <label className="form-label">{t.sos.localityLabel}</label>
              <input
                className="form-control"
                value={sosForm.location}
                onChange={(e) => setSosForm({ ...sosForm, location: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">{t.sos.peopleLabel}</label>
              <input
                type="number"
                min="1"
                max="50"
                className="form-control"
                value={sosForm.peopleCount}
                onChange={(e) => setSosForm({ ...sosForm, peopleCount: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <label className="form-label">{t.sos.needLabel}</label>
              <input
                className="form-control"
                placeholder={t.sos.needPlaceholder}
                value={sosForm.need}
                onChange={(e) => setSosForm({ ...sosForm, need: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <button type="submit" className="btn btn-primary btn-lg-touch" disabled={!sosPhoneValid}>
                <PhoneCall size={18} /> {t.sos.submitDetailed}
              </button>
            </div>
          </form>
        </section>

        {/* Safe Evacuation Route & Nearest Shelters */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Navigation size={20} color="#f97316" /> {t.shelter.findRoute}
            </h2>
          </div>

          <div className="form-grid" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label className="form-label">{t.shelter.puriLocation}</label>
              <select
                className="form-control"
                value={selectedOriginId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedOriginId(id);
                  const node = PURI_NODES.find((n) => n.id === id);
                  if (node) setManualCitizenLocation(node);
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
            <div className="form-group full">
              <button
                type="button"
                className="btn btn-orange btn-lg-touch"
                onClick={() =>
                  computeAndShowRoute({
                    originLat: citizenLocation.source === 'Live GPS Data' ? citizenLocation.lat : originNode.lat,
                    originLng: citizenLocation.source === 'Live GPS Data' ? citizenLocation.lng : originNode.lng,
                    originName: citizenLocation.source === 'Live GPS Data' ? citizenLocation.name : originNode.name,
                    travelMode,
                    navigateToMap: true,
                  })
                }
              >
                <Navigation size={18} /> {t.shelter.findRoute}
              </button>
            </div>
          </div>

          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0b1f3a', marginBottom: 10 }}>
            {t.shelter.openShelters} ({citizenLocation.name})
          </h3>
          <div className="list-stack" style={{ maxHeight: 280, overflowY: 'auto' }}>
            {nearestShelters.map((shelter) => (
              <div key={shelter.id} className="list-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ color: '#0b1f3a', fontSize: '0.92rem' }}>{shelter.name}</strong>
                  <StatusBadge status={shelter.status} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#475569' }}>
                  <span>
                    <MapPin size={13} style={{ verticalAlign: 'middle' }} /> {formatDistance(shelter.distanceMeters)}
                  </span>
                  <span>
                    <Building2 size={13} style={{ verticalAlign: 'middle' }} /> {shelter.availableBeds} {t.shelter.bedsFree}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Rescuer-to-Citizen Distance Tracking + Emergency Voice Calling */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Compass size={20} color="#059669" /> {t.rescuer.title}
            </h2>
            <select
              className="form-control"
              style={{ padding: '5px 8px', fontSize: '0.8rem' }}
              value={rescuerSort}
              onChange={(e) => setRescuerSort(e.target.value)}
            >
              <option value="nearest">{t.rescuer.sortNearest}</option>
              <option value="available">{t.rescuer.sortAvailable}</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={requestGpsLocation}>
              <Compass size={14} /> {t.rescuer.useGps}
            </button>
            <span className="badge badge-info">
              {citizenLocation.source === 'Live GPS Data'
                ? t.rescuer.gpsActive
                : `${t.rescuer.manualMode}: ${citizenLocation.name}`}
            </span>
          </div>

          {citizenLocation.gpsError && (
            <div style={{ marginBottom: 10, padding: 8, borderRadius: 8, background: '#fef3c7', color: '#92400e', fontSize: '0.82rem' }}>
              {t.rescuer.gpsDenied}
            </div>
          )}

          <div className="list-stack">
            {rescuersWithDistance.map((r) => (
              <div key={r.id} className="list-item" style={{ background: '#ffffff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ color: '#0b1f3a' }}>
                    <UserCheck size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {r.name}
                  </strong>
                  <StatusBadge status={r.status} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#334155' }}>
                  <span>
                    {r.locality} • {r.vehicle}
                  </span>
                  <strong style={{ color: '#059669' }}>
                    {formatDistance(r.distanceMeters)} {t.rescuer.away}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </section>

        <EmergencyCallPanel compact />
      </div>

      {/* Missing Citizen Alert System & Citizen Hazard Reporting */}
      <div className="grid-2">
        <section className="card" style={{ borderLeft: '4px solid #ea580c' }}>
          <div className="card-header">
            <h2 className="card-title">
              <Search size={20} color="#ea580c" /> {t.missing.title}
            </h2>
          </div>
          <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: 12 }}>
            {t.missing.subtitle}
          </p>

          <form onSubmit={handleMissingSubmit} className="form-grid">
            <div className="form-group">
              <label className="form-label">{t.missing.personName} *</label>
              <input
                required
                className="form-control"
                placeholder={t.missing.personPlaceholder}
                value={missingForm.name}
                onChange={(e) => setMissingForm({ ...missingForm, name: e.target.value })}
              />
            </div>

            <MobileInput
              id="missing-mobile"
              label={t.missing.mobileLabel}
              value={missingForm.mobile}
              onChange={(val) => setMissingForm({ ...missingForm, mobile: val })}
              t={t}
            />

            <div className="form-group full">
              <label className="form-label">{t.missing.lastLocation}</label>
              <select
                className="form-control"
                value={missingForm.nodeId}
                onChange={(e) => setMissingForm({ ...missingForm, nodeId: e.target.value })}
              >
                {PURI_NODES.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">{t.missing.details}</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder={t.missing.detailsPlaceholder}
                value={missingForm.details}
                onChange={(e) => setMissingForm({ ...missingForm, details: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <button
                type="submit"
                className="btn btn-orange btn-lg-touch"
                disabled={!missingForm.name.trim() || !missingPhoneValid}
              >
                {t.missing.submitBtn}
              </button>
            </div>
          </form>

          {missingConfirmed && (
            <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#d1fae5', color: '#065f46', fontSize: '0.84rem' }}>
              {t.missing.alertSentPrefix} <strong>{missingConfirmed.id}</strong> {t.missing.alertSentSuffix}{' '}
              {t.missing.nearestShelterDist}: {missingConfirmed.nearestShelterName} ({missingConfirmed.nearestShelterDistanceKm} km).
            </div>
          )}

          {/* Public Masked Missing Citizen Status List */}
          <div className="list-stack" style={{ marginTop: 14 }}>
            {missingCitizens.map((m) => (
              <div key={m.id} className="list-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{m.id}: {m.name}</strong>
                  <StatusBadge status={m.status} />
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                  {t.missing.lastSeen}: {m.lastLocation} • {t.missing.contact}: {maskMobileNumber(m.mobile)} • {t.missing.nearestShelterDist}:{' '}
                  {m.nearestShelterDistanceKm} km
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Citizen Hazard Reporting & Family Safety Status */}
        <div className="list-stack">
          <section id="hazard-report-section" className="card">
            <div className="card-header">
              <h2 className="card-title">
                <AlertTriangle size={20} color="#ea580c" /> {t.hazard.title}
              </h2>
              <span className="badge badge-info">{t.hazard.badge}</span>
            </div>

            <form onSubmit={handleHazardSubmit} className="form-grid">
              <div className="form-group">
                <label className="form-label">{t.hazard.category}</label>
                <select
                  className="form-control"
                  value={hazardForm.category}
                  onChange={(e) => setHazardForm({ ...hazardForm, category: e.target.value })}
                >
                  {HAZARD_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {t.hazard.categories[c.value] || c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t.hazard.severity}</label>
                <select
                  className="form-control"
                  value={hazardForm.severity}
                  onChange={(e) => setHazardForm({ ...hazardForm, severity: e.target.value })}
                >
                  <option value="low">{t.hazard.severities.low}</option>
                  <option value="medium">{t.hazard.severities.medium}</option>
                  <option value="high">{t.hazard.severities.high}</option>
                  <option value="critical">{t.hazard.severities.critical}</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t.hazard.landmark}</label>
                <select
                  className="form-control"
                  value={hazardForm.nodeId}
                  onChange={(e) => setHazardForm({ ...hazardForm, nodeId: e.target.value })}
                >
                  {PURI_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t.hazard.reporterName}</label>
                <input
                  className="form-control"
                  placeholder={t.hazard.reporterPlaceholder}
                  value={hazardForm.reportedBy}
                  onChange={(e) => setHazardForm({ ...hazardForm, reportedBy: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label className="form-label">{t.hazard.shortTitle}</label>
                <input
                  className="form-control"
                  placeholder={t.hazard.titlePlaceholder}
                  value={hazardForm.title}
                  onChange={(e) => setHazardForm({ ...hazardForm, title: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary">
                  {t.hazard.submitBtn}
                </button>
              </div>
            </form>

            {hazardFeedback && (
              <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#dbeafe', color: '#1e40af', fontSize: '0.84rem' }}>
                {hazardFeedback}
              </div>
            )}
          </section>

          <section id="hazard-report-section" className="card">
            <div className="card-header">
              <h2 className="card-title">
                <HeartHandshake size={20} color="#059669" /> {t.family.title}
              </h2>
            </div>

            <div className="list-stack" style={{ marginBottom: 14 }}>
              {familyMembers.map((member) => (
                <div key={member.id} className="list-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <strong style={{ color: '#0b1f3a' }}>{member.name}</strong>{' '}
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>({member.relation})</span>
                    </div>
                    <StatusBadge status={member.status} />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                    {t.family.location}: {member.location} • {t.family.updated}: {member.updated}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => updateFamilyStatus(member.id, 'Safe at Shelter', t.family.verifiedCheckIn)}
                    >
                      {t.family.markShelter}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateFamilyStatus(member.id, 'Safe at Home', member.location)}
                    >
                      {t.family.markHome}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddFamily} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                className="form-control"
                style={{ flex: 1, minWidth: 140 }}
                placeholder={t.family.namePlaceholder}
                value={newFamily.name}
                onChange={(e) => setNewFamily({ ...newFamily, name: e.target.value })}
              />
              <input
                className="form-control"
                style={{ width: 120 }}
                placeholder={t.family.relationPlaceholder}
                value={newFamily.relation}
                onChange={(e) => setNewFamily({ ...newFamily, relation: e.target.value })}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} /> {t.family.addBtn}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
