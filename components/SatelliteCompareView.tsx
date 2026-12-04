'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeftRight,
  Compass,
  ExternalLink,
  Layers,
  Map as MapIcon,
  Minus,
  Navigation,
  Plus,
  Ruler,
  Satellite,
} from 'lucide-react';
import type { PlotListing } from '@/lib/types';

interface SatelliteCompareViewProps {
  plot: PlotListing;
  onSwitchToLocationMap: () => void;
  onSwitchToSiteMap: () => void;
}

// Esri Wayback historical release (2014–2016 archive) vs Current Esri World Imagery
const HISTORICAL_TILE_URL =
  'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}';
const CURRENT_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const LABELS_OVERLAY_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

function drawLayoutOverlay(map: L.Map, lat: number, lng: number): L.LayerGroup {
  const group = L.layerGroup();
  const dLat = 0.0012;
  const dLng = 0.0016;

  // Outer sanctioned project layout boundary
  const outerBounds: L.LatLngBoundsExpression = [
    [lat - dLat, lng - dLng],
    [lat + dLat, lng + dLng],
  ];
  L.rectangle(outerBounds, {
    color: '#10b981',
    weight: 2.5,
    fillColor: '#10b981',
    fillOpacity: 0.14,
    dashArray: '6 4',
  }).addTo(group);

  // Internal main avenue road line
  L.polyline(
    [
      [lat, lng - dLng],
      [lat, lng + dLng],
    ],
    { color: '#ffffff', weight: 4, opacity: 0.85 }
  ).addTo(group);

  // Parcel grid dividers (north & south rows)
  for (let i = 1; i <= 4; i++) {
    const x = lng - dLng + (i * (dLng * 2)) / 5;
    L.polyline(
      [
        [lat - dLat, x],
        [lat + dLat, x],
      ],
      { color: '#a7f3d0', weight: 1.2, opacity: 0.75 }
    ).addTo(group);
  }

  group.addTo(map);
  return group;
}

