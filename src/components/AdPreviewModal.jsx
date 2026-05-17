/**
 * AdPreviewModal.jsx
 *
 * Full-screen modal that shows a live preview of the ad creative across all
 * four slot positions, with colour-coded availability indicators.
 *
 * Props:
 *   isOpen      — boolean: controls visibility
 *   onClose     — () => void: called when user closes the modal
 *   formData    — object: current form state from CreateAdPage
 *   slots       — SlotAvailability[]: four slot objects with availability flags
 *
 * Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 18.2
 */

import SlotMockup from './SlotMockup';

// ─── Slot label map ───────────────────────────────────────────────────────────
const SLOT_LABELS = {
  header:  'Header Banner',
  sidebar: 'Sidebar',
  content: 'Content Area',
  footer:  'Footer Banner',
};

// ─── Default fallback slots (all available) ───────────────────────────────────
const DEFAULT_SLOTS = [
  { slotId: 'header',  label: 'Header Banner',  isAvailable: true, isBooked: false, isSelected: false, bookedBy: null },
  { slotId: 'sidebar', label: 'Sidebar',         isAvailable: true, isBooked: false, isSelected: false, bookedBy: null },
  { slotId: 'content', label: 'Content Area',    isAvailable: true, isBooked: false, isSelected: false, bookedBy: null },
  { slotId: 'footer',  label: 'Footer Banner',   isAvailable: true, isBooked: false, isSelected: false, bookedBy: null },
];

/**
 * Checks whether the provided slots array is the all-available fallback.
 * Used to display the "Slot availability could not be loaded" notice.
 *
 * @param {object[]} slots
 * @returns {boolean}
 */
function isAllAvailableFallback(slots) {
  if (!slots || slots.length !== 4) return false;
  return slots.every((s) => s.isAvailable && !s.isBooked && !s.isSelected);
}

// ─── Helper: format a date string for display ─────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

