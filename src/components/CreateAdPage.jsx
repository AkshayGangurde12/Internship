import { useMemo, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AdPreviewModal from './AdPreviewModal';

// ─── Pricing config ───────────────────────────────────────────────────────────
const PRICING = {
  DAILY:   { unitPrice: 100,  unitLabel: 'day',   min: 1, max: 30 },
  WEEKLY:  { unitPrice: 600,  unitLabel: 'week',  min: 1, max: 12 },
  MONTHLY: { unitPrice: 2000, unitLabel: 'month', min: 1, max: 12 },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function addMonths(date, n) {
  const d = new Date(date);
  d.setFullYear(d.getFullYear(), d.getMonth() + n, 1);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(new Date(date).getDate(), maxDay));
  return d;
}

function formatINR(value) {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
  } catch {
    return `₹${value}`;
  }
}

function toDateStr(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ─── Demo Payment Modal ───────────────────────────────────────────────────────
const DemoPaymentModal = ({ amount, onSuccess, onCancel }) => {
  const [step, setStep]         = useState('form');   // 'form' | 'processing' | 'success'
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry]     = useState('');
  const [cvv, setCvv]           = useState('');
  const [name, setName]         = useState('');
  const [error, setError]       = useState('');

  const formatCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const formatExpiry = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  const handlePay = () => {
    setError('');
    const raw = cardNumber.replace(/\s/g, '');
    if (raw.length < 16)          { setError('Enter a valid 16-digit card number.'); return; }
    if (expiry.length < 5)        { setError('Enter a valid expiry (MM/YY).'); return; }
    if (cvv.replace(/\D/g,'').length < 3) { setError('Enter a valid 3-digit CVV.'); return; }
    if (!name.trim())             { setError('Enter the cardholder name.'); return; }

    setStep('processing');
    // Simulate a 2-second processing delay
    setTimeout(() => {
      setStep('success');
      setTimeout(() => onSuccess(), 1500);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-orange-600 to-orange-500 px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-white/80 text-xs uppercase tracking-wider">Demo Payment</p>
            <p className="text-white font-bold text-xl">{formatINR(amount)}</p>
          </div>
          <div className="bg-white/20 rounded-full px-3 py-1 text-white text-xs font-semibold">
            🔒 Secure
          </div>
        </div>

        <div className="px-6 py-5">
          {/* DEMO notice */}
          <div className="mb-4 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700">
            <span>⚠️</span>
            <span><strong>Demo mode</strong> — no real money is charged. Use any card details.</span>
          </div>

          {step === 'form' && (
            <>
              {/* Card number */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCard(e.target.value))}
                  placeholder="4242 4242 4242 4242"
                  maxLength={19}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 transition-all"
                />
              </div>

              {/* Expiry + CVV */}
              <div className="flex gap-3 mb-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">Expiry</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    placeholder="MM/YY"
                    maxLength={5}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 transition-all"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">CVV</label>
                  <input
                    type="password"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    placeholder="•••"
                    maxLength={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 transition-all"
                  />
                </div>
              </div>

              {/* Name */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">Cardholder Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 transition-all"
                />
              </div>

              {error && (
                <p className="text-red-500 text-xs mb-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}

              <div className="flex gap-3 mt-2">
                <button
                  onClick={onCancel}
                  className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePay}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-xl text-sm font-semibold hover:from-orange-700 hover:to-orange-600 shadow-lg shadow-orange-200 transition-all"
                >
                  Pay {formatINR(amount)}
                </button>
              </div>
            </>
          )}

          {step === 'processing' && (
            <div className="py-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-200 border-t-orange-500 mx-auto mb-4"></div>
              <p className="text-gray-700 font-semibold">Processing payment…</p>
              <p className="text-gray-400 text-sm mt-1">Please wait</p>
            </div>
          )}

          {step === 'success' && (
            <div className="py-8 text-center">
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-green-500 text-3xl">✓</span>
              </div>
              <p className="text-gray-800 font-bold text-lg">Payment Successful!</p>
              <p className="text-gray-400 text-sm mt-1">Creating your ad…</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Success Modal ────────────────────────────────────────────────────────────
const SuccessModal = ({ ad, onClose, championshipName }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <span className="text-green-500 text-4xl">✓</span>
      </div>
      <h2 className="text-xl font-bold text-gray-800 mb-1">Ad Created!</h2>
      <p className="text-gray-500 text-sm mb-4">
        {ad.championshipId ? 'Your ad has been submitted for review.' : 'Your ad is now live and running.'}
      </p>

      <div className="bg-gray-50 rounded-xl p-4 text-left text-sm mb-5 space-y-2">
        <div className="flex justify-between">
          <span className="text-gray-500">Plan</span>
          <span className="font-semibold text-gray-800">{ad.subscriptionType}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Duration</span>
          <span className="font-semibold text-gray-800">{ad.durationValue} {ad.subscriptionType === 'DAILY' ? 'day(s)' : ad.subscriptionType === 'WEEKLY' ? 'week(s)' : 'month(s)'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Total Paid</span>
          <span className="font-bold text-orange-600">{formatINR(ad.totalPrice)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Expires</span>
          <span className="font-semibold text-gray-800">{toDateStr(ad.endDate)}</span>
        </div>
        {championshipName && (
          <div className="flex justify-between">
            <span className="text-gray-500">Championship</span>
            <span className="font-semibold text-gray-800">{championshipName}</span>
          </div>
        )}
        {ad.championshipId && (
          <div className="flex justify-between">
            <span className="text-gray-500">Status</span>
            <span className="font-semibold text-amber-600">Pending Review</span>
          </div>
        )}
      </div>

      <button
        onClick={onClose}
        className="w-full py-3 bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-xl font-semibold hover:from-orange-700 hover:to-orange-600 transition-all shadow-lg shadow-orange-200"
      >
        Done
      </button>
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const CreateAdPage = () => {
  const location   = useLocation();
  const navigate   = useNavigate();
  const sponsorship = location.state?.fromSponsorship ? location.state : null;

  const [title, setTitle]           = useState('');
  const [brandName, setBrandName]   = useState('');
  const [errors, setErrors]         = useState({});
  const [url, setUrl]               = useState('');
  const [description, setDescription] = useState('');
  const [subscriptionType, setSubscriptionType] = useState('DAILY');
  const [durationValue, setDurationValue]       = useState(1);
  const [startDate, setStartDate]   = useState(sponsorship ? sponsorship.startDate : '');
  const [previewImage, setPreviewImage] = useState(null);
  const fileInputRef = useRef(null);

  const [showPayModal, setShowPayModal] = useState(false);
  const [createdAd, setCreatedAd]       = useState(null);
  const [submitting, setSubmitting]     = useState(false);

  // ── Preview state ──────────────────────────────────────────────────────────
  const [previewOpen, setPreviewOpen]     = useState(false);
  const [previewSlots, setPreviewSlots]   = useState([]);
  const [previewWarning, setPreviewWarning] = useState('');

  const plan = PRICING[subscriptionType] || PRICING.DAILY;

  const computed = useMemo(() => {
    const sd = startDate ? new Date(startDate) : null;
    const n  = Number(durationValue);
    if (!sd || Number.isNaN(sd.getTime()) || !Number.isFinite(n) || n <= 0) {
      return { endDate: null, totalPrice: null };
    }
    let end;
    if (subscriptionType === 'DAILY')        { end = new Date(sd); end.setDate(end.getDate() + n); }
    else if (subscriptionType === 'WEEKLY')  { end = new Date(sd); end.setDate(end.getDate() + n * 7); }
    else                                     { end = addMonths(sd, n); }
    return { endDate: end, totalPrice: plan.unitPrice * n };
  }, [subscriptionType, durationValue, startDate, plan.unitPrice]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, creative: 'File size must be under 10 MB' }));
      return;
    }
    setErrors(prev => ({ ...prev, creative: null }));
    const reader = new FileReader();
    reader.onload = () => setPreviewImage(reader.result);
    reader.readAsDataURL(file);
  };

  // Validate form fields
  const validate = () => {
    const e = {};
    if (!title.trim())     e.title     = 'Ad title is required';
    if (!brandName.trim()) e.brandName = 'Brand name is required';
    if (!url.trim())       e.url       = 'Campaign URL is required';
    if (!startDate)        e.startDate = 'Start date is required';
    const n = Number(durationValue);
    if (!Number.isFinite(n) || n < plan.min || n > plan.max) {
      e.duration = 'Duration out of range';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Preview Ad handler ────────────────────────────────────────────────────
  const DEFAULT_PREVIEW_SLOTS = [
    { slotId: 'header',  label: 'Header Banner', isBooked: false, isAvailable: true, bookedBy: null },
    { slotId: 'sidebar', label: 'Sidebar',        isBooked: false, isAvailable: true, bookedBy: null },
    { slotId: 'content', label: 'Content Area',   isBooked: false, isAvailable: true, bookedBy: null },
    { slotId: 'footer',  label: 'Footer Banner',  isBooked: false, isAvailable: true, bookedBy: null },
  ];

  const handlePreviewClick = async () => {
    // Requirement 1.2: validate title and brand name before opening
    if (!title.trim() || !brandName.trim()) {
      setPreviewWarning('Fill in title and brand name to preview');
      return;
    }
    setPreviewWarning('');

    let slots = DEFAULT_PREVIEW_SLOTS;

    // Requirement 1.3: fetch slot availability if a championship is selected
    if (sponsorship?.championshipId) {
      try {
        const token = localStorage.getItem('authToken');
        const res = await fetch(
          `http://localhost:5000/api/ads/slots/${sponsorship.championshipId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.slots)) {
            slots = data.slots;
          }
        }
        // Requirement 1.4: on non-200 or failure, fall through to default slots
      } catch {
        // Network error — use fallback slots
      }
    }

    // Annotate each slot with isSelected flag
    const selectedSlot = sponsorship?.selectedSlot || null;
    const annotatedSlots = slots.map((slot) => ({
      ...slot,
      isSelected: slot.slotId === selectedSlot,
    }));

    setPreviewSlots(annotatedSlots);
    setPreviewOpen(true);
  };

  // Validate form and open demo payment modal
  const handlePayClick = () => {
    if (!localStorage.getItem('authToken')) { alert('Login required.'); return; }
    if (!validate()) return;
    if (computed.totalPrice == null) { alert('Could not compute total price.'); return; }
    setErrors({});
    setShowPayModal(true);
  };

  // Called by DemoPaymentModal after the fake payment succeeds
  const handlePaymentSuccess = async () => {
    setShowPayModal(false);
    setSubmitting(true);
    try {
      const token = localStorage.getItem('authToken');
      const demoOrderId   = `demo_order_${Date.now()}`;
      const demoPaymentId = `demo_pay_${Date.now()}`;

      // Step 1: create demo order
      const orderRes = await fetch('http://localhost:5000/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: computed.totalPrice * 100, currency: 'INR', receipt: demoOrderId }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) throw new Error(orderData.message || 'Order creation failed');

      // Step 2: verify and create ad
      const verifyRes = await fetch('http://localhost:5000/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          demo_order_id:   orderData.order.id,
          demo_payment_id: demoPaymentId,
          title,
          brandName,
          championshipId: sponsorship ? sponsorship.championshipId : undefined,
          url,
          description,
          subscriptionType,
          durationValue: Number(durationValue),
          startDate,
          creativeImageDataUrl: previewImage,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.success) throw new Error(verifyData.message || 'Ad creation failed');

      setCreatedAd(verifyData.ad);
    } catch (err) {
      console.error(err);
      alert(`Failed to create ad: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 p-4">
      {/* Demo payment modal */}
      {showPayModal && (
        <DemoPaymentModal
          amount={computed.totalPrice}
          onSuccess={handlePaymentSuccess}
          onCancel={() => setShowPayModal(false)}
        />
      )}

      {/* Success modal */}
      {createdAd && (
        <SuccessModal
          ad={createdAd}
          championshipName={sponsorship?.championshipName}
          onClose={() => { setCreatedAd(null); navigate('/dashboard'); }}
        />
      )}

      {/* Ad Preview Modal — Requirement 1.1, 1.3, 1.4, 1.5, 1.6 */}
      <AdPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        formData={{
          title,
          brandName,
          url,
          previewImage,
          championshipName: sponsorship?.championshipName,
          slotId: sponsorship?.selectedSlot,
          subscriptionType,
          startDate,
          endDate: computed.endDate,
          totalPrice: computed.totalPrice,
        }}
        slots={previewSlots}
      />

      <h1 className="text-3xl font-bold mb-6 bg-gradient-to-r from-orange-600 to-orange-800 bg-clip-text text-transparent">
        Create New Ad
      </h1>

      <div className="flex flex-wrap gap-10">
        {/* ── Left: Form ── */}
        <div className="flex-1 min-w-[300px]">

          {/* Championship context banner */}
          {sponsorship && (
            <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-xl">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-orange-500 text-lg">🏆</span>
                <h2 className="font-bold text-orange-800 text-base">Sponsorship Booking</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-gray-500 block">Championship</span>
                  <span className="font-semibold text-gray-800">{sponsorship.championshipName}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Category</span>
                  <span className="font-semibold text-gray-800">{sponsorship.category}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Duration</span>
                  <span className="font-semibold text-gray-800">
                    {new Date(sponsorship.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    {' → '}
                    {new Date(sponsorship.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Ad Title */}
          <label className="block font-semibold text-sm mb-2 text-orange-800 uppercase tracking-wider">Ad Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter ad title"
            className="w-full px-4 py-3 mb-1 border border-orange-300 rounded-xl text-sm shadow-lg shadow-orange-100 focus:border-orange-500 focus:outline-none transition-all bg-white text-gray-700"
          />
          {errors.title && <p className="text-red-500 text-xs mb-4">{errors.title}</p>}

          {/* Brand Name */}
          <label className="block font-semibold text-sm mb-2 text-orange-800 uppercase tracking-wider">Brand Name *</label>
          <input
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Enter brand name"
            className="w-full px-4 py-3 mb-1 border border-orange-300 rounded-xl text-sm shadow-lg shadow-orange-100 focus:border-orange-500 focus:outline-none transition-all bg-white text-gray-700"
          />
          {errors.brandName && <p className="text-red-500 text-xs mb-4">{errors.brandName}</p>}

          {/* URL */}
          <label className="block font-semibold text-sm mb-2 text-orange-800 uppercase tracking-wider">URL</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://yourwebsite.com"
            className="w-full px-4 py-3 mb-1 border border-orange-300 rounded-xl text-sm shadow-lg shadow-orange-100 focus:border-orange-500 focus:outline-none transition-all bg-white text-gray-700"
          />
          {errors.url && <p className="text-red-500 text-xs mb-4">{errors.url}</p>}

          {/* Description */}
          <label className="block font-semibold text-sm mb-2 text-orange-800 uppercase tracking-wider">Ad Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter ad description"
            className="w-full px-4 py-3 mb-5 border border-orange-300 rounded-xl text-sm shadow-lg shadow-orange-100 focus:border-orange-500 focus:outline-none transition-all min-h-[100px] bg-white text-gray-700"
          />

          {/* Subscription plan */}
          <div className="border border-orange-200 bg-gradient-to-br from-orange-50 to-white rounded-2xl p-4 mb-6">
            <h2 className="font-bold text-orange-900 mb-3">Subscription Plan</h2>
            <div className="flex gap-5 flex-wrap mb-4">
              <div className="flex-1 min-w-[180px]">
                <label className="block font-semibold text-xs mb-2 text-orange-800 uppercase tracking-wider">Plan</label>
                <select
                  value={subscriptionType}
                  onChange={(e) => { setSubscriptionType(e.target.value); setDurationValue(1); }}
                  className="w-full px-4 py-3 border border-orange-300 rounded-xl text-sm focus:border-orange-500 focus:outline-none bg-white text-gray-700"
                >
                  <option value="DAILY">Daily (₹100/day)</option>
                  <option value="WEEKLY">Weekly (₹600/week)</option>
                  <option value="MONTHLY">Monthly (₹2000/month)</option>
                </select>
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="block font-semibold text-xs mb-2 text-orange-800 uppercase tracking-wider">Duration ({plan.unitLabel}s)</label>
                <input
                  type="number"
                  value={durationValue}
                  min={plan.min}
                  max={plan.max}
                  onChange={(e) => setDurationValue(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-4 py-3 border border-orange-300 rounded-xl text-sm focus:border-orange-500 focus:outline-none bg-white text-gray-700"
                />
                <div className="text-xs text-gray-500 mt-1">Allowed: {plan.min}–{plan.max}</div>
              </div>
              <div className="flex-1 min-w-[160px]">
                <label className="block font-semibold text-xs mb-2 text-orange-800 uppercase tracking-wider">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 border border-orange-300 rounded-xl text-sm focus:border-orange-500 focus:outline-none bg-white text-gray-700"
                />
                {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-orange-100">
                <div className="text-xs text-gray-500">Total Price</div>
                <div className="font-bold text-orange-900">{computed.totalPrice != null ? formatINR(computed.totalPrice) : '—'}</div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-orange-100">
                <div className="text-xs text-gray-500">Expiry Date</div>
                <div className="font-bold text-orange-900">{computed.endDate ? toDateStr(computed.endDate) : '—'}</div>
              </div>
            </div>
          </div>

          {/* Ad Creative */}
          <label className="block font-semibold text-sm mb-2 text-orange-800 uppercase tracking-wider">Ad Creative</label>
          <div
            className="border-2 border-dashed border-orange-300 bg-gradient-to-br from-orange-50 to-orange-100 p-10 rounded-2xl text-center text-orange-600 mb-8 cursor-pointer hover:border-orange-400 hover:shadow-xl transition-all relative overflow-hidden"
            onClick={() => fileInputRef.current.click()}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-600 to-orange-300"></div>
            <div className="font-bold text-orange-800 text-base">📁 Upload Ad Creative</div>
            <div className="text-gray-500 text-sm mt-1">Click to upload an image</div>
          </div>
          <input type="file" ref={fileInputRef} accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" onChange={handleImageUpload} className="hidden" />
          {errors.creative && <p className="text-red-500 text-xs mt-2">{errors.creative}</p>}

          {/* Action buttons — Preview Ad + Pay & Submit */}
          <div className="flex flex-wrap gap-3 mt-2">
            {/* Preview Ad button — Requirement 1.1, 1.2 */}
            <button
              type="button"
              onClick={handlePreviewClick}
              className="bg-white border-2 border-orange-400 text-orange-600 px-7 py-3.5 text-sm font-semibold rounded-xl shadow-md hover:bg-orange-50 hover:border-orange-500 hover:shadow-lg transition-all flex items-center gap-2 uppercase tracking-wider"
            >
              👁️ Preview Ad
            </button>

            {/* Submit button */}
            <button
              onClick={handlePayClick}
              disabled={submitting}
              className="bg-gradient-to-r from-orange-600 to-orange-500 text-white px-7 py-3.5 text-sm font-semibold rounded-xl shadow-lg shadow-orange-300 hover:from-orange-700 hover:to-orange-600 hover:shadow-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2 uppercase tracking-wider"
            >
              {submitting ? (
                <><span className="animate-spin">⏳</span> Processing…</>
              ) : (
                <>💳 Pay &amp; Submit Ad</>
              )}
            </button>
          </div>

          {/* Inline warning for preview validation — Requirement 1.2 */}
          {previewWarning && (
            <p className="text-amber-600 text-xs mt-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              ⚠️ {previewWarning}
            </p>
          )}
        </div>

        {/* ── Right: Mobile Preview ── */}
        <div className="w-[360px] min-w-[280px] flex items-center justify-center">
          <div className="w-[300px] h-[600px] bg-gradient-to-br from-white to-gray-50 rounded-3xl border-2 border-orange-300 flex flex-col overflow-hidden relative shadow-xl shadow-orange-200">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-600 to-orange-300 z-10"></div>
            <div className="bg-gradient-to-r from-orange-600 to-orange-500 text-white px-4 py-3.5 flex items-center text-base font-semibold">
              <span className="mr-3 text-lg">☰</span> Championships
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 px-4 py-3.5">
              <input type="text" placeholder="Search" className="w-full px-3 py-2.5 text-sm rounded-lg border border-orange-300 bg-white focus:outline-none" />
            </div>
            <div className="h-[180px] bg-gradient-to-br from-orange-50 to-orange-100 mx-4 my-3.5 rounded-xl overflow-hidden flex items-center justify-center border border-orange-300 shadow-lg">
              {previewImage ? (
                <img src={previewImage} alt="Ad Preview" className="w-full h-full object-cover rounded-xl" />
              ) : (
                <div className="text-orange-400 text-center p-4">
                  <div className="text-4xl mb-2">🖼️</div>
                  <div className="text-sm">Ad Preview</div>
                </div>
              )}
            </div>
            <div className="flex justify-around px-4 py-3.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-[80px] h-[30px] bg-gradient-to-r from-orange-300 to-orange-200 rounded-2xl"></div>
              ))}
            </div>
            {[1, 2].map((i) => (
              <div key={i} className="h-[100px] bg-gradient-to-br from-orange-50 to-orange-100 mx-3.5 my-2 border border-orange-300 rounded-xl"></div>
            ))}
            <div className="w-[60px] h-1 bg-gradient-to-r from-orange-600 to-orange-300 rounded-full mx-auto my-3.5"></div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default CreateAdPage;
