import { useState, useEffect } from 'react';
import { FaGift, FaTrophy, FaUsers, FaChartLine, FaEye, FaPen } from 'react-icons/fa';

const API = 'http://localhost:5000';

const RewardsPage = () => {
  const [stats, setStats] = useState(null);
  const [adStats, setAdStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');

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
        console.error('Failed to load rewards data', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getStatusClass = (status) => {
    const map = {
      ACTIVE: 'bg-gradient-to-r from-green-500 to-green-600 text-white',
      INACTIVE: 'bg-gradient-to-r from-gray-400 to-gray-500 text-white',
    };
    return map[status] || map.INACTIVE;
  };

  const filtered = activeTab === 'All'
    ? adStats
    : adStats.filter(a => a.adStatus === activeTab.toUpperCase());

  // Compute total spend per plan type for featured cards
  const planTotals = { DAILY: { count: 0, spend: 0 }, WEEKLY: { count: 0, spend: 0 }, MONTHLY: { count: 0, spend: 0 } };
  adStats.forEach(a => {
    if (planTotals[a.subscriptionType]) {
      planTotals[a.subscriptionType].count++;
      planTotals[a.subscriptionType].spend += a.totalPrice || 0;
    }
  });

  const featuredPrograms = [
    {
      name: 'Daily Ad Program',
      status: planTotals.DAILY.count > 0 ? 'ACTIVE' : 'INACTIVE',
      description: 'Short-burst daily ads for maximum reach. Billed per day.',
      metrics: [
        { value: planTotals.DAILY.count, label: 'Ads' },
        { value: `₹${planTotals.DAILY.spend.toLocaleString('en-IN')}`, label: 'Spent' },
        { value: '₹100', label: 'Per Day' },
      ],
    },
    {
      name: 'Weekly Ad Program',
      status: planTotals.WEEKLY.count > 0 ? 'ACTIVE' : 'INACTIVE',
      description: 'Week-long campaigns for sustained brand visibility.',
      metrics: [
        { value: planTotals.WEEKLY.count, label: 'Ads' },
        { value: `₹${planTotals.WEEKLY.spend.toLocaleString('en-IN')}`, label: 'Spent' },
        { value: '₹600', label: 'Per Week' },
      ],
    },
    {
      name: 'Monthly Ad Program',
      status: planTotals.MONTHLY.count > 0 ? 'ACTIVE' : 'INACTIVE',
      description: 'Full-month campaigns for deep audience engagement.',
      metrics: [
        { value: planTotals.MONTHLY.count, label: 'Ads' },
        { value: `₹${planTotals.MONTHLY.spend.toLocaleString('en-IN')}`, label: 'Spent' },
        { value: '₹2,000', label: 'Per Month' },
      ],
    },
  ];

  return (
    <main className="flex-1 p-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-500 to-orange-700 bg-clip-text text-transparent">
          Rewards & Ad Programs
        </h1>
        <a
          href="/ads"
          className="bg-gradient-to-r from-orange-500 to-orange-400 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 shadow-md hover:from-orange-600 hover:to-orange-500 hover:shadow-lg transition-all"
        >
          + Create New Ad
        </a>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {[
          { icon: FaGift, label: 'Active Ads', value: loading ? '…' : stats?.activeAds ?? 0 },
          { icon: FaTrophy, label: 'Total Ads', value: loading ? '…' : stats?.totalAds ?? 0 },
          { icon: FaUsers, label: 'Total Impressions', value: loading ? '…' : (stats?.totalImpressions ?? 0).toLocaleString() },
          { icon: FaChartLine, label: 'Avg CTR', value: loading ? '…' : stats?.avgCTR ?? '0.00%' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-white p-6 rounded-xl shadow-md border border-orange-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 flex items-center justify-center text-orange-500 mb-4">
              <Icon className="text-xl" />
            </div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{label}</h3>
            <p className="text-2xl font-bold text-orange-500">{value}</p>
          </div>
        ))}
      </div>

      {/* Featured Programs */}
      <div className="mb-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Ad Programs Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPrograms.map((program) => (
            <div key={program.name} className="bg-white p-6 rounded-xl shadow-md border border-orange-100 relative overflow-hidden hover:shadow-lg transition-all">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
              <div className="flex justify-between items-start mb-5">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">{program.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusClass(program.status)}`}>
                    {program.status}
                  </span>
                </div>
              </div>
              <p className="text-gray-500 text-sm mb-6 leading-relaxed">{program.description}</p>
              <div className="flex justify-between">
                {program.metrics.map((m, i) => (
                  <div key={i} className="text-center">
                    <div className="text-xl font-bold text-orange-500">{loading ? '…' : m.value}</div>
                    <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* All Ads Table */}
      <div>
        <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
          <h2 className="text-2xl font-bold text-gray-800">All Ads</h2>
          <div className="bg-orange-50 p-1.5 rounded-xl inline-flex gap-1">
            {['All', 'Active', 'Inactive'].map((tab) => (
              <button
                key={tab}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-md'
                    : 'text-gray-500 hover:text-orange-500'
                }`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-orange-100">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-50 to-orange-100">
                <tr>
                  {['URL', 'Plan', 'Status', 'Start', 'End', 'Impressions', 'Clicks', 'CTR', 'Spend'].map(h => (
                    <th key={h} className="px-4 py-4 text-left text-xs font-semibold text-orange-700 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-50">
                {loading ? (
                  <tr><td colSpan={9} className="px-6 py-8 text-center text-sm text-gray-400">Loading…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={9} className="px-6 py-8 text-center text-sm text-gray-500">No ads found.</td></tr>
                ) : (
                  filtered.map((ad) => (
                    <tr key={ad._id} className="hover:bg-orange-50 transition-colors">
                      <td className="px-4 py-4 text-sm text-gray-700 max-w-[160px] truncate" title={ad.url}>{ad.url}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.subscriptionType}</td>
                      <td className="px-4 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusClass(ad.adStatus)}`}>
                          {ad.adStatus}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{new Date(ad.startDate).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{new Date(ad.endDate).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.impressions.toLocaleString()}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.clicks.toLocaleString()}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{ad.ctr}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">₹{(ad.totalPrice || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
};

export default RewardsPage;
