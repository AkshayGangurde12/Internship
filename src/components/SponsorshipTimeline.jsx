// ─── SponsorshipTimeline.jsx ─────────────────────────────────────────────────
// Pure presentational component that renders a color-coded horizontal timeline
// showing championship booking availability.

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Convert a date to a percentage offset within the championship window.
 * @param {Date} date
 * @param {Date} champStart
 * @param {number} champDuration  milliseconds
 * @returns {number}
 */
function toPercent(date, champStart, champDuration) {
  return ((date - champStart) / champDuration) * 100;
}

/**
 * Clamp a value to [0, 100].
 */
function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

/**
 * Format a date string for display.
 * @param {string} dateStr
 * @returns {string}
 */
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Compute available (unbooked) intervals within [champStart, champEnd] by
 * subtracting all booked ranges.
 *
 * @param {Date} champStart
 * @param {Date} champEnd
 * @param {{ start: Date, end: Date }[]} bookedRanges
 * @returns {{ start: Date, end: Date }[]}
 */
function subtractRanges(champStart, champEnd, bookedRanges) {
  // Sort booked ranges by start date ascending
  const sorted = [...bookedRanges].sort((a, b) => a.start - b.start);

  const available = [];
  let cursor = champStart;

  for (const range of sorted) {
    // Clamp range to championship window
    const rangeStart = range.start < champStart ? champStart : range.start;
    const rangeEnd   = range.end   > champEnd   ? champEnd   : range.end;

    if (rangeStart >= champEnd) break;   // booked range starts after window
    if (rangeEnd   <= cursor)  continue; // booked range already passed

    // Gap between cursor and this booked range
    if (rangeStart > cursor) {
      available.push({ start: cursor, end: rangeStart });
    }

    // Advance cursor past this booked range
    if (rangeEnd > cursor) {
      cursor = rangeEnd;
    }
  }

  // Remaining gap after all booked ranges
  if (cursor < champEnd) {
    available.push({ start: cursor, end: champEnd });
  }

  return available;
}

/**
 * Returns true when the preview range overlaps any non-expired segment.
 * Overlap rule: segStart < previewEnd AND segEnd > previewStart
 *
 * @param {string} previewStart
 * @param {string} previewEnd
 * @param {object[]} segments
 * @returns {boolean}
 */
function hasPreviewConflict(previewStart, previewEnd, segments) {
  const ps = new Date(previewStart);
  const pe = new Date(previewEnd);
  return segments.some((s) => {
    if (s.isExpired) return false;
    const ss = new Date(s.startDate);
    const se = new Date(s.endDate);
    return ss < pe && se > ps;
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

const SponsorshipTimeline = ({
  startDate,
  endDate,
  segments = [],
  previewStart = null,
  previewEnd = null,
  loading = false,
}) => {
  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="w-full">
        <div className="animate-pulse bg-gray-200 rounded-full h-8 w-full" />
      </div>
    );
  }

  // ── Guard: need valid championship dates ──────────────────────────────────
  const champStart = new Date(startDate);
  const champEnd   = new Date(endDate);

  if (
    !startDate ||
    !endDate ||
    Number.isNaN(champStart.getTime()) ||
    Number.isNaN(champEnd.getTime()) ||
    champEnd <= champStart
  ) {
    return (
      <div className="w-full h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-400">
        No timeline data
      </div>
    );
  }

  const champDuration = champEnd - champStart;

  // ── Compute available ranges ──────────────────────────────────────────────
  const bookedRanges = segments
    .filter((s) => !s.isExpired)
    .map((s) => ({ start: new Date(s.startDate), end: new Date(s.endDate) }));

  const availableRanges = subtractRanges(champStart, champEnd, bookedRanges);

  // ── Preview block ─────────────────────────────────────────────────────────
  const showPreview =
    previewStart &&
    previewEnd &&
    new Date(previewStart) < new Date(previewEnd);

  let previewLeft  = 0;
  let previewWidth = 0;
  let conflict     = false;

  if (showPreview) {
    const ps = new Date(previewStart);
    const pe = new Date(previewEnd);
    previewLeft  = clamp(toPercent(ps, champStart, champDuration));
    previewWidth = clamp(toPercent(pe, champStart, champDuration)) - previewLeft;
    conflict     = hasPreviewConflict(previewStart, previewEnd, segments);
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="w-full">
      {/* Timeline bar */}
      <div
        className="relative h-8 rounded-full overflow-hidden bg-gray-100 w-full"
        style={{ position: 'relative' }}
      >
        {/* Available ranges — green */}
        {availableRanges.map((range, i) => {
          const left  = clamp(toPercent(range.start, champStart, champDuration));
          const right = clamp(toPercent(range.end,   champStart, champDuration));
          const width = right - left;
          if (width <= 0) return null;
          return (
            <div
              key={`avail-${i}`}
              className="bg-green-400 absolute h-full"
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`Available: ${formatDate(range.start.toISOString())} → ${formatDate(range.end.toISOString())}`}
            />
          );
        })}

        {/* Booked / expired segments */}
        {segments.map((seg, i) => {
          const segStart = new Date(seg.startDate);
          const segEnd   = new Date(seg.endDate);
          const left  = clamp(toPercent(segStart, champStart, champDuration));
          const right = clamp(toPercent(segEnd,   champStart, champDuration));
          const width = right - left;
          if (width <= 0) return null;
          const colorClass = seg.isExpired ? 'bg-gray-400' : 'bg-red-400';
          return (
            <div
              key={`seg-${i}`}
              className={`${colorClass} absolute h-full`}
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`${formatDate(seg.startDate)} → ${formatDate(seg.endDate)}`}
            />
          );
        })}

        {/* Live preview block — blue, on top */}
        {showPreview && previewWidth > 0 && (
          <div
            className={`bg-blue-400 opacity-70 absolute h-full z-10${conflict ? ' ring-2 ring-red-500' : ''}`}
            style={{ left: `${previewLeft}%`, width: `${previewWidth}%` }}
            title={`Your selection: ${formatDate(previewStart)} → ${formatDate(previewEnd)}`}
          />
        )}
      </div>

      {/* Date labels */}
      <div className="flex justify-between mt-1 text-xs text-gray-500">
        <span>{formatDate(startDate)}</span>
        <span>{formatDate(endDate)}</span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-600">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm bg-green-400" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm bg-red-400" />
          <span>Booked</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm bg-gray-400" />
          <span>Expired</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm bg-blue-400 opacity-70" />
          <span>Your Selection</span>
        </div>
      </div>
    </div>
  );
};

export default SponsorshipTimeline;

// Named exports for unit / property-based testing
export { toPercent, subtractRanges, hasPreviewConflict, formatDate };
