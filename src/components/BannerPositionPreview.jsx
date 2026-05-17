/**
 * BannerPositionPreview.jsx
 *
 * Renders a schematic championship page layout using CSS Grid with 8 zones.
 * Each zone is colour-coded based on slot availability and selection state.
 *
 * Named exports:
 *   BANNER_POSITIONS        — array of 8 canonical BannerPosition values
 *   BANNER_POSITION_LABELS  — object mapping each value to its display label
 *   computeZoneColour       — pure function: (slot, selectedPosition) → colour state
 *
 * Default export: BannerPositionPreview (the InlineSlotPreview component)
 */

// ─── Constants ────────────────────────────────────────────────────────────────

export const BANNER_POSITIONS = [
  'header-banner',
  'header-left',
  'header-right',
  'content-left',
  'content-right',
  'sidebar-left',
  'sidebar-right',
  'footer-banner',
];

export const BANNER_POSITION_LABELS = {
  'header-banner': 'Header Banner',
  'header-left':   'Header Left',
  'header-right':  'Header Right',
  'content-left':  'Content Left',
  'content-right': 'Content Right',
  'sidebar-left':  'Sidebar Left',
  'sidebar-right': 'Sidebar Right',
  'footer-banner': 'Footer Banner',
};

// ─── Pure helper ──────────────────────────────────────────────────────────────

/**
 * Determines the colour state for a zone.
 *
 * Priority order:
 *   1. slot.slotId === selectedPosition  → 'selected'
 *   2. slot.isBooked                     → 'booked'
 *   3. slot.isAvailable                  → 'available'
 *   4. otherwise                         → 'neutral'
 *
 * @param {{ slotId: string, isBooked: boolean, isAvailable: boolean }} slot
 * @param {string | null} selectedPosition
 * @returns {'selected' | 'booked' | 'available' | 'neutral'}
 */
export function computeZoneColour(slot, selectedPosition) {
  if (slot.slotId === selectedPosition) return 'selected';
  if (slot.isBooked)                    return 'booked';
  if (slot.isAvailable)                 return 'available';
  return 'neutral';
}

// ─── Colour config ────────────────────────────────────────────────────────────

const COLOUR_CONFIG = {
  selected: {
    border:     'border-orange-500',
    bg:         'bg-orange-50',
    badge:      'bg-orange-500 text-white',
    badgeLabel: 'Your Ad',
  },
  available: {
    border:     'border-green-400',
    bg:         'bg-green-50',
    badge:      'bg-green-500 text-white',
    badgeLabel: 'Available',
  },
  booked: {
    border:     'border-red-400',
    bg:         'bg-red-50',
    badge:      'bg-red-500 text-white',
    badgeLabel: 'Booked',
  },
  neutral: {
    border:     'border-gray-200',
    bg:         'bg-gray-50',
    badge:      null,
    badgeLabel: null,
  },
};

// ─── Default slot data (all available, used when no slots prop is provided) ───

const DEFAULT_SLOTS = BANNER_POSITIONS.map((slotId) => ({
  slotId,
  label:       BANNER_POSITION_LABELS[slotId],
  isBooked:    false,
  isAvailable: true,
  bookedBy:    null,
}));

// ─── Zone component ───────────────────────────────────────────────────────────

/**
 * A single zone cell in the preview grid.
 */
