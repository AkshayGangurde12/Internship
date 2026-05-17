// App.jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import React from "react";
import Sidebar from "./components/Sidebar";
import DashboardMain from "./components/DashboardMain";
import CreateAdPage from './components/CreateAdPage';
import RewardsPage from './components/RewardsPage';
import AnalyticsPage from './components/AnalyticsPage';
import Setting1 from './components/Setting1';
import HelpCenter from './components/HelpCenter';
import LoginPage from './components/Login';
import ChampionshipPage from './components/ChampionshipPage';
import VerifyEmailPage from './components/VerifyEmailPage';

function App() {
  return (
    <Router>
      <Routes>
        {/* Login route without Sidebar */}
        <Route path="/login" element={<LoginPage />} />

        {/* Email verification route without Sidebar */}
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />

        {/* Backward-compatible for old links using query-string */}
        <Route path="/verify-email" element={<VerifyEmailPage />} />


        {/* All other routes use Dashboard layout with Sidebar */}
        <Route
          path="*"
          element={
            <div className="flex min-h-screen bg-white">
              <Sidebar />
              <main className="flex-1 ml-64 p-10 overflow-y-auto min-h-screen">
                <Routes>
                  <Route path="/" element={<DashboardMain />} />
                  <Route path="/dashboard" element={<DashboardMain />} />
                  <Route path="/ads" element={<CreateAdPage />} />
                  <Route path="/rewards" element={<RewardsPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/settings" element={<Setting1 />} />
                  <Route path="/helpcenter" element={<HelpCenter />} />
                   <Route path="/championship" element={<ChampionshipPage />} />
                </Routes>
              </main>
            </div>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
