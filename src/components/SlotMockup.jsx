/**
 * SlotMockup.jsx
 *
 * Renders a visual representation of a single ad slot within a simulated
 * page layout. Colour-codes the slot border and badge based on availability.
 *
 * Named export: computeSlotColour — used by tests and AdPreviewModal.
 */

/**
 * Determines the colour state for a slot.
 *
 * Priority order (matches Requirements 2.1 → 2.4):
 *   1. isSelected          → 'blue'
 *   2. isBooked && !isSelected → 'red'
 *   3. isAvailable && !isSelected → 'green'
 *
 * @param {object} slot - SlotAvailability object
 * @param {boolean} slot.isSelected
 * @param {boolean} slot.isBooked
 * @param {boolean} slot.isAvailable
 * @returns {'blue' | 'red' | 'green'}
 */
export function computeSlotColour(slot) {
  if (slot.isSelected) return 'blue';
  if (slot.isBooked && !slot.isSelected) return 'red';
  return 'green'; // isAvailable && !isSelected (default / fallback)
}

// ─── Colour config ────────────────────────────────────────────────────────────
const COLOUR_CONFIG = {
  blue: {
    border:     'border-blue-500',
    badge:      'bg-blue-500 text-white',
    badgeLabel: 'Your Ad',
    header:     'bg-blue-50',
    icon:       '📌',
  },
  red: {
    border:     'border-red-500',
    badge:      'bg-red-500 text-white',
    badgeLabel: 'Booked',
    header:     'bg-red-50',
    icon:       '🔒',
  },
  green: {
    border:     'border-green-500',
    badge:      'bg-green-500 text-white',
    badgeLabel: 'Available',
    header:     'bg-green-50',
    icon:       '✅',
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * SlotMockup
 *
 * Props:
 *   slot         — SlotAvailability: { slotId, label, isBooked, isAvailable, isSelected, bookedBy }
 *   previewImage — string | null  (base64 data URL of the ad creative)
 *   title        — string         (ad title, shown inside the frame when isSelected)
 *   brandName    — string         (brand name, shown inside the frame when isSelected)
 */
const SlotMockup = ({ slot, previewImage, title, brandName }) => {
  const colour = computeSlotColour(slot);
  const config = COLOUR_CONFIG[colour];

  return (
    <div
      className={`rounded-xl border-2 ${config.border} overflow-hidden shadow-md flex flex-col`}
      role="region"
      aria-label={`${slot.label} — ${config.badgeLabel}`}
    >
      {/* ── Slot header: label + badge ── */}
      <div className={`flex items-center justify-between px-3 py-2 ${config.header}`}>
        <span className="text-xs font-semibold text-gray-700 truncate">
          {config.icon}&nbsp;{slot.label}
        </span>
        <span
          className={`text-xs font-bold px-2 py-0.5 rounded-full ${config.badge} whitespace-nowrap ml-2`}
          aria-label={config.badgeLabel}
        >
          {config.badgeLabel}
        </span>
      </div>

      {/* ── Creative area ── */}
      <div className="flex-1 min-h-[120px] bg-gray-50 flex items-center justify-center overflow-hidden relative">
        {previewImage && slot.isSelected ? (
          <img
            src={previewImage}
            alt={`${title} ad creative`}
            className="w-full h-full object-cover"
          />
        ) : previewImage && !slot.isBooked ? (
          /* Show a dimmed preview for available (non-selected) slots */
          <img
            src={previewImage}
            alt="Ad creative preview"
            className="w-full h-full object-cover opacity-30"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400 py-6">
            <span className="text-4xl mb-1" aria-hidden="true">🖼️</span>
            <span className="text-xs">No creative</span>
          </div>
        )}

        {/* Overlay: show title + brandName when this slot is selected */}
        {slot.isSelected && (
          <div className="absolute inset-0 bg-blue-900/40 flex flex-col items-center justify-end pb-3 px-2">
            {title && (
              <p className="text-white text-xs font-bold text-center leading-tight drop-shadow truncate w-full text-center">
                {title}
              </p>
            )}
            {brandName && (
              <p className="text-blue-200 text-xs text-center leading-tight drop-shadow truncate w-full text-center">
                {brandName}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SlotMockup;