export default function SatelliteCompareView({
  plot,
  onSwitchToLocationMap,
  onSwitchToSiteMap,
}: SatelliteCompareViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const currentMapElRef = useRef<HTMLDivElement | null>(null);
  const histMapElRef = useRef<HTMLDivElement | null>(null);
  const currentMapRef = useRef<L.Map | null>(null);
  const histMapRef = useRef<L.Map | null>(null);
  const overlaysRef = useRef<L.LayerGroup[]>([]);

  const [splitPercent, setSplitPercent] = useState(50);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);

  // Initialize dual synchronized satellite Leaflet maps
  useEffect(() => {
    if (!currentMapElRef.current || !histMapElRef.current) return;
    if (currentMapRef.current || histMapRef.current) return;

    const currentMap = L.map(currentMapElRef.current, {
      center: [plot.coordinates.lat, plot.coordinates.lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
    });
    L.tileLayer(CURRENT_TILE_URL, { maxZoom: 19 }).addTo(currentMap);
    L.tileLayer(LABELS_OVERLAY_URL, { maxZoom: 19, opacity: 0.85 }).addTo(currentMap);

    const histMap = L.map(histMapElRef.current, {
      center: [plot.coordinates.lat, plot.coordinates.lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
    });
    L.tileLayer(HISTORICAL_TILE_URL, { maxZoom: 19 }).addTo(histMap);

    const syncHist = () => {
      histMap.setView(currentMap.getCenter(), currentMap.getZoom(), { animate: false });
    };
    currentMap.on('move', syncHist);
    currentMap.on('zoom', syncHist);

    currentMapRef.current = currentMap;
    histMapRef.current = histMap;

    const timer = window.setTimeout(() => {
      currentMap.invalidateSize();
      histMap.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      currentMap.off('move', syncHist);
      currentMap.off('zoom', syncHist);
      currentMap.remove();
      histMap.remove();
      currentMapRef.current = null;
      histMapRef.current = null;
      overlaysRef.current = [];
    };
  }, [plot.coordinates.lat, plot.coordinates.lng]);

  // Update center & project layout overlay when plot or overlay toggle changes
  useEffect(() => {
    const cm = currentMapRef.current;
    const hm = histMapRef.current;
    if (!cm || !hm) return;

    cm.setView([plot.coordinates.lat, plot.coordinates.lng], 16, { animate: false });
    hm.setView([plot.coordinates.lat, plot.coordinates.lng], 16, { animate: false });

    overlaysRef.current.forEach((g) => g.remove());
    overlaysRef.current = [];

    if (showOverlay) {
      overlaysRef.current.push(drawLayoutOverlay(cm, plot.coordinates.lat, plot.coordinates.lng));
      overlaysRef.current.push(drawLayoutOverlay(hm, plot.coordinates.lat, plot.coordinates.lng));
    }
  }, [plot.id, plot.coordinates.lat, plot.coordinates.lng, showOverlay]);

  const updateSplitFromClientX = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(8, Math.min(92, Math.round(pct))));
  };

  useEffect(() => {
    if (!isDraggingSlider) return;
    const handleMove = (e: PointerEvent) => updateSplitFromClientX(e.clientX);
    const handleUp = () => setIsDraggingSlider(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [isDraggingSlider]);

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${plot.coordinates.lat},${plot.coordinates.lng}`;

  return (
    <div className="w-full h-full flex flex-col bg-[#f8fafc] overflow-hidden">
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={onSwitchToLocationMap}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Map
          </button>
          <button
            type="button"
            className="px-2.5 py-1.5 text-xs font-semibold bg-white text-emerald-800 rounded-md shadow-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Satellite className="w-3.5 h-3.5" aria-hidden="true" />
            Before / After
          </button>
          <button
            type="button"
            onClick={onSwitchToSiteMap}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
            Plot Selector
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOverlay((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
              showOverlay
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            Layout Overlay
          </button>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
            Directions
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Synchronized Before/After Satellite Slider Viewport (REQ-042 – REQ-046) */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-[340px] bg-slate-900 overflow-hidden select-none"
      >
        {/* Base Layer: Current Satellite Imagery (Right Side) */}
        <div ref={currentMapElRef} className="absolute inset-0 z-0" />

        {/* Clipped Layer: Historical Satellite Imagery (Left Side) */}
        <div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        >
          <div ref={histMapElRef} className="w-full h-full" />
        </div>

        {/* Date & Imagery Source Labels (REQ-044, REQ-045) */}
        <div className="absolute top-3 left-3 z-20 bg-slate-950/80 backdrop-blur-xs text-white px-3 py-1.5 rounded-lg text-xs pointer-events-none">
          <p className="font-semibold">
            Historical · {plot.historicalSatelliteYear} Snapshot
          </p>
          <p className="text-[10px] text-slate-300">Source: Esri World Imagery Wayback</p>
        </div>

        <div className="absolute top-3 right-14 z-20 bg-emerald-950/85 backdrop-blur-xs text-white px-3 py-1.5 rounded-lg text-xs pointer-events-none text-right">
          <p className="font-semibold">
            Current · {plot.currentSatelliteYear} Satellite
          </p>
          <p className="text-[10px] text-emerald-200">Source: Esri World Imagery & Maxar</p>
        </div>

        {/* Zoom Controls */}
        <div className="absolute top-3 right-3 z-20 flex flex-col bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => currentMapRef.current?.zoomIn()}
            aria-label="Zoom in satellite comparison"
            className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-50 border-b border-slate-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => currentMapRef.current?.zoomOut()}
            aria-label="Zoom out satellite comparison"
            className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Draggable Split Divider */}
        <div
          style={{ left: `${splitPercent}%` }}
          className="absolute top-0 bottom-0 z-30 -translate-x-1/2 flex items-center justify-center pointer-events-none"
        >
          <div className="w-0.5 h-full bg-white shadow-md" />
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              setIsDraggingSlider(true);
            }}
            aria-label="Drag to compare historical and current satellite imagery"
            className="pointer-events-auto absolute w-10 h-10 rounded-full bg-white border-2 border-emerald-700 text-emerald-800 shadow-lg flex items-center justify-center cursor-ew-resize hover:scale-105 transition-transform"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* Accessible Range Scrubber at Bottom */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-slate-950/75 backdrop-blur-xs text-white px-3.5 py-1.5 rounded-full flex items-center gap-3 text-[11px]">
          <span>{plot.historicalSatelliteYear}</span>
          <input
            type="range"
            min={10}
            max={90}
            value={splitPercent}
            onChange={(e) => setSplitPercent(Number(e.target.value))}
            aria-label="Satellite timeline comparison slider"
            className="w-28 sm:w-40 accent-emerald-400 cursor-pointer"
          />
          <span>{plot.currentSatelliteYear}</span>
        </div>
      </div>

      {/* Location Intelligence: Nearby Roads, Landmarks & Amenities (REQ-047, REQ-048, REQ-049) */}
      <div className="bg-white border-t border-slate-200 px-4 sm:px-5 py-3.5 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-950">
              {plot.name} — Location Intelligence & Connectivity
            </h3>
            <p className="text-xs text-slate-500">
              {plot.locality}, {plot.city} · Coordinates:{' '}
              <span className="font-mono tabular-nums">
                {plot.coordinates.lat.toFixed(4)}°N, {plot.coordinates.lng.toFixed(4)}°E
              </span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            {plot.roadWidthFt} ft Approach Road
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {plot.nearbyAmenities.map((item) => (
            <div
              key={item.name}
              className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {item.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{item.category}</p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-800 tabular-nums shrink-0">
                {item.distanceKm} km
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
