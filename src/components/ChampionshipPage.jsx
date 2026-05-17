// src/components/ChampionshipPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Main Championship Component
const ChampionshipPage = () => {
  const navigate = useNavigate();
  const [championships, setChampionships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchChampionships = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5000/api/championships');
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      const json = await response.json();
      // New backend wraps the array in { status, message, data: [...] }
      const data = Array.isArray(json) ? json : (json.data || []);
      setChampionships(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch championships');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChampionships();
  }, []);

  const handleSponsorshipBooking = (champ) => {
    navigate('/ads', {
      state: {
        fromSponsorship: true,
        championshipId: champ.championship_id,
        championshipName: champ.championship_name,
        category: champ.category,
        startDate: champ.start_date,
        endDate: champ.end_date,
      },
    });
  };

  // Loading state
  if (loading) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading championships...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error !== null) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-xl shadow-md">
          <p className="text-red-500 text-xl font-semibold mb-2">Failed to load championships</p>
          <p className="text-gray-500">{error}</p>
          <button
            onClick={fetchChampionships}
            className="mt-4 bg-orange-500 text-white px-4 py-2 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Main championship list view
  return (
    <div className="bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold text-orange-500 mb-8">
        Championship List
      </h1>
      
      <div className="overflow-x-auto shadow-lg rounded-xl">
        <table className="min-w-full bg-white border border-gray-200 rounded-xl">
          <thead className="bg-orange-100">
            <tr>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                Sr. No.
              </th>
              <th className="py-4 px-6 border-b border-orange-200 text-left text-gray-700 font-semibold">
                List of Championship
              </th>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                Start Date
              </th>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                End Date
              </th>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                Sponsorship
              </th>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                Championship Start Date
              </th>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                Championship End Date
              </th>
              <th className="py-4 px-4 border-b border-orange-200 text-gray-700 font-semibold">
                Book Me as Sponsor
              </th>
            </tr>
          </thead>
          <tbody>
            {championships.map((champ, index) => (
              <tr 
                key={champ.championship_id} 
                className="text-center hover:bg-orange-50 transition-colors duration-200"
              >
                <td className="py-4 px-4 border-b border-gray-100 text-gray-600 font-medium">
                  {index + 1}
                </td>
                <td className="py-4 px-6 border-b border-gray-100 text-left text-gray-800 font-medium">
                  {champ.championship_name}
                </td>
                <td className="py-4 px-4 border-b border-gray-100 text-gray-600">
                  {new Date(champ.start_date).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </td>
                <td className="py-4 px-4 border-b border-gray-100 text-gray-600">
                  {new Date(champ.end_date).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </td>
                <td className="py-4 px-4 border-b border-gray-100">
                  {champ.sponsorship_status === 'Booked' ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-700">
                      ✓ Booked
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-600">
                      ✗ Not Booked
                    </span>
                  )}
                </td>
                <td className="py-4 px-4 border-b border-gray-100 text-gray-600">
                  {champ.sponsorship_start_date
                    ? new Date(champ.sponsorship_start_date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })
                    : '—'}
                </td>
                <td className="py-4 px-4 border-b border-gray-100 text-gray-600">
                  {champ.sponsorship_end_date
                    ? new Date(champ.sponsorship_end_date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })
                    : '—'}
                </td>
                <td className="py-4 px-4 border-b border-gray-100">
                  {champ.sponsorship_status !== 'Booked' ? (
                    <button 
                      onClick={() => handleSponsorshipBooking(champ)}
                      className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg"
                    >
                      Book Me as Sponsor
                    </button>
                  ) : (
                    <span className="text-gray-400 italic">Already Booked</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary Section */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-orange-500">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Championships</h3>
          <p className="text-3xl font-bold text-orange-500">{championships.length}</p>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-green-500">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Booked Sponsorships</h3>
          <p className="text-3xl font-bold text-green-600">
            {championships.filter(c => c.sponsorship_status === 'Booked').length}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-red-500">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Available Sponsorships</h3>
          <p className="text-3xl font-bold text-red-600">
            {championships.filter(c => c.sponsorship_status !== 'Booked').length}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChampionshipPage;
