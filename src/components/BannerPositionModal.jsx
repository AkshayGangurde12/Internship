/**
 * BannerPositionModal.jsx
 *
 * Full-screen modal that shows the 8-zone banner position grid with the
 * selected zone highlighted and the uploaded creative rendered inside it.
 *
 * Reuses the visual structure of AdPreviewModal (orange gradient header,
 * scale/opacity transition, sticky footer).
 *
 * Props:
 *   isOpen           — boolean: controls visibility
 *   onClose          — () => void: called when user closes the modal
 *   selectedPosition — string | null: canonical BannerPosition value
 *   previewImage     — string | null: base64 data URL of uploaded creative
 *   title            — string: ad title (unused in body but available for future use)
 *   brandName        — string: brand name (unused in body but available for future use)
 *   slots            — SlotAvailability[]: 8-element array from /api/ads/slots/:champId
 *
 * Requirements: 3.2, 3.3, 3.4, 3.6, 3.7, 9.3
 */

import BannerPositionPreview from './BannerPositionPreview';

// ─── Component ────────────────────────────────────────────────────────────────

const BannerPositionModal = ({
  isOpen,
  onClose,
  selectedPosition = null,
  previewImage     = null,
  title            = '',
  brandName        = '',
  slots            = [],
}) => {
  // Requirement 3.2 / 3.7: return null when closed — no DOM overhead
  if (!isOpen) return null;

  // ── Backdrop click handler ──────────────────────────────────────────────────
  const handleBackdropClick = (e) => {
    // Only close when clicking the backdrop itself, not the panel
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    /* Full-screen backdrop — closes on backdrop click */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm
                 transition-opacity duration-300 ease-in-out"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Banner Position Preview"
    >
      {/* Modal panel — smooth scale + opacity transition (Requirement 9.3) */}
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
              Banner Position
            </p>
            <h2 className="text-white font-bold text-xl leading-tight">
              Position Preview
            </h2>
          </div>
          {/* Close button — Requirement 3.7 */}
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

        {/* ── Body — full modal width BannerPositionPreview ──────────────────── */}
        <div className="p-6">
          <BannerPositionPreview
            selectedPosition={selectedPosition}
            previewImage={previewImage}
            slots={slots}
            loading={false}
            fallback={false}
          />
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

export default BannerPositionModal;
