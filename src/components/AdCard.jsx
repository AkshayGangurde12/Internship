/**
 * AdCard.jsx
 *
 * Card component displaying a single ad's summary, analytics, and action buttons.
 *
 * Props:
 *   ad        — Ad object with fields: _id, title, brandName, creativeImageDataUrl,
 *               championshipId, slotId, subscriptionType, payment, startDate, endDate,
 *               adStatus, impressions, clicks
 *   onPreview — (ad) => void
 *   onEdit    — (ad) => void
 *   onRenew   — (ad) => void
 *   onDelete  — (adId) => void
 *   onPause   — (adId) => void
 *   onResume  — (adId) => void
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 18.3
 */

// ─── Status badge configuration ───────────────────────────────────────────────
// Exported as a named export so it can be imported by tests (Requirement 5.2, 5.3)
export const statusConfig = {
  Active:    { color: 'green',  label: 'Active' },
  ACTIVE:    { color: 'green',  label: 'Active' },
  Pending:   { color: 'amber',  label: 'Pending Review' },
  Approved:  { color: 'blue',   label: 'Approved' },
  Expired:   { color: 'gray',   label: 'Expired' },
  Completed: { color: 'gray',   label: 'Completed' },
  INACTIVE:  { color: 'gray',   label: 'Paused' },
  Rejected:  { color: 'red',    label: 'Rejected' },
};

// ─── Tailwind class maps for each colour ──────────────────────────────────────
const badgeClasses = {
  green: 'bg-green-100 text-green-700 border border-green-200',
  amber: 'bg-amber-100 text-amber-700 border border-amber-200',
  blue:  'bg-blue-100  text-blue-700  border border-blue-200',
  gray:  'bg-gray-100  text-gray-600  border border-gray-200',
  red:   'bg-red-100   text-red-700   border border-red-200',
};

// ─── Helper: format a date as DD MMM YYYY ─────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day:   '2-digit',
      month: 'short',
      year:  'numeric',
    });
  } catch {
    return dateStr;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

const AdCard = ({ ad, onPreview, onEdit, onRenew, onDelete, onPause, onResume }) => {
  // Resolve status badge — fall back to Pending styling for unknown statuses
  const badge = statusConfig[ad.adStatus] || { color: 'amber', label: ad.adStatus || 'Unknown' };
  const badgeCls = badgeClasses[badge.color] || badgeClasses.gray;

  // Championship display name
  const championshipLabel = ad.championshipName
    ? ad.championshipName
    : ad.championshipId
      ? `Championship #${ad.championshipId}`
      : '—';

  // Slot display name
  const slotLabel = ad.slotId || 'General';

  // Payment status
  const paymentStatus = ad.payment?.paymentStatus || '—';

  // Conditional action flags
  const isActive   = ad.adStatus === 'Active' || ad.adStatus === 'ACTIVE';
  const isInactive = ad.adStatus === 'INACTIVE';
  const isExpiredOrCompleted = ad.adStatus === 'Expired' || ad.adStatus === 'Completed';

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden
                    hover:shadow-lg transition-shadow duration-200 flex flex-col">

      {/* ── Banner thumbnail (Requirement 18.3) ──────────────────────────────── */}
      <div className="h-40 bg-orange-50 flex items-center justify-center overflow-hidden shrink-0">
        {ad.creativeImageDataUrl ? (
          <img
            src={ad.creativeImageDataUrl}
            alt={`${ad.title} banner`}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-5xl" aria-hidden="true">🖼️</span>
        )}
      </div>

      {/* ── Card body ─────────────────────────────────────────────────────────── */}
      <div className="p-4 flex flex-col flex-1 gap-3">

        {/* Title + status badge */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-gray-800 text-base leading-snug line-clamp-2">
            {ad.title || 'Untitled Ad'}
          </h3>
          <span
            className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${badgeCls}`}
            aria-label={`Status: ${badge.label}`}
          >
            {badge.label}
          </span>
        </div>

        {/* Brand name */}
        <p className="text-sm text-gray-500 font-medium -mt-1">{ad.brandName || '—'}</p>

        {/* ── Meta details ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-gray-500">
          <MetaRow icon="🏆" label="Championship" value={championshipLabel} />
          <MetaRow icon="📍" label="Slot"         value={slotLabel} />
          <MetaRow icon="📦" label="Plan"         value={ad.subscriptionType || '—'} />
          <MetaRow icon="💳" label="Payment"      value={paymentStatus} />
          <MetaRow icon="📅" label="Start"        value={formatDate(ad.startDate)} />
          <MetaRow icon="⏰" label="Expires"      value={formatDate(ad.endDate)} />
        </div>

        {/* ── Analytics ─────────────────────────────────────────────────────── */}
        <div className="flex gap-4 text-xs text-gray-500 bg-orange-50 rounded-xl px-3 py-2">
          <span className="flex items-center gap-1">
            <span aria-hidden="true">👁️</span>
            <span className="font-semibold text-gray-700">{(ad.impressions ?? 0).toLocaleString()}</span>
            <span>impressions</span>
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden="true">🖱️</span>
            <span className="font-semibold text-gray-700">{(ad.clicks ?? 0).toLocaleString()}</span>
            <span>clicks</span>
          </span>
        </div>

        {/* ── Action buttons (Requirements 5.4 – 5.7) ───────────────────────── */}
        <div className="flex flex-wrap gap-2 mt-auto pt-1">

          {/* Always visible: Preview */}
          <ActionButton
            onClick={() => onPreview(ad)}
            className="bg-blue-50 text-blue-600 hover:bg-blue-100"
            label="👁️ Preview"
          />

          {/* Always visible: Edit */}
          <ActionButton
            onClick={() => onEdit(ad)}
            className="bg-orange-50 text-orange-600 hover:bg-orange-100"
            label="✏️ Edit"
          />

          {/* Conditional: Pause (Active / ACTIVE) */}
          {isActive && (
            <ActionButton
              onClick={() => onPause(ad._id)}
              className="bg-yellow-50 text-yellow-700 hover:bg-yellow-100"
              label="⏸ Pause"
            />
          )}

          {/* Conditional: Resume (INACTIVE) */}
          {isInactive && (
            <ActionButton
              onClick={() => onResume(ad._id)}
              className="bg-green-50 text-green-700 hover:bg-green-100"
              label="▶ Resume"
            />
          )}

          {/* Conditional: Renew (Expired / Completed) */}
          {isExpiredOrCompleted && (
            <ActionButton
              onClick={() => onRenew(ad)}
              className="bg-purple-50 text-purple-700 hover:bg-purple-100"
              label="🔄 Renew"
            />
          )}

          {/* Always visible: Delete */}
          <ActionButton
            onClick={() => onDelete(ad._id)}
            className="bg-red-50 text-red-600 hover:bg-red-100"
            label="🗑️ Delete"
          />
        </div>
      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/** A single icon + label/value meta row. */
const MetaRow = ({ icon, label, value }) => (
  <div className="flex items-start gap-1 min-w-0">
    <span aria-hidden="true" className="shrink-0">{icon}</span>
    <span className="truncate" title={`${label}: ${value}`}>
      <span className="text-gray-400">{label}: </span>
      <span className="font-medium text-gray-600">{value}</span>
    </span>
  </div>
);

/** A small action button. */
const ActionButton = ({ onClick, className, label }) => (
  <button
    onClick={onClick}
    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors duration-150
                focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-orange-300
                ${className}`}
  >
    {label}
  </button>
);

export default AdCard;
