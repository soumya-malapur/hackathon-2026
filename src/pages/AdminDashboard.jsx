import { useState } from 'react';
import {
  AlertOctagon,
  BellRing,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Megaphone,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import StatCard from '../components/Common/StatCard';
import StatusBadge from '../components/Common/StatusBadge';
import { useBachaavBuddy } from '../context/BachaavBuddyContext';

const MISSING_STATUSES = ['Reported', 'Searching', 'Located', 'Reunited'];
const TRACKING_STATUSES = ['Trapped', 'Need Rescue', 'Rescuer Assigned', 'Rescuer Reached', 'Rescued'];

export default function AdminDashboard() {
  const {
    t,
    translateStatus,
    translateLocationSource,
    sosRequests,
    volunteers,
    shelters,
    alerts,
    hazards,
    missingCitizens,
    updateMissingCitizenStatus,
    floodWarnings,
    triggerFloodApproachingWarning,
    verifyHazard,
    acceptRescueRequest,
    resolveSosRequest,
    updateSosTrackingStatus,
    publishAlert,
    toggleAlert,
  } = useBachaavBuddy();

  const [newAlert, setNewAlert] = useState({
    title: '',
    severity: 'high',
    area: 'Swargadwar & Marine Drive',
    message: '',
  });

  const pendingHazards = hazards.filter((h) => ['pending', 'unverified', 'needs_review'].includes(h.status));
  const availableVols = volunteers.filter((v) => v.status === 'Available');
  const activeSos = sosRequests.filter((s) => s.status !== 'Resolved');
  const unassignedSos = sosRequests.filter((s) => s.status === 'Pending' && !s.assignedVolunteer);
  const completedRescues = sosRequests.filter((s) => s.status === 'Resolved' || s.trackingStatus === 'Rescued');

  const handlePublishAlert = (e) => {
    e.preventDefault();
    if (!newAlert.title.trim()) return;
    publishAlert({
      title: newAlert.title.trim(),
      severity: newAlert.severity,
      area: newAlert.area.trim() || t.admin.defaultAlertArea,
      message: newAlert.message.trim() || t.admin.defaultAlertMsg,
    });
    setNewAlert({ title: '', severity: 'high', area: 'Swargadwar & Marine Drive', message: '' });
  };

  return (
    <div className="list-stack" style={{ gap: 20 }}>
      {/* Admin Live Monitoring KPIs */}
      <section aria-label={t.admin.liveMonitoringAria}>
        <div className="grid-3">
          <StatCard label={t.tracking.totalHelping} value={sosRequests.reduce((acc, s) => acc + (Number(s.peopleCount) || 1), 0)} icon={Users} iconBg="#fee2e2" iconColor="#dc2626" />
          <StatCard label={t.home.activeSos} value={activeSos.length} icon={AlertOctagon} iconBg="#ffedd5" iconColor="#ea580c" />
          <StatCard label={t.tracking.unassigned} value={unassignedSos.length} icon={Compass} iconBg="#fef3c7" iconColor="#d97706" />
          <StatCard label={t.home.availableRescuers} value={availableVols.length} icon={UserCheck} iconBg="#dbeafe" iconColor="#2563eb" />
          <StatCard label={t.missing.adminTitle} value={missingCitizens.length} icon={Search} iconBg="#ede9fe" iconColor="#7c3aed" />
          <StatCard label={t.tracking.completedRescues} value={completedRescues.length} icon={CheckCircle2} iconBg="#d1fae5" iconColor="#059669" />
        </div>
      </section>

      {/* Live Citizen Location & Status Monitoring */}
      <section className="card" style={{ borderLeft: '4px solid #2563eb' }}>
        <div className="card-header">
          <h2 className="card-title">
            <Compass size={20} color="#2563eb" /> {t.tracking.adminTitle}
          </h2>
          <span style={{ fontSize: '0.82rem', color: '#475569' }}>
            {t.tracking.adminSub}
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t.tracking.citizenSosCol}</th>
                <th>{t.tracking.locationSourceCol}</th>
                <th>{t.tracking.trackingStatusCol}</th>
                <th>{t.tracking.assignRescuer}</th>
              </tr>
            </thead>
            <tbody>
              {sosRequests.map((req) => (
                <tr key={req.id}>
                  <td>
                    <strong>{req.id}: {req.citizenName}</strong> ({req.peopleCount} {t.siren.peopleShort})
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>{req.need}</div>
                  </td>
                  <td>
                    <div>{req.location}</div>
                    <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                      {req.lat?.toFixed(4)}, {req.lng?.toFixed(4)} • <strong>{translateLocationSource(req.locationSource) || ''}</strong> ({req.lastUpdated || req.timestamp})
                    </div>
                  </td>
                  <td>
                    <select
                      className="form-control"
                      style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                      value={req.trackingStatus || 'Need Rescue'}
                      onChange={(e) => updateSosTrackingStatus(req.id, e.target.value)}
                    >
                      {TRACKING_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {translateStatus(st)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {req.assignedVolunteer ? (
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#059669' }}>
                        {req.assignedVolunteer}
                      </span>
                    ) : availableVols.length > 0 ? (
                      <select
                        className="form-control"
                        style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                        defaultValue=""
                        onChange={(e) => {
                          const vol = volunteers.find((v) => v.id === e.target.value);
                          if (vol) acceptRescueRequest(req.id, `${vol.id} (${vol.name})`, vol.id);
                        }}
                      >
                        <option value="" disabled>
                          {t.tracking.selectRescuer}
                        </option>
                        {availableVols.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.locality})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: '#dc2626' }}>{t.tracking.noRescuersFree}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Prominent Missing Citizen Alerts Section */}
      <section className="card" style={{ borderLeft: '4px solid #dc2626' }}>
        <div className="card-header">
          <h2 className="card-title">
            <Search size={20} color="#dc2626" /> {t.missing.adminTitle} ({missingCitizens.length})
          </h2>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            {t.admin.missingSub}
          </span>
        </div>

        <div className="grid-2">
          {missingCitizens.map((m) => (
            <div key={m.id} className="list-item" style={{ background: '#ffffff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ color: '#0b1f3a' }}>
                  {m.id}: {m.name}
                </strong>
                <StatusBadge status={m.status} />
              </div>
              <div style={{ fontSize: '0.84rem', color: '#334155' }}>{m.details}</div>
              <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                {t.missing.lastSeen}: <strong>{m.lastLocation}</strong> • {t.missing.contact}: +91-{m.mobile} • {t.missing.reportedLabel}: {m.reportedAt}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600 }}>
                {t.missing.nearestShelterDist}: {m.nearestShelterName} ({m.nearestShelterDistanceKm} km)
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                {MISSING_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn btn-sm ${m.status === st ? 'btn-orange' : 'btn-outline'}`}
                    onClick={() => updateMissingCitizenStatus(m.id, st)}
                  >
                    {translateStatus(st)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Flood Approaching Warning Controls */}
      <section className="card">
        <div className="card-header">
          <h3 className="card-title">
            <BellRing size={18} color="#ea580c" /> {t.admin.floodTitle}
          </h3>
        </div>
        <div className="grid-2">
          {floodWarnings.map((fw) => (
            <div key={fw.id} className="list-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{fw.ward}</strong>
                <StatusBadge status={fw.active ? 'Critical' : 'Resolved'} />
              </div>
              <div style={{ fontSize: '0.82rem', color: '#475569' }}>{fw.predictedRise}</div>
              <div>
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  onClick={() => triggerFloodApproachingWarning(fw.id)}
                >
                  <BellRing size={14} /> {t.admin.broadcastWard}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top: Citizen Hazard Verification Workflow */}
      <section className="card" style={{ borderLeft: '4px solid #ea580c' }}>
        <div className="card-header">
          <h2 className="card-title">
            <ShieldAlert size={20} color="#ea580c" /> {t.admin.hazardQueue} ({pendingHazards.length})
          </h2>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            {t.admin.hazardSub}
          </span>
        </div>

        {pendingHazards.length === 0 ? (
          <div style={{ padding: 14, background: '#f8fafc', borderRadius: 8, color: '#64748b', fontSize: '0.88rem' }}>
            {t.admin.noPendingHazards}
          </div>
        ) : (
          <div className="grid-2">
            {pendingHazards.map((hz) => (
              <div key={hz.id} className="list-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{hz.id}: {hz.title}</strong>
                  <StatusBadge status={hz.severity} />
                </div>
                <div style={{ fontSize: '0.83rem', color: '#334155' }}>{hz.description}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  {hz.locationName} • {hz.reportedBy} • {hz.reportedAt}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => verifyHazard(hz.id, 'verified')}
                  >
                    <Check size={14} /> {t.admin.verifyBtn}
                  </button>
                  <button
                    type="button"
                    className="btn btn-orange btn-sm"
                    onClick={() => verifyHazard(hz.id, 'needs_review')}
                  >
                    {t.admin.needsReviewBtn}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => verifyHazard(hz.id, 'rejected')}
                  >
                    <X size={14} /> {t.admin.dismissBtn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SOS Requests & Volunteer Activity */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <AlertOctagon size={18} color="#dc2626" /> {t.admin.sosTableTitle} ({sosRequests.length})
            </h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t.admin.colIdCitizen}</th>
                  <th>{t.admin.colLocality}</th>
                  <th>{t.admin.colUrgency}</th>
                  <th>{t.admin.colStatus}</th>
                  <th>{t.admin.colAction}</th>
                </tr>
              </thead>
              <tbody>
                {sosRequests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <strong>{req.id}</strong>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{req.citizenName}</div>
                    </td>
                    <td>{req.location}</td>
                    <td><StatusBadge status={req.urgency} /></td>
                    <td><StatusBadge status={req.status} /></td>
                    <td>
                      {req.status === 'Pending' && availableVols[0] && (
                        <button
                          type="button"
                          className="btn btn-orange btn-sm"
                          onClick={() =>
                            acceptRescueRequest(req.id, `${availableVols[0].id} (${availableVols[0].name})`)
                          }
                        >
                          {t.admin.assignPrefix} {availableVols[0].name.split(' ')[0]}
                        </button>
                      )}
                      {req.status === 'Dispatched' && (
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => resolveSosRequest(req.id)}
                        >
                          {t.admin.resolveBtn}
                        </button>
                      )}
                      {req.status === 'Resolved' && <span style={{ color: '#64748b', fontSize: '0.78rem' }}>{t.admin.closedLabel}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <UserCheck size={18} color="#1d4ed8" /> {t.admin.volTableTitle} ({volunteers.length})
            </h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t.admin.colVolunteer}</th>
                  <th>{t.admin.colLocality}</th>
                  <th>{t.admin.colVehicle}</th>
                  <th>{t.admin.colStatus}</th>
                </tr>
              </thead>
              <tbody>
                {volunteers.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.name}</strong>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{v.skills.join(', ')}</div>
                    </td>
                    <td>{v.locality}</td>
                    <td>{v.vehicle}</td>
                    <td><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Shelter Availability & Disaster Alert Publisher */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Building2 size={18} color="#059669" /> {t.admin.shelterTableTitle}
            </h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t.admin.colShelter}</th>
                  <th>{t.admin.colOccupancy}</th>
                  <th>{t.admin.colStocks}</th>
                  <th>{t.admin.colStatus}</th>
                </tr>
              </thead>
              <tbody>
                {shelters.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.occupancy} / {s.capacity}</td>
                    <td style={{ fontSize: '0.78rem' }}>
                      {translateStatus(s.foodStock)} / {translateStatus(s.waterStock)} / {translateStatus(s.medicalStock)}
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Megaphone size={18} color="#ea580c" /> {t.admin.alertManagerTitle}
            </h3>
          </div>

          <form onSubmit={handlePublishAlert} className="form-grid" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label className="form-label">{t.admin.alertTitleLabel}</label>
              <input
                required
                className="form-control"
                placeholder={t.admin.alertTitlePlaceholder}
                value={newAlert.title}
                onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">{t.admin.alertSeverityLabel}</label>
              <select
                className="form-control"
                value={newAlert.severity}
                onChange={(e) => setNewAlert({ ...newAlert, severity: e.target.value })}
              >
                <option value="critical">{translateStatus('critical')}</option>
                <option value="high">{translateStatus('high')}</option>
                <option value="medium">{translateStatus('medium')}</option>
                <option value="info">{translateStatus('info')}</option>
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">{t.admin.alertMsgLabel}</label>
              <input
                className="form-control"
                placeholder={t.admin.alertMsgPlaceholder}
                value={newAlert.message}
                onChange={(e) => setNewAlert({ ...newAlert, message: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <button type="submit" className="btn btn-primary btn-sm">
                {t.admin.broadcastBtn}
              </button>
            </div>
          </form>

          <div className="list-stack" style={{ maxHeight: 220, overflowY: 'auto' }}>
            {alerts.map((a) => (
              <div key={a.id} className="list-item" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{a.title}</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{a.area} • {a.timestamp}</div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${a.active ? 'btn-orange' : 'btn-outline'}`}
                  onClick={() => toggleAlert(a.id)}
                >
                  {a.active ? t.admin.activeBtn : t.admin.mutedBtn}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