const Zone = ({ slot, selectedPosition, previewImage, colSpan }) => {
  const colour = computeZoneColour(slot, selectedPosition);
  const config = COLOUR_CONFIG[colour];
  const isSelected = colour === 'selected';

  return (
    <div
      className={[
        'rounded-lg border-2 overflow-hidden flex flex-col min-h-[60px]',
        'transition-all duration-150',
        config.border,
        config.bg,
        colSpan === 2 ? 'col-span-2' : '',
      ].filter(Boolean).join(' ')}
      role="region"
      aria-label={`${slot.label}${config.badgeLabel ? ` — ${config.badgeLabel}` : ''}`}
    >
      {/* Zone header: label + optional badge */}
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-xs font-semibold text-gray-700 truncate">{slot.label}</span>
        {config.badge && (
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap ml-1 ${config.badge}`}
            aria-label={config.badgeLabel}
          >
            {config.badgeLabel}
          </span>
        )}
      </div>

      {/* Creative area — only shown for selected zone with a preview image */}
      {isSelected && previewImage && (
        <div className="flex-1 overflow-hidden">
          <img
            src={previewImage}
            alt="Ad creative preview"
            className="w-full h-full object-cover max-h-[80px]"
          />
        </div>
      )}
    </div>
  );
};

// ─── Loading skeleton ─────────────────────────────────────────────────────────

const LoadingSkeleton = () => (
  <div className="grid grid-cols-2 gap-2 animate-pulse" aria-busy="true" aria-label="Loading slot availability">
    {/* header-banner — full width */}
    <div className="col-span-2 h-10 bg-gray-200 rounded-lg" />
    {/* header-left + header-right */}
    <div className="h-10 bg-gray-200 rounded-lg" />
    <div className="h-10 bg-gray-200 rounded-lg" />
    {/* content-left + content-right */}
    <div className="h-10 bg-gray-200 rounded-lg" />
    <div className="h-10 bg-gray-200 rounded-lg" />
    {/* sidebar-left + sidebar-right */}
    <div className="h-10 bg-gray-200 rounded-lg" />
    <div className="h-10 bg-gray-200 rounded-lg" />
    {/* footer-banner — full width */}
    <div className="col-span-2 h-10 bg-gray-200 rounded-lg" />
  </div>
);

// ─── Grid layout config ───────────────────────────────────────────────────────

/**
 * Defines the rendering order and column span for each zone.
 * Full-width zones (header-banner, footer-banner) span 2 columns.
 * Paired zones span 1 column each.
 */
const GRID_LAYOUT = [
  { slotId: 'header-banner', colSpan: 2 },
  { slotId: 'header-left',   colSpan: 1 },
  { slotId: 'header-right',  colSpan: 1 },
  { slotId: 'content-left',  colSpan: 1 },
  { slotId: 'content-right', colSpan: 1 },
  { slotId: 'sidebar-left',  colSpan: 1 },
  { slotId: 'sidebar-right', colSpan: 1 },
  { slotId: 'footer-banner', colSpan: 2 },
];

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * BannerPositionPreview (InlineSlotPreview)
 *
 * Props:
 *   selectedPosition — string | null   canonical BannerPosition value or null
 *   previewImage     — string | null   base64 data URL of uploaded creative
 *   slots            — array           SlotAvailability objects; defaults to all-available
 *   loading          — boolean         show loading skeleton when true
 *   fallback         — boolean         show amber warning banner when true
 */
const BannerPositionPreview = ({
  selectedPosition = null,
  previewImage     = null,
  slots            = DEFAULT_SLOTS,
  loading          = false,
  fallback         = false,
}) => {
  // Build a lookup map from slotId → slot object for O(1) access
  const slotMap = {};
  if (Array.isArray(slots)) {
    slots.forEach((s) => { slotMap[s.slotId] = s; });
  }

  // For any position not present in the provided slots array, fall back to
  // an all-available default so the grid always renders all 8 zones.
  const resolveSlot = (slotId) =>
    slotMap[slotId] ?? {
      slotId,
      label:       BANNER_POSITION_LABELS[slotId],
      isBooked:    false,
      isAvailable: true,
      bookedBy:    null,
    };

  return (
    <div className="w-full">
      {/* Fallback warning banner */}
      {fallback && (
        <div
          className="mb-3 flex items-start gap-2 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 text-xs text-amber-800"
          role="alert"
        >
          <span aria-hidden="true">⚠️</span>
          <span>
            Slot availability could not be loaded. All positions shown as available.
          </span>
        </div>
      )}

      {/* Loading skeleton */}
      {loading ? (
        <LoadingSkeleton />
      ) : (
        /*
         * Responsive grid:
         * - On mobile (< 768 px / sm breakpoint): single column — all zones stack vertically.
         *   Full-width zones naturally fill the single column; paired zones each take a row.
         * - On sm+ (≥ 768 px): two-column grid — full-width zones span both columns via
         *   col-span-2; paired zones sit side by side.
         *
         * The `grid-cols-1 sm:grid-cols-2` pattern satisfies Requirements 2.7 and 9.5.
         */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {GRID_LAYOUT.map(({ slotId, colSpan }) => (
            <Zone
              key={slotId}
              slot={resolveSlot(slotId)}
              selectedPosition={selectedPosition}
              previewImage={previewImage}
              colSpan={colSpan}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BannerPositionPreview;
