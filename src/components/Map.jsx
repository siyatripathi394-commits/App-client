import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

// Dynamic color-coded SVG marker for emergencies
const getEmergencyIcon = (urgency) => {
  let color = '#ef4444'; // Red for Critical
  if (urgency === 'High') color = '#f97316'; // Orange
  else if (urgency === 'Medium') color = '#eab308'; // Yellow
  else if (urgency === 'Low') color = '#3b82f6'; // Blue

  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="36" height="36" style="filter: drop-shadow(0px 3px 6px rgba(0,0,0,0.4));">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-emergency-marker',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
  });
};

// Pulse style green marker for user's current location
const getUserLocationIcon = () => {
  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40">
      <circle cx="12" cy="12" r="10" fill="#10b981" fill-opacity="0.2" class="animate-ping" style="transform-origin: center;" />
      <circle cx="12" cy="12" r="8" fill="#10b981" fill-opacity="0.4" />
      <circle cx="12" cy="12" r="4" fill="#ffffff" stroke="#10b981" stroke-width="2" />
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-user-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
};

// Sub-component to handle map centering and navigation shifts dynamically
const MapChangeView = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const MapComponent = ({ center, emergencies = [], userLocation = null, onSelectEmergency = null }) => {
  const mapCenter = center || [37.7749, -122.4194]; // Default San Francisco
  
  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800">
      <MapContainer
        center={mapCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="w-full h-full z-10"
      >
        <MapChangeView center={mapCenter} />
        
        {/* OpenStreetMap tile provider with dark mode styles applied through index.css */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="dark-map-tiles"
        />

        {/* User Location Pin */}
        {userLocation && userLocation.lat && userLocation.lng && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={getUserLocationIcon()}>
            <Popup>
              <div className="text-xs font-semibold text-slate-200">You are here</div>
            </Popup>
          </Marker>
        )}

        {/* Emergencies pins */}
        {emergencies.map((item) => {
          const id = item.id || item._id;
          if (!item.lat || !item.long) return null;
          
          return (
            <Marker
              key={id}
              position={[item.lat, item.long]}
              icon={getEmergencyIcon(item.urgency)}
            >
              <Popup>
                <div className="p-1 min-w-[200px] text-slate-100">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-bold text-sm text-slate-200">{item.type}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.urgency === 'Critical' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                      item.urgency === 'High' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                      item.urgency === 'Medium' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                      'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    }`}>
                      {item.urgency}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 mb-2">{item.description}</p>
                  <div className="text-[10px] text-slate-500 flex justify-between items-center border-t border-slate-800 pt-1.5">
                    <span>Status: <strong className="text-slate-300">{item.status}</strong></span>
                    {onSelectEmergency && (
                      <button
                        onClick={() => onSelectEmergency(item)}
                        className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                      >
                        Details
                      </button>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapComponent;
