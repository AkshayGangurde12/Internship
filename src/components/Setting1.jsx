import { useState, useEffect } from 'react';

const API = 'http://localhost:5000';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('authToken') || ''}`,
});

// ─── Toast ────────────────────────────────────────────────────────────────────
const Toast = ({ toasts }) => (
  <div className="fixed top-5 right-5 z-50 flex flex-col gap-2">
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium flex items-center gap-2 transition-all duration-300 ${
          t.type === 'success' ? 'bg-orange-500' : 'bg-red-500'
        }`}
      >
        <span>{t.type === 'success' ? '✅' : '❌'}</span>
        {t.message}
      </div>
    ))}
  </div>
);

// ─── Toggle ───────────────────────────────────────────────────────────────────
const Toggle = ({ checked, onChange }) => (
  <label className="relative inline-block w-12 h-6 cursor-pointer">
    <input type="checkbox" checked={checked} onChange={onChange} className="opacity-0 w-0 h-0" />
    <span
      className={`absolute inset-0 rounded-full transition-colors duration-300 ${
        checked ? 'bg-orange-500' : 'bg-gray-300'
      }`}
    />
    <span
      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${
        checked ? 'translate-x-6' : 'translate-x-0'
      }`}
    />
  </label>
);

// ─── Card ─────────────────────────────────────────────────────────────────────
const Card = ({ title, icon, children }) => (
  <div className="bg-white rounded-2xl shadow-md border border-orange-100 overflow-hidden">
    <div className="h-1 bg-gradient-to-r from-orange-500 to-orange-400" />
    <div className="p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
        <span className="text-orange-500">{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  </div>
);

// ─── Input ────────────────────────────────────────────────────────────────────
const Input = ({ label, ...props }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
      {label}
    </label>
    <input
      {...props}
      className="w-full px-4 py-3 border-2 border-orange-100 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-orange-400 focus:bg-orange-50 transition-all"
    />
  </div>
);

// ─── SaveBtn ──────────────────────────────────────────────────────────────────
const SaveBtn = ({ onClick, label = 'Save Changes' }) => (
  <button
    onClick={onClick}
    className="mt-5 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
  >
    {label}
  </button>
);

// ─── Nav items ────────────────────────────────────────────────────────────────
const NAV = [
  { id: 'profile',       label: 'Profile',          icon: '👤' },
  { id: 'payment',       label: 'Payment',           icon: '💳' },
  { id: 'api',           label: 'API & Integration', icon: '🔌' },
  { id: 'ads',           label: 'Advertisement',     icon: '📢' },
  { id: 'notifications', label: 'Notifications',     icon: '🔔' },
  { id: 'security',      label: 'Security',          icon: '🔒' },
  { id: 'analytics',     label: 'Analytics',         icon: '📊' },
];

// ─── Main Component ───────────────────────────────────────────────────────────
const Settings = () => {
  const [activeSection, setActiveSection] = useState('profile');
  const [toasts, setToasts] = useState([]);

  // ── state ──
  const [profile, setProfile] = useState({
    adminName: '',
    email: '',
    phone: '',
    companyName: '',
    logoUrl: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Load user info from backend (or fall back to localStorage) on mount
  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await fetch(`${API}/api/auth/me`, { headers: authHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            const u = data.user;
            setProfile((p) => ({
              ...p,
              adminName:   u.name        || '',
              email:       u.email       || '',
              phone:       u.phone       || u.mobileNo || '',
              companyName: u.companyName || '',
              logoUrl:     u.logoUrl     || '',
            }));
            return;
          }
        }
      } catch {
        // network error — fall through to localStorage
      }
      // Fallback: use data stored at login time
      try {
        const stored = JSON.parse(localStorage.getItem('userInfo') || '{}');
        setProfile((p) => ({
          ...p,
          adminName:   stored.name        || '',
          email:       stored.email       || '',
          phone:       stored.mobileNo    || '',
          companyName: stored.companyName || '',
        }));
      } catch {
        // nothing to do
      }
    };
    loadUser();
  }, []);

  const [payment, setPayment] = useState({
    razorpayKeyId: 'rzp_test_xxxxxxxxxxxx',
    razorpaySecret: '',
    paymentStatus: 'Active',
  });

  const [transactions] = useState([
    { id: 'TXN001', date: '2025-05-10', amount: '₹1,900', status: 'Success', desc: 'Daily Ad – 19 days' },
    { id: 'TXN002', date: '2025-05-05', amount: '₹600',   status: 'Success', desc: 'Weekly Ad – 1 week' },
    { id: 'TXN003', date: '2025-04-28', amount: '₹2,000', status: 'Refunded', desc: 'Monthly Ad – 1 month' },
  ]);

  const [api, setApi] = useState({
    apiKey: 'bp_' + 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4',
    domainWhitelist: 'yourbrand.com, shop.yourbrand.com',
    embedCode: '<script src="https://cdn.brandportal.io/widget.js" data-key="YOUR_KEY"></script>',
    externalUrl: '',
  });

  const [adSettings, setAdSettings] = useState({
    defaultPrice: 100,
    dailyPrice: 100,
    weeklyPrice: 600,
    monthlyPrice: 2000,
    slotsAvailable: true,
    autoExpiry: true,
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    paymentAlerts: true,
    adExpiryReminders: true,
    bookingConfirmations: true,
  });

  const [security, setSecurity] = useState({
    twoFactor: false,
    sessionTimeout: '30',
  });

  const [loginActivity] = useState([
    { device: 'Chrome / Windows', ip: '192.168.1.10', time: '2025-05-16 22:31', status: 'Active' },
    { device: 'Firefox / Android', ip: '103.21.58.4',  time: '2025-05-15 10:12', status: 'Ended' },
    { device: 'Safari / iPhone',   ip: '49.36.12.88',  time: '2025-05-14 08:45', status: 'Ended' },
  ]);

  const [analytics, setAnalytics] = useState({
    impressionTracking: true,
    clickTracking: true,
    ctrAnalytics: true,
    exportReports: false,
  });

  // ── helpers ──
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  };

  const handleSave = (section) => {
    showToast(`${section} settings saved successfully!`);
  };

  // Save profile info to backend
  const handleSaveProfile = async () => {
    try {
      const res = await fetch(`${API}/api/auth/update-profile`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          name:        profile.adminName,
          phone:       profile.phone,
          companyName: profile.companyName,
          logoUrl:     profile.logoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to save');
      // Keep localStorage in sync
      const stored = JSON.parse(localStorage.getItem('userInfo') || '{}');
      localStorage.setItem('userInfo', JSON.stringify({ ...stored, ...data.user }));
      showToast('Profile saved successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to save profile', 'error');
    }
  };

  // Update password via backend
  const handleUpdatePassword = async () => {
    if (!profile.currentPassword) return showToast('Current password is required', 'error');
    if (!profile.newPassword)     return showToast('New password is required', 'error');
    if (profile.newPassword !== profile.confirmPassword) return showToast('Passwords do not match', 'error');
    if (profile.newPassword.length < 6) return showToast('Password must be at least 6 characters', 'error');
    try {
      const res = await fetch(`${API}/api/auth/update-password`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          currentPassword: profile.currentPassword,
          newPassword:     profile.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to update password');
      setProfile((p) => ({ ...p, currentPassword: '', newPassword: '', confirmPassword: '' }));
      showToast('Password updated successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to update password', 'error');
    }
  };

  const generateApiKey = () => {
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    setApi((prev) => ({ ...prev, apiKey: 'bp_' + hex }));
    showToast('New API key generated!');
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!'));
  };

  const exportCSV = () => {
    const rows = [
      ['Transaction ID', 'Date', 'Amount', 'Status', 'Description'],
      ...transactions.map((t) => [t.id, t.date, t.amount, t.status, t.desc]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV exported!');
  };

  // ── section renderers ──
  const renderProfile = () => (
    <div className="space-y-5">
      <Card title="Profile Information" icon="👤">
        <div className="flex items-center gap-5 mb-5">
          <div className="w-20 h-20 rounded-full bg-orange-100 border-2 border-orange-300 flex items-center justify-center text-3xl text-orange-500 overflow-hidden">
            {profile.logoUrl ? (
              <img src={profile.logoUrl} alt="logo" className="w-full h-full object-cover" />
            ) : '🏢'}
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Company Logo</p>
            <label className="cursor-pointer bg-orange-50 border border-orange-300 text-orange-600 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-orange-100 transition-colors">
              Upload Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => setProfile((p) => ({ ...p, logoUrl: ev.target.result }));
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Admin Name"    value={profile.adminName}   onChange={(e) => setProfile((p) => ({ ...p, adminName:   e.target.value }))} placeholder="Your name" />
          <Input label="Email Address" type="email" value={profile.email} readOnly placeholder="your@email.com" className="w-full px-4 py-3 border-2 border-orange-100 rounded-xl text-sm text-gray-500 bg-gray-50 cursor-not-allowed" />
          <Input label="Company Name"  value={profile.companyName} onChange={(e) => setProfile((p) => ({ ...p, companyName: e.target.value }))} placeholder="Your company" />
          <Input label="Phone Number"  type="tel" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" />
        </div>
        <SaveBtn onClick={handleSaveProfile} />
      </Card>

      <Card title="Change Password" icon="🔑">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input label="Current Password" type="password" value={profile.currentPassword} onChange={(e) => setProfile((p) => ({ ...p, currentPassword: e.target.value }))} placeholder="••••••••" />
          <Input label="New Password"     type="password" value={profile.newPassword}     onChange={(e) => setProfile((p) => ({ ...p, newPassword:     e.target.value }))} placeholder="••••••••" />
          <Input label="Confirm Password" type="password" value={profile.confirmPassword} onChange={(e) => setProfile((p) => ({ ...p, confirmPassword: e.target.value }))} placeholder="••••••••" />
        </div>
        <SaveBtn label="Update Password" onClick={handleUpdatePassword} />
      </Card>
    </div>
  );

  const renderPayment = () => (
    <div className="space-y-5">
      <Card title="Razorpay Configuration" icon="💳">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Razorpay Key ID" value={payment.razorpayKeyId} onChange={(e) => setPayment((p) => ({ ...p, razorpayKeyId: e.target.value }))} />
          <Input label="Razorpay Secret" type="password" value={payment.razorpaySecret} onChange={(e) => setPayment((p) => ({ ...p, razorpaySecret: e.target.value }))} placeholder="••••••••••••" />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className="text-sm text-gray-600 font-medium">Payment Status:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${payment.paymentStatus === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {payment.paymentStatus}
          </span>
        </div>
        <SaveBtn onClick={() => handleSave('Payment')} />
      </Card>

      <Card title="Transaction History" icon="📋">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-orange-100">
                <th className="text-left py-2 px-3 text-gray-500 font-semibold">ID</th>
                <th className="text-left py-2 px-3 text-gray-500 font-semibold">Date</th>
                <th className="text-left py-2 px-3 text-gray-500 font-semibold">Amount</th>
                <th className="text-left py-2 px-3 text-gray-500 font-semibold">Description</th>
                <th className="text-left py-2 px-3 text-gray-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b border-orange-50 hover:bg-orange-50 transition-colors">
                  <td className="py-2 px-3 font-mono text-xs text-gray-600">{t.id}</td>
                  <td className="py-2 px-3 text-gray-600">{t.date}</td>
                  <td className="py-2 px-3 font-semibold text-orange-600">{t.amount}</td>
                  <td className="py-2 px-3 text-gray-600">{t.desc}</td>
                  <td className="py-2 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${t.status === 'Success' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button onClick={exportCSV} className="mt-4 text-sm text-orange-600 border border-orange-300 px-4 py-2 rounded-lg hover:bg-orange-50 transition-colors font-medium">
          ⬇ Export CSV
        </button>
      </Card>
    </div>
  );

  const renderApi = () => (
    <div className="space-y-5">
      <Card title="API Keys" icon="🔑">
        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Your API Key</label>
          <div className="flex gap-2">
            <input readOnly value={api.apiKey} className="flex-1 px-4 py-3 border-2 border-orange-100 rounded-xl text-sm bg-gray-50 font-mono text-gray-600" />
            <button onClick={() => copyToClipboard(api.apiKey)} className="px-4 py-2 bg-orange-50 border border-orange-300 text-orange-600 rounded-xl text-sm font-semibold hover:bg-orange-100 transition-colors">Copy</button>
            <button onClick={generateApiKey} className="px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors">Regenerate</button>
          </div>
        </div>
        <Input label="Domain Whitelist (comma-separated)" value={api.domainWhitelist} onChange={(e) => setApi((p) => ({ ...p, domainWhitelist: e.target.value }))} placeholder="yourdomain.com, app.yourdomain.com" />
        <div className="mt-4">
          <Input label="External Website URL" type="url" value={api.externalUrl} onChange={(e) => setApi((p) => ({ ...p, externalUrl: e.target.value }))} placeholder="https://yourwebsite.com" />
        </div>
        <SaveBtn onClick={() => handleSave('API')} />
      </Card>

      <Card title="Widget Embed Code" icon="🧩">
        <p className="text-sm text-gray-500 mb-3">Copy this snippet and paste it before the closing <code className="bg-gray-100 px-1 rounded">&lt;/body&gt;</code> tag on your website.</p>
        <div className="relative">
          <textarea
            readOnly
            value={api.embedCode}
            rows={3}
            className="w-full px-4 py-3 border-2 border-orange-100 rounded-xl text-sm bg-gray-50 font-mono text-gray-600 resize-none"
          />
          <button
            onClick={() => copyToClipboard(api.embedCode)}
            className="absolute top-2 right-2 px-3 py-1 bg-orange-500 text-white text-xs rounded-lg hover:bg-orange-600 transition-colors"
          >
            Copy
          </button>
        </div>
      </Card>
    </div>
  );

  const renderAds = () => (
    <Card title="Advertisement Settings" icon="📢">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <Input label="Default Ad Price (₹)" type="number" value={adSettings.defaultPrice} onChange={(e) => setAdSettings((p) => ({ ...p, defaultPrice: Number(e.target.value) }))} />
        <Input label="Daily Price (₹ / day)" type="number" value={adSettings.dailyPrice} onChange={(e) => setAdSettings((p) => ({ ...p, dailyPrice: Number(e.target.value) }))} />
        <Input label="Weekly Price (₹ / week)" type="number" value={adSettings.weeklyPrice} onChange={(e) => setAdSettings((p) => ({ ...p, weeklyPrice: Number(e.target.value) }))} />
        <Input label="Monthly Price (₹ / month)" type="number" value={adSettings.monthlyPrice} onChange={(e) => setAdSettings((p) => ({ ...p, monthlyPrice: Number(e.target.value) }))} />
      </div>

      <div className="space-y-4 border-t border-orange-100 pt-4">
        {[
          { key: 'slotsAvailable', label: 'Slot Availability', desc: 'Allow new ad slot bookings' },
          { key: 'autoExpiry',     label: 'Auto Ad Expiry',    desc: 'Automatically expire ads past their end date' },
        ].map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-700">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
            <Toggle
              checked={adSettings[key]}
              onChange={() => setAdSettings((p) => ({ ...p, [key]: !p[key] }))}
            />
          </div>
        ))}
      </div>
      <SaveBtn onClick={() => {
        if (adSettings.dailyPrice > adSettings.weeklyPrice || adSettings.weeklyPrice > adSettings.monthlyPrice) {
          return showToast('Pricing must be: Daily ≤ Weekly ≤ Monthly', 'error');
        }
        handleSave('Advertisement');
      }} />
    </Card>
  );

  const renderNotifications = () => (
    <Card title="Notification Preferences" icon="🔔">
      <div className="space-y-4">
        {[
          { key: 'emailNotifications',  label: 'Email Notifications',   desc: 'Receive general notifications via email' },
          { key: 'paymentAlerts',        label: 'Payment Alerts',         desc: 'Get notified on payment success or failure' },
          { key: 'adExpiryReminders',    label: 'Ad Expiry Reminders',    desc: 'Reminder before your ads expire' },
          { key: 'bookingConfirmations', label: 'Booking Confirmations',  desc: 'Confirmation emails for new bookings' },
        ].map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between py-3 border-b border-orange-50 last:border-0">
            <div>
              <p className="text-sm font-semibold text-gray-700">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
            <Toggle
              checked={notifications[key]}
              onChange={() => setNotifications((p) => ({ ...p, [key]: !p[key] }))}
            />
          </div>
        ))}
      </div>
      <SaveBtn onClick={() => handleSave('Notification')} />
    </Card>
  );

  const renderSecurity = () => (
    <div className="space-y-5">
      <Card title="Security Settings" icon="🔒">
        <div className="space-y-4 mb-4">
          <div className="flex items-center justify-between py-3 border-b border-orange-50">
            <div>
              <p className="text-sm font-semibold text-gray-700">Two-Factor Authentication</p>
              <p className="text-xs text-gray-400">Add an extra layer of security to your account</p>
            </div>
            <Toggle
              checked={security.twoFactor}
              onChange={() => setSecurity((p) => ({ ...p, twoFactor: !p.twoFactor }))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">JWT Session Timeout (minutes)</label>
            <select
              value={security.sessionTimeout}
              onChange={(e) => setSecurity((p) => ({ ...p, sessionTimeout: e.target.value }))}
              className="w-full px-4 py-3 border-2 border-orange-100 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all"
            >
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">1 hour</option>
              <option value="1440">24 hours</option>
            </select>
          </div>
        </div>
        <SaveBtn onClick={() => handleSave('Security')} />
      </Card>

      <Card title="Login Activity" icon="📍">
        <div className="space-y-3">
          {loginActivity.map((session, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-orange-50 rounded-xl">
              <div>
                <p className="text-sm font-semibold text-gray-700">{session.device}</p>
                <p className="text-xs text-gray-400">{session.ip} · {session.time}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${session.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {session.status}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Device History" icon="💻">
        <div className="space-y-2">
          {loginActivity.map((session, i) => (
            <div key={i} className="flex items-center gap-3 p-3 border border-orange-100 rounded-xl">
              <span className="text-2xl">{session.device.includes('iPhone') || session.device.includes('Android') ? '📱' : '🖥️'}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-700">{session.device}</p>
                <p className="text-xs text-gray-400">Last seen: {session.time}</p>
              </div>
              {session.status !== 'Active' && (
                <button className="text-xs text-red-400 hover:text-red-600 font-medium">Remove</button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  const renderAnalytics = () => (
    <Card title="Analytics Preferences" icon="📊">
      <div className="space-y-4 mb-5">
        {[
          { key: 'impressionTracking', label: 'Ad Impressions Tracking', desc: 'Track how many times ads are viewed' },
          { key: 'clickTracking',       label: 'Click Tracking',           desc: 'Track clicks on your ads' },
          { key: 'ctrAnalytics',        label: 'CTR Analytics',            desc: 'Calculate click-through rate automatically' },
          { key: 'exportReports',       label: 'Export Reports',           desc: 'Enable CSV/PDF report exports' },
        ].map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between py-3 border-b border-orange-50 last:border-0">
            <div>
              <p className="text-sm font-semibold text-gray-700">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
            <Toggle
              checked={analytics[key]}
              onChange={() => setAnalytics((p) => ({ ...p, [key]: !p[key] }))}
            />
          </div>
        ))}
      </div>

      <div className="flex gap-3 flex-wrap">
        <SaveBtn onClick={() => handleSave('Analytics')} />
        <button
          onClick={exportCSV}
          className="mt-5 border border-orange-400 text-orange-600 px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-orange-50 transition-all duration-200"
        >
          ⬇ Export Report CSV
        </button>
      </div>
    </Card>
  );

  const SECTIONS = {
    profile:       renderProfile,
    payment:       renderPayment,
    api:           renderApi,
    ads:           renderAds,
    notifications: renderNotifications,
    security:      renderSecurity,
    analytics:     renderAnalytics,
  };

  // ── render ──
  return (
    <div className="min-h-screen bg-orange-50/30">
      <Toast toasts={toasts} />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">
          <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">Settings</span>
        </h1>
        <p className="text-gray-500 text-sm mt-1">Manage your account, integrations, and preferences</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Nav */}
        <aside className="w-52 shrink-0">
          <nav className="bg-white rounded-2xl shadow-md border border-orange-100 overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-orange-500 to-orange-400" />
            <ul className="py-2">
              {NAV.map(({ id, label, icon }) => (
                <li key={id}>
                  <button
                    onClick={() => setActiveSection(id)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-150 ${
                      activeSection === id
                        ? 'bg-orange-50 text-orange-600 border-r-2 border-orange-500'
                        : 'text-gray-600 hover:bg-orange-50 hover:text-orange-500'
                    }`}
                  >
                    <span className="text-base">{icon}</span>
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0">
          {SECTIONS[activeSection]?.()}
        </main>
      </div>
    </div>
  );
};

export default Settings;
