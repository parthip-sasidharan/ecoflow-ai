"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix Leaflet's default icon path issues in Next.js
const customIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// A green icon for completed pickups
const completedIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export default function MapComponent({ pickups = [] }: { pickups?: any[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-full w-full bg-eco-bg animate-pulse rounded-2xl" />;

  // Extract all valid positions to draw a Polyline route
  const routePoints = pickups
    .filter(p => p.pos && p.status === 'Pending')
    .map(p => p.pos as [number, number]);

  return (
    <div className="h-[500px] w-full rounded-2xl overflow-hidden border border-white/40 shadow-sm relative z-0">
      <MapContainer 
        center={[8.5260, 76.9420]} 
        zoom={13} 
        style={{ height: "100%", width: "100%" }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Draw the route between pending pickups */}
        {routePoints.length > 1 && (
          <Polyline positions={routePoints} color="#2E7D32" weight={4} opacity={0.6} dashArray="10, 10" />
        )}

        {/* Add Markers for Pickups */}
        {pickups.filter(p => p.pos).map((p) => {
          const isCompleted = p.status === 'Completed';
          return (
            <Marker key={p.id} position={p.pos} icon={isCompleted ? completedIcon : customIcon}>
              <Popup>
                <div className="font-sans min-w-[150px]">
                  <p className="font-bold text-eco-dark-green text-sm">{p.citizenName}</p>
                  <p className="text-xs text-gray-600 mt-1">{p.category}</p>
                  <p className="text-xs mt-2 font-semibold">
                    Status: {isCompleted ? "✅ Collected" : "⏳ Pending"}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
