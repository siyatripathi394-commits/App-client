import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import MapComponent from '../components/Map.jsx';
import { AlertTriangle, MapPin, CheckCircle, Navigation, Shield, Clock, HeartHandshake, ListFilter } from 'lucide-react';

const API_URL = "https://app-server-yqpg.onrender.com";

const VolunteerDashboard = () => {
  const { apiHeaders, user } = useAuth();
  
  // Geolocation states
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  // Emergencies state
  const [emergencies, setEmergencies] = useState([]);
  const [loadingEmergencies, setLoadingEmergencies] = useState(true);
  const [selectedEmergency, setSelectedEmergency] = useState(null);
  
  // Map focusing coordinate
  const [mapCenter, setMapCenter] = useState([37.7749, -122.4194]); // default SF
  
  // Action status state
  const [actionError, setActionError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [processingId, setProcessingId] = useState(null);

  // Trigger geolocation on mount
  useEffect(() => {
    getUserLocation();
  }, []);

  // Fetch nearby emergencies once coordinates are set
  useEffect(() => {
    if (userCoords) {
      fetchNearbyEmergencies(userCoords.lat, userCoords.lng);
      setMapCenter([userCoords.lat, userCoords.lng]);
    }
  }, [userCoords]);

  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by this browser.');
      setLoadingEmergencies(false);
      return;
    }

    setLocating(true);
    setLocError('');
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocating(false);
      },
      (error) => {
        console.error("GPS error:", error);
        setLocError('GPS tracking disabled. Allow browser location access to discover nearby cases.');
        setLocating(false);
        setLoadingEmergencies(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const fetchNearbyEmergencies = async (lat, lng) => {
    setLoadingEmergencies(true);
    try {
      const response = await fetch(`${API_URL}/api/emergencies/nearby?lat=${lat}&long=${lng}&maxDistance=50`, {
        headers: apiHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setEmergencies(data);
      } else {
        const errData = await response.json();
        setLocError(errData.message || 'Error loading nearby incidents');
      }
    } catch (e) {
      console.error(e);
      setLocError('API network failure while retrieving incidents');
    } finally {
      setLoadingEmergencies(false);
    }
  };

  const handleAcceptTask = async (id) => {
    setActionError('');
    setSuccessMsg('');
    setProcessingId(id);
    try {
      const response = await fetch(`${API_URL}/api/emergencies/${id}/assign`, {
        method: 'PATCH',
        headers: apiHeaders(),
        body: JSON.stringify({}) // Emtpy body triggers self-assign in our router
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Could not accept task');
      }

      setSuccessMsg('Task accepted! Navigate to the site immediately.');
      
      // Refresh list
      if (userCoords) {
        await fetchNearbyEmergencies(userCoords.lat, userCoords.lng);
      }
    } catch (err) {
      setActionError(err.message || 'Error accepting task');
    } finally {
      setProcessingId(null);
    }
  };

  const focusOnIncident = (item) => {
    setSelectedEmergency(item);
    setMapCenter([item.lat, item.long]);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header section */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <Shield className="h-5 w-5 text-indigo-400" />
            Volunteer Incident Center
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Accept critical rescue and support duties nearby. Keep safe, coordinate on-site.
          </p>
        </div>

        {/* GPS status */}
        <div className="flex items-center gap-3">
          {userCoords ? (
            <span className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Navigation className="h-3 w.3" />
              <span>GPS Connected</span>
            </span>
          ) : (
            <button
              onClick={getUserLocation}
              disabled={locating}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer disabled:opacity-50"
            >
              <Navigation className={`h-3 w-3 ${locating ? 'animate-spin' : ''}`} />
              <span>{locating ? 'Connecting...' : 'Connect GPS Location'}</span>
            </button>
          )}
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-start gap-3">
          <CheckCircle className="h-5 w-5 shrink-0 text-emerald-400 animate-bounce" />
          <p>{successMsg}</p>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
          <p>{actionError}</p>
        </div>
      )}

      {locError && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
          <p>{locError}</p>
        </div>
      )}

      {/* Main Grid: List left, Map right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT PANEL: ACTIVE INCIDENTS (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <ListFilter className="h-4 w-4" />
              Active Cases ({emergencies.length})
            </h3>
            <span className="text-[10px] text-slate-500">Sorted by proximity & urgency</span>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[600px] pr-2">
            {loadingEmergencies ? (
              <div className="text-center py-12 text-slate-500 text-sm">
                <div className="h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <span>Scanning coordinates...</span>
              </div>
            ) : emergencies.length === 0 ? (
              <div className="text-center py-16 text-slate-500 text-sm bg-slate-900/10 border border-dashed border-slate-850 rounded-2xl p-6">
                <MapPin className="h-8 w-8 mx-auto mb-3 text-slate-700" />
                <p className="font-semibold text-slate-400 mb-1">No nearby incidents found</p>
                <p className="text-xs text-slate-500">Either GPS location is missing or there are no unresolved emergencies within 50km.</p>
              </div>
            ) : (
              emergencies.map((item) => {
                const id = item.id || item._id;
                const isSelected = selectedEmergency && (selectedEmergency.id === id || selectedEmergency._id === id);

                return (
                  <div
                    key={id}
                    onClick={() => focusOnIncident(item)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-3 relative ${
                      isSelected
                        ? 'bg-slate-900 border-indigo-500/80 shadow-md shadow-indigo-500/5'
                        : 'glass-card border-slate-850 hover:border-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-indigo-400 block tracking-wider uppercase">
                          {item.type}
                        </span>
                        <h4 className="font-bold text-sm text-slate-200 mt-0.5">{item.location}</h4>
                      </div>
                      
                      {/* Urgency Badge */}
                      <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                        item.urgency === 'Critical' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        item.urgency === 'High' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                        item.urgency === 'Medium' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                        'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                      }`}>
                        {item.urgency}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    {item.aiSummary && (
                      <div className="text-[10px] bg-slate-955 p-2 rounded-lg border border-slate-900 text-slate-300">
                        <span className="font-bold text-[8px] uppercase tracking-wider text-blue-400 block mb-0.5">AI Summary</span>
                        {item.aiSummary}
                      </div>
                    )}

                    {/* Needs checklist */}
                    <div className="flex flex-wrap gap-1">
                      {item.needs && item.needs.map((need, idx) => (
                        <span key={idx} className="text-[9px] px-1.5 py-0.5 bg-slate-950/60 rounded border border-slate-900 text-slate-400">
                          {need.type}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-900 pt-3 mt-1 text-[10px] text-slate-500">
                      <span className="font-bold text-slate-400 flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-500" />
                        {item.distance ? `${item.distance.toFixed(1)} km away` : 'Calculating...'}
                      </span>

                      {item.status === 'New' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAcceptTask(id);
                          }}
                          disabled={processingId === id}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-md shadow-indigo-600/10 cursor-pointer disabled:opacity-50"
                        >
                          <HeartHandshake className="h-3.5 w-3.5" />
                          <span>{processingId === id ? 'Accepting...' : 'Accept Task'}</span>
                        </button>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold border border-slate-700/60">
                          Status: {item.status} {item.assignedVolunteerId === user.id ? '(You)' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANEL: INTERACTIVE MAP VIEW (7 cols) */}
        <div className="lg:col-span-7 h-[650px] flex flex-col">
          <MapComponent
            center={mapCenter}
            emergencies={emergencies}
            userLocation={userCoords}
            onSelectEmergency={focusOnIncident}
          />
        </div>

      </div>
    </div>
  );
};

export default VolunteerDashboard;
