"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// We will create dynamic L.divIcon inside the component instead of static icons

export default function MapComponent({ pickups = [], showRoutePath = false }: { pickups?: any[], showRoutePath?: boolean }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-full w-full bg-eco-bg animate-pulse rounded-2xl" />;

  // Extract all valid positions to draw a Polyline route
  const pendingPickups = pickups.filter(p => p.pos && p.status === 'Pending');
  const completedPickups = pickups.filter(p => p.pos && p.status === 'Completed');
  
  const routePoints = pendingPickups.map(p => p.pos as [number, number]);

  const createNumberedIcon = (num: number) => L.divIcon({
    className: "custom-numbered-marker",
    html: `<div style="background-color: #3B82F6; color: white; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">${num}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });

  const checkIcon = L.divIcon({
    className: "custom-completed-marker",
    html: `<div style="background-color: #10B981; color: white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">✓</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  const standardPendingIcon = L.divIcon({
    className: "custom-standard-marker",
    html: `<div style="background-color: #F59E0B; border-radius: 50%; width: 20px; height: 20px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });

  return (
    <div className="h-[500px] w-full rounded-2xl overflow-hidden border border-white/40 shadow-sm relative z-0">
      <MapContainer 
        center={[8.5260, 76.9420]} 
        zoom={13} 
        style={{ height: "100%", width: "100%" }}
        zoomControl={true}
      >
        <TileLayer
          attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />
        
        {/* Draw the route between pending pickups ONLY if AI generated plan */}
        {showRoutePath && routePoints.length > 1 && (
          <Polyline positions={routePoints} color="#3B82F6" weight={4} opacity={0.8} dashArray="8, 8" />
        )}

        {/* Add Markers for Pending Pickups */}
        {pendingPickups.map((p, index) => (
          <Marker key={p.id} position={p.pos} icon={showRoutePath ? createNumberedIcon(index + 1) : standardPendingIcon}>
            <Popup>
              <div className="font-sans min-w-[150px]">
                {showRoutePath && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">Stop {index + 1}</span>
                  </div>
                )}
                <p className="font-bold text-slate-800 text-sm">{p.citizenName}</p>
                <p className="text-xs text-gray-600 mt-1">{p.category}</p>
                <p className="text-[11px] text-gray-500 mt-1 leading-tight">
                  Ward: {p.wardNumber || 'N/A'} - {p.citizenWard || 'Unknown'}, House: {p.houseNumber || 'N/A'}, {p.address || 'N/A'}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Add Markers for Completed Pickups (Checkmark) */}
        {completedPickups.map((p) => (
          <Marker key={p.id} position={p.pos} icon={checkIcon}>
            <Popup>
              <div className="font-sans min-w-[150px]">
                <p className="font-bold text-slate-800 text-sm">{p.citizenName}</p>
                <p className="text-xs text-gray-600 mt-1">{p.category}</p>
                <p className="text-[11px] text-gray-500 mt-1 leading-tight">
                  Ward: {p.wardNumber || 'N/A'} - {p.citizenWard || 'Unknown'}, House: {p.houseNumber || 'N/A'}, {p.address || 'N/A'}
                </p>
                <p className="text-xs mt-2 font-bold text-emerald-600">✅ Collected</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
