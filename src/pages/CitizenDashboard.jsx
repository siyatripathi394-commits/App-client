import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldAlert, MapPin, Image as ImageIcon, CheckCircle, RefreshCw, AlertTriangle, Clock, Activity, FileText } from 'lucide-react';

const API_URL = "https://app-server-yqpg.onrender.com";

const EMERGENCY_TYPES = [
  'Medical Incident',
  'Fire Hazard',
  'Flood / Water Level Rescue',
  'Structural Collapse / Trapped',
  'Vehicle Accident',
  'Earthquake Disaster',
  'Shelter Needed',
  'Hazardous Materials Leak',
  'Security Threat',
  'Other Urgent Situation'
];

const CitizenDashboard = () => {
  const { apiHeaders, user } = useAuth();
  
  // Form fields
  const [type, setType] = useState(EMERGENCY_TYPES[0]);
  const [location, setLocation] = useState('');
  const [lat, setLat] = useState(null);
  const [long, setLong] = useState(null);
  const [description, setDescription] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  
  // UI States
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [lastSubmittedAnalysis, setLastSubmittedAnalysis] = useState(null);
  
  // Real-time tracking
  const [myEmergencies, setMyEmergencies] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Auto-detect geolocation on component load
  useEffect(() => {
    detectLocation();
  }, []);

  // Fetch history and start polling
  useEffect(() => {
    fetchMyEmergencies();
    const interval = setInterval(fetchMyEmergencies, 5000); // Poll every 5s for live updates
    return () => clearInterval(interval);
  }, []);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setSubmitError('Geolocation is not supported by your browser');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLong(position.coords.longitude);
        setLocating(false);
      },
      (error) => {
        console.error("Geolocation error:", error);
        setSubmitError('Unable to retrieve your location. Please check browser permissions.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const fetchMyEmergencies = async () => {
    try {
      const response = await fetch(`${API_URL}/api/emergencies?citizenId=${user.id}`, {
        headers: apiHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setMyEmergencies(data);
      }
    } catch (err) {
      console.error("Error fetching history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Show preview
    const readerForPreview = new FileReader();
    readerForPreview.onloadend = () => {
      setImagePreview(readerForPreview.result);
    };
    readerForPreview.readAsDataURL(file);

    // Convert to base64
    const readerForBase64 = new FileReader();
    readerForBase64.onloadend = () => {
      setImageBase64(readerForBase64.result);
    };
    readerForBase64.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!lat || !long) {
      setSubmitError('GPS Coordinates are required. Please allow location permissions and try again.');
      return;
    }
    if (!description.trim()) {
      setSubmitError('Description is required.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/emergencies`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify({
          type,
          location,
          lat,
          long,
          description,
          imageUrl: imageBase64
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit emergency report');
      }

      // Success
      setLastSubmittedAnalysis(data);
      // Reset form
      setDescription('');
      setLocation('');
      setImageBase64('');
      setImagePreview('');
      fetchMyEmergencies();
    } catch (err) {
      setSubmitError(err.message || 'Error submitting report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* LEFT: REPORT FORM (7 columns) */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <ShieldAlert className="h-6 w-6 text-rose-500 animate-pulse" />
            <h2 className="text-xl font-bold text-slate-100">Report an Emergency</h2>
          </div>

          {submitError && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
              <p>{submitError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Emergency Incident Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl py-3 px-4 text-slate-100 text-sm outline-none transition-all cursor-pointer"
                >
                  {EMERGENCY_TYPES.map((t) => (
                    <option key={t} value={t} className="bg-slate-950 text-slate-200">
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Location / Landmarks Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Block B, 3rd Floor or Central Park North"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl py-3 px-4 text-slate-100 text-sm outline-none transition-all"
                />
              </div>
            </div>

            {/* Geolocation Status Indicator */}
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MapPin className={`h-5 w-5 ${lat ? 'text-emerald-400' : 'text-slate-500'}`} />
                <div>
                  <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">
                    GPS Geolocation
                  </span>
                  {lat && long ? (
                    <span className="text-xs text-slate-200 font-mono">
                      Latitude: {lat.toFixed(5)}, Longitude: {long.toFixed(5)}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500 font-medium">
                      {locating ? 'Acquiring GPS Signal...' : 'Coordinates required'}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={detectLocation}
                disabled={locating}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${locating ? 'animate-spin' : ''}`} />
                <span>Reload</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Describe the Situation
              </label>
              <textarea
                required
                rows="4"
                placeholder="Detail what is happening, how many people are affected, and if there are injuries. Be as clear as possible for Gemini AI's resource analysis."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl py-3 px-4 text-slate-100 text-sm outline-none transition-all resize-none"
              ></textarea>
            </div>

            {/* Image Upload Area */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Attach Supporting Photo (Optional)
              </label>
              <div className="flex gap-4 items-center">
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-blue-500/40 rounded-xl px-6 py-5 cursor-pointer bg-slate-900/20 transition-all shrink-0">
                  <ImageIcon className="h-5 w-5 text-slate-400 mb-1" />
                  <span className="text-xs font-medium text-slate-300">Choose File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                {imagePreview ? (
                  <div className="relative h-20 w-28 rounded-xl overflow-hidden border border-slate-800 group shadow-lg">
                    <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview('');
                        setImageBase64('');
                      }}
                      className="absolute inset-0 bg-slate-950/80 text-rose-400 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 font-medium">No photo selected</span>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || locating}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-4 px-6 rounded-xl text-sm transition-all shadow-lg shadow-rose-600/10 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Gemini AI is analyzing resources...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  <span>Submit Emergency Broadcast</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Gemini AI Result Card */}
        {lastSubmittedAnalysis && (
          <div className="glass-panel border-l-4 border-l-emerald-500 rounded-2xl p-6 border border-slate-800 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-400 animate-bounce" />
                <span className="font-bold text-slate-100">AI Emergency Analysis Ready</span>
              </div>
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                lastSubmittedAnalysis.urgency === 'Critical' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                lastSubmittedAnalysis.urgency === 'High' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                lastSubmittedAnalysis.urgency === 'Medium' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                'bg-blue-500/20 text-blue-300 border border-blue-500/30'
              }`}>
                Urgency: {lastSubmittedAnalysis.urgency}
              </span>
            </div>

            <p className="text-sm font-semibold text-slate-200 bg-slate-900/60 p-4 rounded-xl mb-4 leading-relaxed border border-slate-850">
              {lastSubmittedAnalysis.aiSummary}
            </p>

            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Extracted Actionable Needs
              </span>
              <div className="flex flex-wrap gap-2">
                {lastSubmittedAnalysis.needs && lastSubmittedAnalysis.needs.length > 0 ? (
                  lastSubmittedAnalysis.needs.map((need, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
                      <strong>{need.type}</strong>
                      <span className="text-[10px] text-slate-500">({need.urgency})</span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No specific resources requested.</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: TRACKING STATUS LIST (5 columns) */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl flex-grow flex flex-col">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-900">
            <div className="flex items-center gap-3">
              <Activity className="h-5 w-5 text-blue-400 animate-pulse" />
              <h2 className="font-bold text-lg text-slate-100">Live Status Updates</h2>
            </div>
            <span className="flex items-center gap-1 text-[10px] bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full text-emerald-400 font-semibold animate-pulse">
              <span className="h-1 w-1 bg-emerald-400 rounded-full"></span>
              Live Polling
            </span>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[600px] pr-2 flex-grow">
            {loadingHistory ? (
              <div className="text-center py-8 text-slate-500 text-sm">
                <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-slate-400" />
                <span>Loading your reports...</span>
              </div>
            ) : myEmergencies.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-sm bg-slate-900/20 rounded-2xl border border-dashed border-slate-850 p-6">
                <FileText className="h-8 w-8 mx-auto mb-3 text-slate-600" />
                <p className="font-semibold text-slate-400 mb-1">No reports filed yet</p>
                <p className="text-xs text-slate-500">Your reported emergencies will appear here for live tracking.</p>
              </div>
            ) : (
              myEmergencies.map((item) => {
                const id = item.id || item._id;
                
                // Color configuration by status
                let statusBadgeColor = 'bg-slate-900 text-slate-400 border-slate-800';
                if (item.status === 'Assigned') statusBadgeColor = 'bg-blue-500/10 text-blue-300 border-blue-500/20';
                if (item.status === 'In Progress') statusBadgeColor = 'bg-amber-500/10 text-amber-300 border-amber-500/20';
                if (item.status === 'Resolved') statusBadgeColor = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';

                return (
                  <div
                    key={id}
                    className="p-4 rounded-xl bg-slate-900/30 border border-slate-850 hover:border-slate-800 transition-colors flex flex-col gap-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-slate-200">{item.type}</h4>
                        <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
                          ID: {id.substring(0, 8)} • {item.location}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadgeColor}`}>
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    {item.aiSummary && (
                      <div className="text-[11px] bg-slate-900/60 p-2.5 rounded-lg border border-slate-850 text-slate-300 leading-relaxed font-medium">
                        <span className="font-bold text-[9px] uppercase tracking-wider text-blue-400 block mb-0.5">AI Summary</span>
                        {item.aiSummary}
                      </div>
                    )}

                    <div className="flex flex-wrap justify-between items-center gap-2 text-[10px] border-t border-slate-900 pt-2 text-slate-500">
                      <span className="flex items-center gap-1 font-semibold">
                        <Clock className="h-3 w-3" />
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {item.assignedVolunteerName && (
                        <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-300 font-medium">
                          Assigned: <strong className="text-blue-400">{item.assignedVolunteerName}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitizenDashboard;
