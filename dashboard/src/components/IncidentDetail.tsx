import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, User, Droplets, Phone, Video, Volume2, CheckCircle, XCircle, Truck, Clock, MapPin, Loader2, AlertTriangle } from 'lucide-react';
import api from '../services/api';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png', iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png', shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png' });

// Red pin for crash site
const redIcon = new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png', shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41] });
// Blue pin for hospital
const blueIcon = new L.Icon({ iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png', shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41] });

interface IncidentDetailProps {
  incidentId: string;
  hospitalLat: number;
  hospitalLng: number;
  onClose: () => void;
  onStatusUpdate: () => void;
}

const IncidentDetail = ({ incidentId, hospitalLat, hospitalLng, onClose, onStatusUpdate }: IncidentDetailProps) => {
  const [incident, setIncident] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<[number, number][]>([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDispatch, setShowDispatch] = useState(false);
  const [unitId, setUnitId] = useState('');
  const [eta, setEta] = useState('');

  useEffect(() => {
    api.get(`/incidents/${incidentId}`).then(r => {
      setIncident(r.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [incidentId]);

  // Fetch OSRM driving route from hospital → crash
  useEffect(() => {
    if (!incident) return;
    setRouteLoading(true);
    fetch(`https://router.project-osrm.org/route/v1/driving/${hospitalLng},${hospitalLat};${incident.lng},${incident.lat}?overview=full&geometries=geojson`)
      .then(r => r.json())
      .then(data => {
        const coords = data?.routes?.[0]?.geometry?.coordinates || [];
        setRoute(coords.map(([lng, lat]: number[]) => [lat, lng] as [number, number]));
      })
      .catch(() => setRoute([[hospitalLat, hospitalLng], [incident.lat, incident.lng]]))
      .finally(() => setRouteLoading(false));
  }, [incident, hospitalLat, hospitalLng]);

  const handleStatus = async (status: string, extra?: object) => {
    setActionLoading(true);
    try {
      await api.patch(`/incidents/${incidentId}/status`, { status, ...extra });
      onStatusUpdate();
      if (status === 'accepted') setShowDispatch(true);
      else onClose();
    } catch { }
    finally { setActionLoading(false); }
  };

  const handleDispatch = () => handleStatus('dispatched', { dispatchDetails: { unitId, eta: parseInt(eta) } });

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
      </div>
    );
  }
  if (!incident) return null;

  const patient = incident.users;
  const media = incident.incident_media?.[0];
  const isoAge = patient?.dob ? Math.floor((Date.now() - new Date(patient.dob).getTime()) / 3.15576e10) : null;

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 sticky top-0 bg-slate-950/90 backdrop-blur z-10">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <h2 className="text-white font-semibold">Incident #{incidentId.slice(0, 8)}</h2>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${incident.status === 'dispatched' ? 'bg-green-500/20 text-green-400' : incident.status === 'accepted' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
            {incident.status?.toUpperCase()}
          </span>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white transition"><X className="w-5 h-5" /></button>
      </div>

      <div className="p-6 space-y-5">
        {/* Map */}
        <div className="h-64 rounded-xl overflow-hidden border border-slate-800">
          <MapContainer center={[incident.lat, incident.lng]} zoom={12} className="h-full w-full">
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
            <Marker position={[incident.lat, incident.lng]} icon={redIcon}><Popup>💥 Crash Site</Popup></Marker>
            <Marker position={[hospitalLat, hospitalLng]} icon={blueIcon}><Popup>🏥 Your Hospital</Popup></Marker>
            {route.length > 1 && <Polyline positions={route} color="#ef4444" weight={3} opacity={0.8} />}
          </MapContainer>
        </div>
        {routeLoading && <p className="text-xs text-slate-500 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Computing route...</p>}

        {/* Patient info */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Patient Information</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-slate-300"><User className="w-4 h-4 text-slate-500" /><span className="font-medium text-white">{patient?.full_name || 'Unknown'}</span></div>
            {isoAge && <div className="flex items-center gap-2 text-slate-300"><Clock className="w-4 h-4 text-slate-500" />{isoAge} years old</div>}
            <div className="flex items-center gap-2"><Droplets className="w-4 h-4 text-red-400" /><span className="text-red-300 font-bold">{patient?.blood_type || 'Unknown'}</span></div>
            <div className="flex items-center gap-2 text-slate-300"><Phone className="w-4 h-4 text-slate-500" />{patient?.phone_number || 'N/A'}</div>
          </div>
        </div>

        {/* Crash stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
            <AlertTriangle className="w-5 h-5 text-red-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-white">{incident.accelerometer_peak}G</p>
            <p className="text-xs text-slate-500">Impact Force</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
            <MapPin className="w-5 h-5 text-blue-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-white">{incident.distance_km ?? '—'}<span className="text-sm font-normal">km</span></p>
            <p className="text-xs text-slate-500">Distance</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
            <Clock className="w-5 h-5 text-orange-400 mx-auto mb-1" />
            <p className="text-lg font-bold text-white">{new Date(incident.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            <p className="text-xs text-slate-500">Time of Impact</p>
          </div>
        </div>

        {/* Media */}
        {media && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Dashcam Evidence</h3>
            <div className="grid grid-cols-2 gap-3">
              {(media.video_url || media.tiny_video_url) && (
                <a href={media.tiny_video_url || media.video_url} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white transition">
                  <Video className="w-4 h-4 text-red-400" /> Watch Video
                </a>
              )}
              {(media.audio_url || media.tiny_audio_url) && (
                <a href={media.tiny_audio_url || media.audio_url} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white transition">
                  <Volume2 className="w-4 h-4 text-blue-400" /> Audio Feed
                </a>
              )}
            </div>
          </div>
        )}
        {!media && (
          <div className="bg-slate-900/50 border border-slate-800 border-dashed rounded-xl p-4 text-center">
            <p className="text-slate-500 text-sm">Evidence uploading... check back shortly.</p>
          </div>
        )}

        {/* Dispatch form (post-accept) */}
        {showDispatch && (
          <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-5">
            <h3 className="text-blue-300 font-semibold mb-4 flex items-center gap-2"><Truck className="w-4 h-4" /> Dispatch Unit Details</h3>
            <div className="space-y-3">
              <input value={unitId} onChange={e => setUnitId(e.target.value)} placeholder="Unit / Ambulance ID (e.g. AMB-04)" className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition" />
              <input type="number" value={eta} onChange={e => setEta(e.target.value)} placeholder="ETA (minutes)" className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition" />
              <button onClick={handleDispatch} disabled={!unitId || !eta || actionLoading} className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition flex items-center justify-center gap-2">
                {actionLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Dispatching...</> : <><Truck className="w-4 h-4" /> Dispatch Now</>}
              </button>
            </div>
          </div>
        )}

        {/* Action buttons */}
        {incident.status === 'dispatched' && !showDispatch && (
          <div className="flex gap-3">
            <button onClick={() => handleStatus('accepted')} disabled={actionLoading} className="flex-1 bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5" /> Accept Case
            </button>
            <button onClick={() => handleStatus('rejected', { reason: 'Capacity exceeded' })} disabled={actionLoading} className="flex-1 bg-slate-800 hover:bg-red-900/40 border border-slate-700 hover:border-red-500/50 text-slate-300 hover:text-red-300 font-semibold py-3.5 rounded-xl transition flex items-center justify-center gap-2">
              <XCircle className="w-5 h-5" /> Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default IncidentDetail;
