import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, MapPin, Droplets, RefreshCw } from 'lucide-react';
import api from '../services/api';

interface IncidentFeedProps {
  onSelectIncident: (id: string) => void;
  selectedId: string | null;
}

const timeAgo = (iso: string) => {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
};

const IncidentFeed = ({ onSelectIncident, selectedId }: IncidentFeedProps) => {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(Date.now());

  const fetchIncidents = async () => {
    try {
      const res = await api.get('/incidents/hospital/feed?status=dispatched');
      setIncidents(res.data.data || []);
    } catch { }
    finally { setLoading(false); }
  };

  // Poll every 10s (Phase 7 will replace with Supabase Realtime)
  useEffect(() => {
    fetchIncidents();
    const interval = setInterval(() => { fetchIncidents(); setLastRefresh(Date.now()); }, 10000);
    return () => clearInterval(interval);
  }, []);

  const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 60000;

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800">
      {/* Feed header */}
      <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold text-sm">Incoming Incidents</h2>
          <p className="text-slate-500 text-xs mt-0.5">Auto-refreshes every 10s</p>
        </div>
        <button onClick={() => { setLoading(true); fetchIncidents(); }} className="text-slate-400 hover:text-white transition p-1.5 hover:bg-slate-800 rounded-lg">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {loading && incidents.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : incidents.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center p-6">
            <div className="w-12 h-12 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center mb-3">
              <span className="text-green-400 text-xl">✓</span>
            </div>
            <p className="text-slate-400 text-sm font-medium">All Clear</p>
            <p className="text-slate-600 text-xs mt-1">No active incidents</p>
          </div>
        ) : (
          incidents.map(incident => (
            <button
              key={incident.id}
              onClick={() => onSelectIncident(incident.id)}
              className={`w-full text-left px-4 py-4 border-b border-slate-800/60 transition hover:bg-slate-800/50 ${selectedId === incident.id ? 'bg-slate-800 border-l-2 border-l-red-500' : ''}`}
            >
              {/* New badge */}
              {isNew(incident.created_at) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/30 rounded-full px-2 py-0.5 mb-2">
                  <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse" /> NEW
                </span>
              )}

              {/* Name + G-force */}
              <div className="flex items-start justify-between mb-2">
                <span className="text-white font-semibold text-sm">{incident.users?.full_name || 'Unknown Patient'}</span>
                <span className="text-xs font-bold text-red-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {incident.accelerometer_peak}G
                </span>
              </div>

              {/* Meta row */}
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><Droplets className="w-3 h-3 text-red-400" />{incident.users?.blood_type || '?'}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{incident.distance_km} km</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{timeAgo(incident.created_at)}</span>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-800 text-xs text-slate-600">
        {incidents.length} incident{incidents.length !== 1 ? 's' : ''} · Updated {timeAgo(new Date(lastRefresh).toISOString())}
      </div>
    </div>
  );
};

export default IncidentFeed;
