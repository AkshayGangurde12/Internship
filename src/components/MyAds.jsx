/**
 * MyAds.jsx
 *
 * My Ads page — lists all ads owned by the authenticated sponsor,
 * shows an analytics summary, tab filters, and renders each ad as an AdCard.
 *
 * Named exports:
 *   filterAdsByTab — pure filter function (used by tabs and tests)
 *
 * Requirements: 3.1–3.8, 4.1–4.4, 6.1–6.8, 7.1–7.3, 18.1, 18.4
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdCard from './AdCard';

// ─── filterAdsByTab ────────────────────────────────────────────────────────────
/**
 * Pure function that filters an array of ads by the selected tab.
 *
 * @param {Array}  ads  - Array of ad objects
 * @param {string} tab  - One of 'all' | 'active' | 'pending' | 'expired' | 'rejected'
 * @returns {Array} Filtered subset of ads (never null)
 *
 * Requirements: 3.3, 3.4, 3.5, 3.6, 3.7
 */
export function filterAdsByTab(ads, tab) {
  if (!Array.isArray(ads)) return [];

  switch (tab) {
    case 'all':
      return ads;
    case 'active':
      return ads.filter(a => ['Active', 'ACTIVE'].includes(a.adStatus));
    case 'pending':
      return ads.filter(a => a.adStatus === 'Pending');
    case 'expired':
      return ads.filter(a => ['Expired', 'INACTIVE', 'Completed'].includes(a.adStatus));
    case 'rejected':
      return ads.filter(a => a.adStatus === 'Rejected');
    default:
      return ads;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

// ─── Tab definitions ──────────────────────────────────────────────────────────
const TABS = [
  { id: 'all',      label: 'All' },
  { id: 'active',   label: 'Active' },
  { id: 'pending',  label: 'Pending' },
  { id: 'expired',  label: 'Expired' },
  { id: 'rejected', label: 'Rejected' },
];

const MyAds = () => {
  const navigate = useNavigate();

  // ── State ──────────────────────────────────────────────────────────────────
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [ads, setAds]             = useState([]);
  const [activeTab, setActiveTab] = useState('all');

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchAds = async () => {
    setLoading(true);
    setError(null);

    const token = localStorage.getItem('authToken');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/ads/my-ads', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || `Failed to load ads (HTTP ${res.status})`);
        setLoading(false);
        return;
      }

      const data = await res.json();
      setAds(data.ads || []);
    } catch (err) {
      setError(err.message || 'Network error — could not reach the server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Analytics (computed from ads array) ───────────────────────────────────
  const totalImpressions = ads.reduce((sum, a) => sum + (a.impressions || 0), 0);
  const totalClicks      = ads.reduce((sum, a) => sum + (a.clicks      || 0), 0);
  const activeCount      = ads.filter(a => ['Active', 'ACTIVE'].includes(a.adStatus)).length;

  // ── Tab filtering ──────────────────────────────────────────────────────────
  const filteredAds = filterAdsByTab(ads, activeTab);

  // ── Lifecycle action handlers ──────────────────────────────────────────────
  const getToken = () => localStorage.getItem('authToken');

  const handlePause = async (adId) => {
    const token = getToken();
    try {
      const res = await fetch(`http://localhost:5000/api/ads/${adId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ adStatus: 'INACTIVE' }),
      });
      if (res.ok) {
        const data = await res.json();
        setAds(prev => prev.map(a => a._id === adId ? data.ad : a));
      } else {
        window.alert('Failed to update ad status — please try again');
      }
    } catch {
      window.alert('Failed to update ad status — please try again');
    }
  };

  const handleResume = async (adId) => {
    const token = getToken();
    try {
      const res = await fetch(`http://localhost:5000/api/ads/${adId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ adStatus: 'Active' }),
      });
      if (res.ok) {
        const data = await res.json();
        setAds(prev => prev.map(a => a._id === adId ? data.ad : a));
      } else {
        window.alert('Failed to update ad status — please try again');
      }
    } catch {
      window.alert('Failed to update ad status — please try again');
    }
  };

  const handleDelete = async (adId) => {
    const confirmed = window.confirm('Are you sure you want to delete this ad?');
    if (!confirmed) return;

    const token = getToken();
    try {
      const res = await fetch(`http://localhost:5000/api/ads/${adId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setAds(prev => prev.filter(a => a._id !== adId));
      } else if (res.status === 403) {
        window.alert('You do not have permission to delete this ad');
      } else {
        window.alert('Failed to delete ad — please try again');
      }
    } catch {
      window.alert('Failed to delete ad — please try again');
    }
  };

  const handleEdit = (ad) => {
    navigate('/ads', { state: { editAd: ad } });
  };

  const handleRenew = (ad) => {
    navigate('/ads', { state: { renewAd: ad } });
  };

  const handlePreview = (ad) => {
    window.alert('Preview not available from My Ads page yet');
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* ── Page header ─────────────────────────────────────────────────── */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Ads</h1>
          <p className="text-gray-500 mt-1">Manage and track all your advertising campaigns</p>
        </div>

        {/* ── Analytics summary (Requirements 4.1 – 4.4) ──────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard
            icon="📢"
            label="Active Ads"
            value={activeCount}
            accent="orange"
          />
          <StatCard
            icon="👁️"
            label="Total Impressions"
            value={totalImpressions.toLocaleString()}
            accent="blue"
          />
          <StatCard
            icon="🖱️"
            label="Total Clicks"
            value={totalClicks.toLocaleString()}
            accent="green"
          />
        </div>

        {/* ── Loading state (Requirement 7.1) ─────────────────────────────── */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div
              className="w-12 h-12 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin"
              role="status"
              aria-label="Loading ads"
            />
            <p className="text-gray-500 text-sm">Loading your ads…</p>
          </div>
        )}

        {/* ── Error state (Requirement 7.2) ───────────────────────────────── */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="bg-red-50 border border-red-200 rounded-2xl px-8 py-6 text-center max-w-md">
              <p className="text-4xl mb-3" aria-hidden="true">⚠️</p>
              <p className="text-red-700 font-semibold mb-1">Failed to load ads</p>
              <p className="text-red-500 text-sm mb-4">{error}</p>
              <button
                onClick={fetchAds}
                className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm
                           font-semibold rounded-xl transition-colors duration-150
                           focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* ── Ads grid ────────────────────────────────────────────────────── */}
        {!loading && !error && (
          <>
            {/* ── Status tabs (Requirements 3.2–3.8) ──────────────────────── */}
            <div className="flex flex-wrap gap-2 mb-6">
              {TABS.map(tab => {
                const count = tab.id === 'all'
                  ? ads.length
                  : filterAdsByTab(ads, tab.id).length;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold
                                transition-colors duration-150
                                focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1
                                ${isActive
                                  ? 'bg-orange-500 text-white shadow-sm'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  >
                    {tab.label}
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full font-bold
                                  ${isActive ? 'bg-white/30 text-white' : 'bg-gray-200 text-gray-500'}`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {ads.length === 0 ? (
              /* Empty state — no ads at all */
              <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
                <p className="text-5xl" aria-hidden="true">📭</p>
                <p className="text-gray-600 font-semibold text-lg">No ads yet</p>
                <p className="text-gray-400 text-sm">
                  Create your first ad to start reaching your audience.
                </p>
                <button
                  onClick={() => navigate('/ads')}
                  className="mt-2 px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white
                             text-sm font-semibold rounded-xl transition-colors duration-150
                             focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
                >
                  Create Ad
                </button>
              </div>
            ) : filteredAds.length === 0 ? (
              /* Empty state — no ads in this tab (Requirement 18.4) */
              <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
                <p className="text-5xl" aria-hidden="true">🔍</p>
                <p className="text-gray-600 font-semibold text-lg">No ads in this category</p>
                <p className="text-gray-400 text-sm">
                  Try selecting a different tab to see your ads.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAds.map(ad => (
                  <AdCard
                    key={ad._id}
                    ad={ad}
                    onPreview={handlePreview}
                    onEdit={handleEdit}
                    onRenew={handleRenew}
                    onDelete={handleDelete}
                    onPause={handlePause}
                    onResume={handleResume}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ─── StatCard sub-component ───────────────────────────────────────────────────

const accentMap = {
  orange: {
    bg:   'bg-orange-50',
    icon: 'bg-orange-100 text-orange-600',
    val:  'text-orange-600',
  },
  blue: {
    bg:   'bg-blue-50',
    icon: 'bg-blue-100 text-blue-600',
    val:  'text-blue-600',
  },
  green: {
    bg:   'bg-green-50',
    icon: 'bg-green-100 text-green-600',
    val:  'text-green-600',
  },
};

const StatCard = ({ icon, label, value, accent = 'orange' }) => {
  const cls = accentMap[accent] || accentMap.orange;
  return (
    <div className={`${cls.bg} rounded-2xl p-5 flex items-center gap-4 shadow-sm border border-white`}>
      <div className={`${cls.icon} w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
        <p className={`text-2xl font-bold ${cls.val}`}>{value}</p>
      </div>
    </div>
  );
};

export default MyAds;
