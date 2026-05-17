import React, { useState, useEffect, useRef } from 'react';
import {
  Eye, MousePointer, Percent, DollarSign, BarChart3, Calendar,
  ArrowUp, ArrowDown, Download, TrendingUp, Filter,
} from 'lucide-react';
import Chart from 'chart.js/auto';

const API = 'http://localhost:5000';

const AnalyticsDashboard = () => {
  const [adStats, setAdStats] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('Impressions');
  const [statusFilter, setStatusFilter] = useState('All');

  const performanceChartRef = useRef(null);
  const spendChartRef = useRef(null);
  const performanceChartInstance = useRef(null);
  const spendChartInstance = useRef(null);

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
        console.error('Failed to load analytics', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Build chart data from real ads
  useEffect(() => {
    if (!adStats.length) return;

    // Sort by startDate for the line chart
    const sorted = [...adStats].sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
    const labels = sorted.map(a => new Date(a.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }));

    const metricData = sorted.map(a =>
      selectedMetric === 'Impressions' ? a.impressions :
      selectedMetric === 'Clicks' ? a.clicks :
      a.totalPrice
    );

    // Performance line chart
    if (performanceChartRef.current) {
      if (performanceChartInstance.current) performanceChartInstance.current.destroy();
      performanceChartInstance.current = new Chart(performanceChartRef.current.getContext('2d'), {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: selectedMetric,
            data: metricData,
            borderColor: '#ea580c',
            backgroundColor: 'rgba(234,92,12,0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#ea580c',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 5,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#6b7280' } },
            y: { grid: { color: 'rgba(234,92,12,0.08)' }, ticks: { color: '#6b7280' } },
          },
        },
      });
    }

    // Spend by plan doughnut chart
    const planTotals = { DAILY: 0, WEEKLY: 0, MONTHLY: 0 };
    adStats.forEach(a => { planTotals[a.subscriptionType] = (planTotals[a.subscriptionType] || 0) + (a.totalPrice || 0); });

    if (spendChartRef.current) {
      if (spendChartInstance.current) spendChartInstance.current.destroy();
      spendChartInstance.current = new Chart(spendChartRef.current.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['Daily', 'Weekly', 'Monthly'],
          datasets: [{
            data: [planTotals.DAILY, planTotals.WEEKLY, planTotals.MONTHLY],
            backgroundColor: ['#ea580c', '#fb923c', '#fed7aa'],
            borderWidth: 0,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16, color: '#6b7280' } },
          },
        },
      });
    }

    return () => {
      if (performanceChartInstance.current) performanceChartInstance.current.destroy();
      if (spendChartInstance.current) spendChartInstance.current.destroy();
    };
  }, [adStats, selectedMetric]);

  const statCards = [
    { title: 'Total Impressions', value: loading ? '…' : (stats?.totalImpressions ?? 0).toLocaleString(), icon: Eye, color: 'from-orange-500 to-orange-400' },
    { title: 'Total Clicks', value: loading ? '…' : (stats?.totalClicks ?? 0).toLocaleString(), icon: MousePointer, color: 'from-green-500 to-green-400' },
    { title: 'Average CTR', value: loading ? '…' : stats?.avgCTR ?? '0.00%', icon: Percent, color: 'from-purple-500 to-purple-400' },
    { title: 'Total Spend', value: loading ? '…' : `₹${(stats?.totalSpend ?? 0).toLocaleString('en-IN')}`, icon: DollarSign, color: 'from-red-500 to-red-400' },
    { title: 'Active Ads', value: loading ? '…' : stats?.activeAds ?? 0, icon: BarChart3, color: 'from-teal-500 to-teal-400' },
    { title: 'Total Ads', value: loading ? '…' : stats?.totalAds ?? 0, icon: TrendingUp, color: 'from-orange-600 to-orange-500' },
  ];

  const filtered = statusFilter === 'All'
    ? adStats
    : adStats.filter(a => a.adStatus === statusFilter.toUpperCase());

  return (
    <div className="min-h-screen bg-white p-6 lg:p-10 ml-0">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
          Analytics Dashboard
        </h1>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="relative bg-gradient-to-br from-white to-gray-50 p-6 rounded-2xl shadow-xl shadow-orange-100 border border-orange-100 hover:-translate-y-2 transition-all duration-300 overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${card.color} flex items-center justify-center mb-4`}>
                <Icon className="text-white" size={20} />
              </div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">{card.title}</h3>
              <p className="text-3xl font-bold text-orange-500">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Performance Chart */}
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-xl shadow-orange-100 border border-orange-100 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
          <h2 className="text-xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
            Performance Over Time
          </h2>
          <div className="flex gap-2">
            {['Impressions', 'Clicks', 'Spend'].map((m) => (
              <button
                key={m}
                onClick={() => setSelectedMetric(m)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  selectedMetric === m
                    ? 'bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg shadow-orange-200 -translate-y-1'
                    : 'border-2 border-orange-200 text-orange-500 hover:bg-orange-50 hover:-translate-y-1'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        {adStats.length === 0 && !loading ? (
          <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
            No ad data yet. Create ads to see performance trends.
          </div>
        ) : (
          <div className="h-72">
            <canvas ref={performanceChartRef}></canvas>
          </div>
        )}
      </div>

      {/* Spend by Plan Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-xl shadow-orange-100 border border-orange-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
          <h2 className="text-xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent mb-6">
            Spend by Plan Type
          </h2>
          {adStats.length === 0 && !loading ? (
            <div className="h-56 flex items-center justify-center text-gray-400 text-sm">No data yet.</div>
          ) : (
            <div className="h-56">
              <canvas ref={spendChartRef}></canvas>
            </div>
          )}
        </div>

        {/* Summary stats */}
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-xl shadow-orange-100 border border-orange-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
          <h2 className="text-xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent mb-6">
            Quick Summary
          </h2>
          <div className="space-y-4">
            {[
              { label: 'Total Ads', value: stats?.totalAds ?? 0 },
              { label: 'Active Ads', value: stats?.activeAds ?? 0 },
              { label: 'Total Impressions', value: (stats?.totalImpressions ?? 0).toLocaleString() },
              { label: 'Total Clicks', value: (stats?.totalClicks ?? 0).toLocaleString() },
              { label: 'Avg CTR', value: stats?.avgCTR ?? '0.00%' },
              { label: 'Total Spend', value: `₹${(stats?.totalSpend ?? 0).toLocaleString('en-IN')}` },
            ].map(item => (
              <div key={item.label} className="flex justify-between items-center py-2 border-b border-orange-50 last:border-0">
                <span className="text-sm text-gray-500">{item.label}</span>
                <span className="font-bold text-orange-600">{loading ? '…' : item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Campaign Table */}
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-xl shadow-orange-100 border border-orange-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center p-6 border-b border-orange-100 gap-4">
          <h2 className="text-xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
            Ad Performance
          </h2>
          <div className="flex gap-2 items-center">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-4 py-2 border-2 border-orange-200 rounded-xl text-sm bg-white text-gray-600 focus:outline-none focus:border-orange-400"
            >
              <option>All</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-orange-50 border-b border-orange-100">
              <tr>
                {['URL', 'Plan', 'Status', 'Start', 'End', 'Impressions', 'Clicks', 'CTR', 'Spend'].map(h => (
                  <th key={h} className="px-4 py-4 text-left text-xs font-semibold text-orange-600 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-50">
              {loading ? (
                <tr><td colSpan={9} className="px-6 py-8 text-center text-sm text-gray-400">Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-6 py-8 text-center text-sm text-gray-500">No ads found.</td></tr>
              ) : (
                filtered.map(ad => (
                  <tr key={ad._id} className="hover:bg-orange-25 transition-all duration-200">
                    <td className="px-4 py-4 max-w-[160px] truncate text-sm text-gray-700" title={ad.url}>{ad.url}</td>
                    <td className="px-4 py-4 text-sm text-gray-600">{ad.subscriptionType}</td>
                    <td className="px-4 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white uppercase ${ad.adStatus === 'ACTIVE' ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-gray-400 to-gray-500'}`}>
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
  );
};

export default AnalyticsDashboard;
