import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { Shield, MapPin, Building2, Phone, Mail, FileText, ChevronDown, Search, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';

// Fix default leaflet icon paths
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// ─── Free APIs — no key required ────────────────────────────────────────────
const COUNTRIESNOW_STATES = 'https://countriesnow.space/api/v0.1/countries/states';
const COUNTRIESNOW_CITIES = 'https://countriesnow.space/api/v0.1/countries/state/cities';
const POSTAL_API = 'https://api.postalpincode.in/pincode';
const OVERPASS_API = 'https://overpass-api.de/api/interpreter';

// Map click handler
const LocationPicker = ({ setLat, setLng }: { setLat: (v: number) => void; setLng: (v: number) => void }) => {
  useMapEvents({ click(e) { setLat(e.latlng.lat); setLng(e.latlng.lng); } });
  return null;
};

const STEPS = ['Location', 'Hospital Details', 'Contact Info', 'Review'];

// Debounce helper
const useDebounce = (fn: (...args: any[]) => void, delay: number) => {
  const timer = useRef<ReturnType<typeof setTimeout>>();
  return useCallback((...args: any[]) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => fn(...args), delay);
  }, [fn, delay]);
};

const RegisterHospital = () => {
  const navigate = useNavigate();

  // Steps & form state
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  // ─── Step 0: Location ───────────────────────────────────────────────
  const [states, setStates] = useState<string[]>([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [selectedState, setSelectedState] = useState('');

  const [districts, setDistricts] = useState<string[]>([]);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const [pincode, setPincode] = useState('');
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  const [lat, setLat] = useState(20.5937);
  const [lng, setLng] = useState(78.9629);

  // ─── Step 1: Hospital Details ────────────────────────────────────────
  const [hospitalName, setHospitalName] = useState('');
  const [hospitalSuggestions, setHospitalSuggestions] = useState<any[]>([]);
  const [searchingHospitals, setSearchingHospitals] = useState(false);
  const [hospitalSearched, setHospitalSearched] = useState(false);
  const [licenseNumber, setLicenseNumber] = useState('');
  const hospitalInputRef = useRef<HTMLInputElement>(null);

  // ─── Step 2: Contact Info ───────────────────────────────────────────
  const [adminName, setAdminName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // ─── LOAD ALL INDIAN STATES on mount ────────────────────────────────
  useEffect(() => {
    setStatesLoading(true);
    fetch(COUNTRIESNOW_STATES, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'India' }),
    })
      .then(r => r.json())
      .then(data => {
        const stateNames: string[] = (data?.data?.states || [])
          .map((s: any) => s.name)
          .sort();
        setStates(stateNames);
      })
      .catch(() => {
        // Comprehensive fallback of all Indian states & UTs
        setStates([
          'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam',
          'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu',
          'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
          'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh',
          'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
          'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
          'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
        ]);
      })
      .finally(() => setStatesLoading(false));
  }, []);

  // ─── LOAD DISTRICTS when state changes ──────────────────────────────
  useEffect(() => {
    if (!selectedState) { setDistricts([]); setSelectedDistrict(''); return; }
    setDistrictsLoading(true);
    setSelectedDistrict('');
    fetch(COUNTRIESNOW_CITIES, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'India', state: selectedState }),
    })
      .then(r => r.json())
      .then(data => {
        const cities: string[] = (data?.data || []).sort();
        setDistricts(cities);
      })
      .catch(() => setDistricts([]))
      .finally(() => setDistrictsLoading(false));
  }, [selectedState]);

  // ─── PINCODE AUTOFILL ────────────────────────────────────────────────
  useEffect(() => {
    if (pincode.length !== 6) { setPincodeStatus('idle'); return; }
    setPincodeLoading(true);
    setPincodeStatus('idle');
    fetch(`${POSTAL_API}/${pincode}`)
      .then(r => r.json())
      .then(data => {
        if (data?.[0]?.Status === 'Success' && data[0].PostOffice?.length > 0) {
          const info = data[0].PostOffice[0];
          const apiState = info.State as string;
          const apiDistrict = info.District as string;

          // Set the state first — districts will load via the useEffect above
          setSelectedState(apiState);

          // After districts load (next tick with a brief wait), set the district
          // We store it and apply once districts update
          setPendingDistrict(apiDistrict);
          setPincodeStatus('ok');
        } else {
          setPincodeStatus('error');
        }
      })
      .catch(() => setPincodeStatus('error'))
      .finally(() => setPincodeLoading(false));
  }, [pincode]);

  // Pending district to apply after districts load from the pincode autofill
  const [pendingDistrict, setPendingDistrict] = useState('');
  useEffect(() => {
    if (!pendingDistrict || districts.length === 0) return;
    // Try exact match first, then case-insensitive
    const match = districts.find(d => d.toLowerCase() === pendingDistrict.toLowerCase()) || '';
    if (match) setSelectedDistrict(match);
    setPendingDistrict('');
  }, [districts, pendingDistrict]);

  // ─── OVERPASS HOSPITAL SEARCH ─────────────────────────────────────────
  const searchHospitals = useCallback(async (query: string) => {
    // Need at least a district or state for bounding
    const area = selectedDistrict || selectedState;
    if (!area) return;
    setSearchingHospitals(true);
    setHospitalSearched(true);
    try {
      // Case-insensitive area match; search hospitals with optional name filter
      const nameFilter = query.trim() ? `["name"~"${query.replace(/"/g, '')}", i]` : '';
      const overpassQuery = `
[out:json][timeout:20];
(
  area["name"~"${area}", i]["boundary"="administrative"]->.a;
  area["name"~"${area}", i]["place"]->.b;
  area["name"~"${area}", i]->.c;
);
(
  node["amenity"="hospital"]${nameFilter}(area.a);
  node["amenity"="hospital"]${nameFilter}(area.b);
  node["amenity"="hospital"]${nameFilter}(area.c);
  node["amenity"="clinic"]${nameFilter}(area.a);
  way["amenity"="hospital"]${nameFilter}(area.a);
);
out center 30;`.trim();

      const res = await fetch(`${OVERPASS_API}?data=${encodeURIComponent(overpassQuery)}`);
      const data = await res.json();
      const elements = (data.elements || []).filter((e: any) => e.tags?.name);
      setHospitalSuggestions(elements);
    } catch {
      setHospitalSuggestions([]);
    } finally {
      setSearchingHospitals(false);
    }
  }, [selectedDistrict, selectedState]);

  const debouncedSearch = useDebounce(searchHospitals, 600);

  // Auto-search when entering step 1 with a district selected
  useEffect(() => {
    if (step === 1 && (selectedDistrict || selectedState)) {
      searchHospitals('');
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectHospital = (h: any) => {
    const name = h.tags?.name || h.tags?.['name:en'] || '';
    setHospitalName(name);
    const hLat = h.lat ?? h.center?.lat;
    const hLng = h.lon ?? h.center?.lon;
    if (hLat) setLat(hLat);
    if (hLng) setLng(hLng);
    setHospitalSuggestions([]);
  };

  // ─── SUBMIT ───────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setSubmitting(true);
    setFormError('');
    try {
      await api.post('/hospitals/register', {
        name: hospitalName,
        lat, lng,
        address: `${selectedDistrict}, ${selectedState} - ${pincode}`,
        state: selectedState,
        district: selectedDistrict,
        pincode,
        license_number: licenseNumber,
        admin_name: adminName,
        phone,
        email,
      });
      setSubmitted(true);
    } catch (err: any) {
      setFormError(err?.response?.data?.error || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── SUCCESS SCREEN ───────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-500/20 border border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Application Submitted!</h1>
          <p className="text-slate-400 mb-8">
            Pending review. Once approved, credentials are sent to{' '}
            <span className="text-white font-medium">{email}</span>.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="bg-red-600 hover:bg-red-500 text-white font-semibold px-6 py-3 rounded-lg transition"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-red-600/5 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link to="/login" className="text-slate-500 hover:text-slate-300 transition text-sm">← Back to Login</Link>
        </div>
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-red-600/20 border border-red-500/30 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Hospital Registration</h1>
            <p className="text-slate-400 text-sm">Apply to join the Haven Emergency Network</p>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-colors flex-shrink-0
                ${i < step ? 'bg-green-500 text-white' : i === step ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`ml-2 text-sm hidden sm:block flex-shrink-0 ${i === step ? 'text-white font-medium' : 'text-slate-500'}`}>{s}</span>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-3 ${i < step ? 'bg-green-500/50' : 'bg-slate-800'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-6 md:p-8">

          {/* ══════════════ STEP 0 — LOCATION ══════════════ */}
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-red-400" /> Hospital Location
              </h2>

              {/* Pincode */}
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">
                  Pincode / ZIP{' '}
                  <span className="text-slate-500 font-normal">(auto-fills State &amp; District)</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-pincode"
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={e => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 110001"
                    className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-4 py-3 pr-10 text-sm focus:outline-none focus:border-red-500 transition"
                  />
                  {pincodeLoading && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
                  )}
                  {!pincodeLoading && pincodeStatus === 'ok' && (
                    <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-400" />
                  )}
                  {!pincodeLoading && pincodeStatus === 'error' && (
                    <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-400" />
                  )}
                </div>
                {pincodeStatus === 'ok' && (
                  <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> State and district auto-filled from pincode
                  </p>
                )}
                {pincodeStatus === 'error' && (
                  <p className="text-xs text-red-400 mt-1">Invalid or unrecognised pincode. Select manually below.</p>
                )}
              </div>

              {/* State / District */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">State / UT</label>
                  <div className="relative">
                    <select
                      id="reg-state"
                      value={selectedState}
                      onChange={e => setSelectedState(e.target.value)}
                      className="w-full appearance-none bg-slate-800/60 border border-slate-700 text-white rounded-lg px-4 py-3 pr-9 text-sm focus:outline-none focus:border-red-500 transition"
                    >
                      <option value="">{statesLoading ? 'Loading...' : 'Select State'}</option>
                      {states.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {statesLoading
                      ? <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin pointer-events-none" />
                      : <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    }
                  </div>
                </div>
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">District / City</label>
                  <div className="relative">
                    <select
                      id="reg-district"
                      value={selectedDistrict}
                      onChange={e => setSelectedDistrict(e.target.value)}
                      disabled={!selectedState || districtsLoading}
                      className="w-full appearance-none bg-slate-800/60 border border-slate-700 text-white rounded-lg px-4 py-3 pr-9 text-sm focus:outline-none focus:border-red-500 transition disabled:opacity-50"
                    >
                      <option value="">
                        {districtsLoading ? 'Loading...' : !selectedState ? 'Select state first' : 'Select District'}
                      </option>
                      {districts.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    {districtsLoading
                      ? <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin pointer-events-none" />
                      : <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    }
                  </div>
                  {districts.length > 0 && (
                    <p className="text-xs text-slate-600 mt-1">{districts.length} districts loaded</p>
                  )}
                </div>
              </div>

              {/* Map */}
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">
                  Pin your exact location <span className="text-slate-500 font-normal">(click on map)</span>
                </label>
                <div className="h-52 rounded-xl overflow-hidden border border-slate-700">
                  <MapContainer center={[lat, lng]} zoom={5} className="h-full w-full">
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution="&copy; OpenStreetMap contributors"
                    />
                    <LocationPicker setLat={setLat} setLng={setLng} />
                    <Marker position={[lat, lng]} />
                  </MapContainer>
                </div>
                <p className="text-xs text-slate-500 mt-1">Lat: {lat.toFixed(5)}, Lng: {lng.toFixed(5)}</p>
              </div>

              <button
                onClick={() => setStep(1)}
                disabled={!selectedState || !selectedDistrict}
                className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors"
              >
                Continue to Hospital Details →
              </button>
            </div>
          )}

          {/* ══════════════ STEP 1 — HOSPITAL DETAILS ══════════════ */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-red-400" /> Hospital Details
              </h2>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">
                  Hospital Name{' '}
                  <span className="text-slate-500 font-normal">
                    — searching in {selectedDistrict || selectedState}
                  </span>
                </label>

                <div className="relative">
                  <input
                    id="reg-hospital-name"
                    ref={hospitalInputRef}
                    type="text"
                    value={hospitalName}
                    onChange={e => {
                      setHospitalName(e.target.value);
                      debouncedSearch(e.target.value);
                    }}
                    onFocus={() => {
                      // Always load suggestions on focus
                      searchHospitals(hospitalName);
                    }}
                    placeholder="Click here to browse hospitals in your area..."
                    className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-4 py-3 pr-10 text-sm focus:outline-none focus:border-red-500 transition"
                  />
                  {searchingHospitals
                    ? <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
                    : <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  }
                </div>

                {/* Dropdown suggestions */}
                {hospitalSuggestions.length > 0 && (
                  <div className="mt-1 bg-slate-800 border border-slate-700 rounded-xl overflow-hidden max-h-56 overflow-y-auto shadow-xl">
                    {hospitalSuggestions.map((h: any, idx: number) => (
                      <button
                        key={h.id ?? idx}
                        type="button"
                        onClick={() => handleSelectHospital(h)}
                        className="w-full text-left px-4 py-3 text-sm text-slate-200 hover:bg-slate-700 transition border-b border-slate-700/40 last:border-0"
                      >
                        <span className="font-medium">{h.tags?.name}</span>
                        {(h.tags?.['addr:city'] || h.tags?.['addr:street']) && (
                          <span className="text-slate-500 ml-2 text-xs">
                            {[h.tags?.['addr:street'], h.tags?.['addr:city']].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {/* Status messages */}
                {hospitalSearched && !searchingHospitals && hospitalSuggestions.length === 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    No hospitals found in {selectedDistrict || selectedState} — type your hospital name manually.
                  </p>
                )}
                {!hospitalSearched && !searchingHospitals && (
                  <p className="text-xs text-slate-500 mt-1">
                    Click the field above to auto-load all hospitals in {selectedDistrict || selectedState}.
                  </p>
                )}
              </div>

              {/* Manual hospital name entry is also valid */}
              {hospitalName && !hospitalSuggestions.length && (
                <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-800/40 rounded-lg px-3 py-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
                  Using manually entered name: <span className="text-white font-medium">{hospitalName}</span>
                </div>
              )}

              {/* License Number */}
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Government License / Registration Number
                </label>
                <input
                  id="reg-license"
                  type="text"
                  value={licenseNumber}
                  onChange={e => setLicenseNumber(e.target.value)}
                  placeholder="e.g. DL/HOSP/2024/0012"
                  className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition"
                />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(0)} className="flex-1 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white font-medium py-3 rounded-lg transition">← Back</button>
                <button
                  onClick={() => setStep(2)}
                  disabled={!hospitalName || !licenseNumber}
                  className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* ══════════════ STEP 2 — CONTACT INFO ══════════════ */}
          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Phone className="w-5 h-5 text-red-400" /> Contact Information
              </h2>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">Administrator Full Name</label>
                <input id="reg-admin-name" type="text" value={adminName} onChange={e => setAdminName(e.target.value)} placeholder="Dr. Ramesh Kumar" className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition" />
              </div>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> Official Hospital Email{' '}
                  <span className="text-slate-500 font-normal">(credentials sent here)</span>
                </label>
                <input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@cityhospital.in" className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition" />
              </div>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Dispatch Phone Number
                </label>
                <input id="reg-phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition" />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white font-medium py-3 rounded-lg transition">← Back</button>
                <button onClick={() => setStep(3)} disabled={!adminName || !email || !phone} className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition">Review →</button>
              </div>
            </div>
          )}

          {/* ══════════════ STEP 3 — REVIEW & SUBMIT ══════════════ */}
          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white">Review &amp; Submit</h2>

              <div className="bg-slate-800/60 rounded-xl p-5 space-y-3 text-sm divide-y divide-slate-700/40">
                {[
                  ['Hospital', hospitalName],
                  ['Location', `${selectedDistrict}, ${selectedState}`],
                  ['Pincode', pincode || '—'],
                  ['Coordinates', `${lat.toFixed(5)}, ${lng.toFixed(5)}`],
                  ['License No.', licenseNumber],
                  ['Administrator', adminName],
                  ['Email', email],
                  ['Phone', phone],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-3 pt-3 first:pt-0">
                    <span className="text-slate-500 w-28 flex-shrink-0">{label}</span>
                    <span className="text-white font-medium break-all">{value}</span>
                  </div>
                ))}
              </div>

              {formError && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {formError}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="flex-1 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white font-medium py-3 rounded-lg transition">← Back</button>
                <button
                  id="reg-submit"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
                >
                  {submitting
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                    : 'Submit Application'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterHospital;
