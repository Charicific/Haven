import { useState, useEffect } from 'react';
import { Shield, Activity, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import IncidentFeed from '../components/IncidentFeed';
import IncidentDetail from '../components/IncidentDetail';
import api from '../services/api';

const HospitalDashboard = () => {
  const { user, logout } = useAuth();
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [feedKey, setFeedKey] = useState(0);
  const [hospital] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    api.get('/users/me').then(r => {
      setUserProfile(r.data.data);
      // Could later fetch hospital row by user_id for lat/lng
    }).catch(() => {});
  }, []);

  const hospitalLat = hospital?.lat ?? 28.6139;
  const hospitalLng = hospital?.lng ?? 77.2090;

  return (
    <div className="h-screen flex flex-col bg-slate-950 overflow-hidden">
      {/* Top nav */}
      <header className="h-14 flex items-center justify-between px-5 border-b border-slate-800 bg-slate-900/80 backdrop-blur flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-red-400" />
          <span className="text-white font-bold text-sm tracking-tight">Haven</span>
          <span className="text-slate-600 text-xs ml-1">Hospital Command</span>
        </div>

        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          <span className="text-green-400 text-xs font-medium mr-4">LIVE</span>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <User className="w-4 h-4" />
            <span className="hidden sm:block">{userProfile?.full_name || user?.email}</span>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="ml-3 flex items-center gap-1.5 text-slate-500 hover:text-white text-xs transition px-2 py-1.5 hover:bg-slate-800 rounded-lg"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main layout — fixed height split pane */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Incident Feed — fixed width */}
        <div className="w-80 flex-shrink-0 overflow-hidden">
          <IncidentFeed
            key={feedKey}
            onSelectIncident={setSelectedIncidentId}
            selectedId={selectedIncidentId}
          />
        </div>

        {/* Right: Detail panel or empty state */}
        <div className="flex-1 overflow-hidden">
          {selectedIncidentId ? (
            <IncidentDetail
              incidentId={selectedIncidentId}
              hospitalLat={hospitalLat}
              hospitalLng={hospitalLng}
              onClose={() => setSelectedIncidentId(null)}
              onStatusUpdate={() => { setFeedKey(k => k + 1); setSelectedIncidentId(null); }}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-24 h-24 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center mb-5">
                <Activity className="w-10 h-10 text-slate-600" />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">Select an Incident</h3>
              <p className="text-slate-500 text-sm max-w-sm">
                Click any incoming incident from the feed on the left to view full details, Dashcam evidence, and dispatch options.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HospitalDashboard;