// ─── Helper: format currency ──────────────────────────────────────────────────
function formatINR(value) {
  if (value == null || value === '') return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
  } catch {
    return `₹${value}`;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

const AdPreviewModal = ({ isOpen, onClose, formData = {}, slots }) => {
  // Requirement 1.1 / 1.6: return null when closed — form state is untouched
  if (!isOpen) return null;

  // Normalise slots: fall back to DEFAULT_SLOTS if none provided
  const resolvedSlots = (slots && slots.length === 4) ? slots : DEFAULT_SLOTS;

  // Detect all-available fallback to show the notice (Requirement 1.4)
  const showFallbackNotice = isAllAvailableFallback(resolvedSlots);

  // Destructure formData with safe defaults
  const {
    title          = '',
    brandName      = '',
    url            = '',
    previewImage   = null,
    championshipName = '',
    slotId         = null,
    subscriptionType = '',
    startDate      = '',
    endDate        = null,
    totalPrice     = null,
  } = formData;

  // Slot label for the selected slot
  const slotLabel = slotId ? (SLOT_LABELS[slotId] || slotId) : '—';

  // ── Backdrop click handler ──────────────────────────────────────────────────
  const handleBackdropClick = (e) => {
    // Only close when clicking the backdrop itself, not the modal content
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    /* Full-screen backdrop — Requirement 1.6: close on backdrop click */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm
                 transition-opacity duration-300 ease-in-out"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Ad Preview"
    >
      {/* Modal panel — smooth scale + opacity transition (Requirement 18.2) */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl mx-4 my-6
                   max-h-[90vh] overflow-y-auto
                   transition-all duration-300 ease-in-out scale-100 opacity-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-orange-600 to-orange-500
                        px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <p className="text-white/80 text-xs uppercase tracking-wider font-medium">
              Ad Preview
            </p>
            <h2 className="text-white font-bold text-xl leading-tight">
              {title || 'Untitled Ad'}
            </h2>
          </div>
          {/* Close button — Requirement 1.6 */}
          <button
            onClick={onClose}
            className="bg-white/20 hover:bg-white/30 text-white rounded-full px-4 py-2
                       text-sm font-semibold transition-colors duration-150 focus:outline-none
                       focus:ring-2 focus:ring-white/50"
            aria-label="Close preview"
          >
            ✕ Close
          </button>
        </div>

        {/* ── Fallback notice (Requirement 1.4) ──────────────────────────────── */}
        {showFallbackNotice && (
          <div
            className="mx-6 mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200
                       rounded-xl px-4 py-3"
            role="alert"
          >
            <span className="text-amber-500 text-lg mt-0.5" aria-hidden="true">⚠️</span>
            <p className="text-amber-700 text-sm font-medium">
              Slot availability could not be loaded. All slots are shown as available.
            </p>
          </div>
        )}

        {/* ── Body ───────────────────────────────────────────────────────────── */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Slot mockup grid (2×2) — Requirement 1.1, 1.3 ─────────────────
               On desktop: 2 cols inside the left 2/3 panel.
               On mobile: single column.
          ─────────────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Slot Positions
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {resolvedSlots.map((slot) => (
                <SlotMockup
                  key={slot.slotId}
                  slot={slot}
                  previewImage={previewImage}
                  title={title}
                  brandName={brandName}
                />
              ))}
            </div>
          </div>

          {/* ── Ad details panel — Requirement 1.5 ─────────────────────────── */}
          <div className="lg:col-span-1">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Ad Details
            </h3>

            <div className="bg-orange-50 border border-orange-100 rounded-2xl overflow-hidden">
              {/* Banner thumbnail */}
              <div className="h-36 bg-orange-100 flex items-center justify-center overflow-hidden">
                {previewImage ? (
                  <img
                    src={previewImage}
                    alt={`${title} ad creative`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-orange-300">
                    <span className="text-5xl" aria-hidden="true">🖼️</span>
                    <span className="text-xs mt-1 text-orange-400">No image uploaded</span>
                  </div>
                )}
              </div>

              {/* Details list */}
              <div className="p-4 space-y-3">
                <DetailRow label="Title"        value={title || '—'} />
                <DetailRow label="Brand"        value={brandName || '—'} />
                <DetailRow
                  label="URL"
                  value={
                    url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-orange-600 hover:underline break-all text-xs"
                      >
                        {url}
                      </a>
                    ) : '—'
                  }
                />
                <DetailRow label="Championship" value={championshipName || '—'} />
                <DetailRow label="Slot"         value={slotLabel} />
                <DetailRow label="Plan"         value={subscriptionType || '—'} />
                <DetailRow label="Start Date"   value={formatDate(startDate)} />
                <DetailRow label="End Date"     value={formatDate(endDate)} />
                <div className="pt-2 border-t border-orange-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Total Price
                    </span>
                    <span className="text-base font-bold text-orange-600">
                      {formatINR(totalPrice)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 bg-gray-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Slot Legend
              </p>
              <div className="space-y-1.5">
                <LegendItem colour="blue"  label="Your Ad — selected slot" />
                <LegendItem colour="green" label="Available — open for booking" />
                <LegendItem colour="red"   label="Booked — taken by another sponsor" />
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────────────────────────────── */}
        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4
                        flex justify-end rounded-b-2xl">
          <button
            onClick={onClose}
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold
                       px-6 py-2.5 rounded-xl transition-colors duration-150
                       focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/** A single label/value row in the ad details panel. */
const DetailRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-2">
    <span className="text-xs text-gray-400 font-medium shrink-0 w-24">{label}</span>
    <span className="text-xs text-gray-700 font-semibold text-right break-words">
      {value}
    </span>
  </div>
);

/** A colour legend item. */
const LegendItem = ({ colour, label }) => {
  const dotClass = {
    blue:  'bg-blue-500',
    green: 'bg-green-500',
    red:   'bg-red-500',
  }[colour] || 'bg-gray-400';

  return (
    <div className="flex items-center gap-2">
      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
      <span className="text-xs text-gray-600">{label}</span>
    </div>
  );
};

export default AdPreviewModal;
