import { useBachaavBuddy } from '../../context/BachaavBuddyContext';

export default function StatusBadge({ status }) {
  const { translateStatus } = useBachaavBuddy();
  const normalized = String(status || '').toLowerCase();

  let className = 'badge badge-low';
  if (['critical', 'full', 'rejected', 'reported', 'trapped'].includes(normalized)) {
    className = 'badge badge-critical';
  } else if (['high', 'near capacity', 'pending', 'on mission', 'searching', 'need rescue', 'unverified'].includes(normalized)) {
    className = 'badge badge-high';
  } else if (['medium', 'low', 'caution', 'dispatched', 'needs check-in', 'located', 'rescuer assigned', 'rescuer reached'].includes(normalized)) {
    className = 'badge badge-medium';
  } else if (['open', 'adequate', 'verified', 'available', 'resolved', 'safe at shelter', 'safe at home', 'reunited', 'rescued'].includes(normalized)) {
    className = 'badge badge-open';
  } else if (['info', 'control room', 'rescue', 'medical', 'fire/rescue', 'coast guard'].includes(normalized)) {
    className = 'badge badge-info';
  }

  return <span className={className}>{translateStatus(status)}</span>;
}
