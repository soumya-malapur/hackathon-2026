import { useState } from 'react';
import { PhoneCall, ShieldAlert, X } from 'lucide-react';
import { useBachaavBuddy } from '../../context/BachaavBuddyContext';

export default function EmergencyCallPanel({ compact = false }) {
  const { emergencyContacts, t } = useBachaavBuddy();
  const [pendingCall, setPendingCall] = useState(null);

  const requestCall = (name, number) => {
    const cleanTel = String(number).split('/')[0].replace(/[^0-9+]/g, '');
    setPendingCall({ name, displayNumber: number, telHref: `tel:${cleanTel}` });
  };

  return (
    <section className="card" style={{ borderLeft: '4px solid #dc2626' }}>
      <div className="card-header">
        <h2 className="card-title">
          <PhoneCall size={20} color="#dc2626" /> {t.call.title}
        </h2>
      </div>
      <p style={{ fontSize: '0.86rem', color: '#475569', marginBottom: 14 }}>
        {t.call.subtitle}
      </p>

      {/* Prominent 112 Button */}
      <button
        type="button"
        className="btn btn-danger btn-lg-touch"
        style={{ width: '100%', marginBottom: 14, fontSize: '1.05rem', fontWeight: 800 }}
        onClick={() => requestCall(t.call.indiaHelplineName, '112')}
      >
        <PhoneCall size={20} /> {t.call.call112}
      </button>

      <div className={compact ? 'list-stack' : 'grid-2'} style={{ gap: 10 }}>
        {emergencyContacts.map((contact) => {
          const contactName = (contact.key && t.contacts?.[contact.key]) || contact.name;
          return (
          <div
            key={contact.name}
            className="list-item"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              background: '#ffffff',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: '#0b1f3a', fontSize: '0.88rem' }}>{contactName}</div>
              <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{contact.number}</div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flexShrink: 0, minHeight: 40 }}
              onClick={() => requestCall(contactName, contact.number)}
            >
              <PhoneCall size={14} /> {t.call.callNow}
            </button>
          </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {pendingCall && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-call-title">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 id="confirm-call-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0b1f3a', fontSize: '1.05rem' }}>
                <ShieldAlert size={20} color="#dc2626" /> {t.call.confirmTitle}
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPendingCall(null)}
                aria-label={t.header.close}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '0.92rem', color: '#334155', marginBottom: 16 }}>
              {t.call.confirmBody} <strong>{pendingCall.name}</strong> ({pendingCall.displayNumber}).
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => setPendingCall(null)}>
                {t.call.cancel}
              </button>
              <a
                href={pendingCall.telHref}
                className="btn btn-danger"
                style={{ textDecoration: 'none' }}
                onClick={() => setPendingCall(null)}
              >
                <PhoneCall size={16} /> {t.call.proceedCall} ({pendingCall.displayNumber})
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
