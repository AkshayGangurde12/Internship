import React, { useEffect, useState } from 'react';

const API = 'http://localhost:5000';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [adStats, setAdStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) return;

        const res = await fetch(`${API}/api/ads/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setStats(data.stats);
          setAdStats(data.adStats);
        }
      } catch (e) {
        console.error('Failed to load dashboard stats', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusBadge = (status) => {
    const map = {
      'ACTIVE':    'bg-green-100 text-green-700',
      'INACTIVE':  'bg-gray-100 text-gray-600',
      'Pending':   'bg-amber-100 text-amber-700',
      'Approved':  'bg-blue-100 text-blue-700',
      'Rejected':  'bg-red-100 text-red-700',
      'Active':    'bg-green-100 text-green-700',
      'Completed': 'bg-gray-100 text-gray-600',
    };
    return (
      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full uppercase tracking-wide ${map[status] || 'bg-gray-100 text-gray-600'}`}>
        {status}
      </span>
    );
  };

  const handleStatusUpdate = async (adId, newStatus) => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`http://localhost:5000/api/ads/${adId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ adStatus: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdStats(prev => prev.map(a => a._id.toString() === adId.toString() ? { ...a, adStatus: newStatus } : a));
      } else {
        alert(data.message || 'Failed to update status');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    }
  };

  return (
    <div className="bg-white font-sans">
      <main className="flex-1 p-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <a
            href="/ads"
            className="bg-gradient-to-r from-orange-500 to-orange-400 hover:from-orange-600 hover:to-orange-500 text-white font-semibold px-6 py-3 rounded-lg transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg shadow-orange-200 flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Create New Ad
          </a>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {[
            { label: 'Total Ads Posted', value: loading ? '…' : stats?.totalAds ?? 0 },
            { label: 'Active Ads', value: loading ? '…' : stats?.activeAds ?? 0 },
            { label: 'Total Impressions', value: loading ? '…' : (stats?.totalImpressions ?? 0).toLocaleString() },
            { label: 'Total Clicks', value: loading ? '…' : (stats?.totalClicks ?? 0).toLocaleString() },
            { label: 'Average CTR', value: loading ? '…' : stats?.avgCTR ?? '0.00%' },
            { label: 'Total Spend', value: loading ? '…' : `₹${(stats?.totalSpend ?? 0).toLocaleString('en-IN')}` },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-gradient-to-br from-white to-gray-50 p-8 rounded-2xl shadow-lg border border-orange-100 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-orange-100 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
              <h2 className="text-sm text-gray-500 font-semibold uppercase tracking-wide mb-4">
                {card.label}
              </h2>
              <p className="text-3xl font-bold text-orange-500">{card.value}</p>
            </div>
          ))}
        </div>

        {/* Manage Ads Table */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-800 mb-5">Manage Ads</h2>

          <div className="bg-white rounded-2xl shadow-lg border border-orange-100 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-50 to-orange-100">
                <tr>
                  {['Title', 'Brand', 'Championship', 'URL', 'Plan', 'Status', 'Start', 'End', 'Impressions', 'Clicks', 'CTR', 'Spend'].map((h) => (
                    <th key={h} className="px-4 py-4 text-left text-xs font-semibold text-orange-700 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-50">
                {loading ? (
                  <tr>
                    <td colSpan={12} className="px-6 py-8 text-center text-sm text-gray-400">
                      Loading…
                    </td>
                  </tr>
                ) : adStats.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-6 py-8 text-center text-sm text-gray-500">
                      No ads yet. Click "Create New Ad" to get started.
                    </td>
                  </tr>
                ) : (
                  adStats.map((ad) => (
                    <tr key={ad._id} className="hover:bg-orange-50 transition-all duration-200">
                      <td className="px-4 py-4 text-sm text-gray-800 font-medium max-w-[140px] truncate" title={ad.title}>
                        {ad.title || '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 max-w-[120px] truncate" title={ad.brandName}>
                        {ad.brandName || '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {ad.championshipId ? `#${ad.championshipId}` : '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 max-w-[160px] truncate" title={ad.url}>
                        {ad.url}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.subscriptionType}</td>
                      <td className="px-4 py-4">
                        <select
                          value={ad.adStatus}
                          onChange={(e) => handleStatusUpdate(ad._id, e.target.value)}
                          className={`text-xs font-semibold rounded-full px-2 py-1 border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-300 ${
                            ad.adStatus === 'Pending'   ? 'bg-amber-100 text-amber-700' :
                            ad.adStatus === 'Approved'  ? 'bg-blue-100 text-blue-700' :
                            ad.adStatus === 'Rejected'  ? 'bg-red-100 text-red-700' :
                            ad.adStatus === 'Active'    ? 'bg-green-100 text-green-700' :
                            ad.adStatus === 'Completed' ? 'bg-gray-100 text-gray-600' :
                            ad.adStatus === 'ACTIVE'    ? 'bg-green-100 text-green-700' :
                                                          'bg-gray-100 text-gray-600'
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {new Date(ad.startDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {new Date(ad.endDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.impressions.toLocaleString()}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.clicks.toLocaleString()}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.ctr}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        ₹{(ad.totalPrice || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
