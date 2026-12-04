'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Layers,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  Ruler,
  Satellite,
  X,
} from 'lucide-react';
import {
  formatArea,
  formatInrPrice,
  formatPinPrice,
} from '@/lib/plots-data';
import { resolvePlotImage } from '@/lib/plot-images';
import type { PlotListing } from '@/lib/types';

interface OpenPlotMapProps {
  plots: PlotListing[];
  selectedPlotId: string | null;
  hoveredPlotId: string | null;
  shortlistIds: string[];
  cityFilter: string;
  onSelectPlot: (plotId: string | null) => void;
  onHoverPlot: (plotId: string | null) => void;
  onOpenSiteMap: (plotId: string) => void;
  onOpenSatelliteCompare: (plotId: string) => void;
  onInspectPlot: (plot: PlotListing) => void;
  onToggleShortlist: (plotId: string) => void;
}

const STREET_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const STREET_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SATELLITE_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics';

function buildPinHtml(
  plot: PlotListing,
  isSelected: boolean,
  isHovered: boolean
): string {
  const isSoldOut = plot.availabilityStatus === 'Sold Out';
  const isLimited = plot.availabilityStatus === 'Limited';

  let bg = '#ffffff';
  let border = '#cbd5e1';
  let priceColor = '#0f172a';
  let approvalColor = '#15803d';
  let shadow = '0 4px 12px rgba(15, 23, 42, 0.14)';
  let transform = 'scale(1)';

  if (isSelected) {
    bg = '#065f46';
    border = '#022c22';
    priceColor = '#ffffff';
    approvalColor = '#a7f3d0';
    shadow = '0 10px 24px rgba(6, 95, 70, 0.35)';
    transform = 'scale(1.1)';
  } else if (isHovered) {
    bg = '#0f172a';
    border = '#020617';
    priceColor = '#ffffff';
    approvalColor = '#a7f3d0';
    shadow = '0 8px 18px rgba(15, 23, 42, 0.25)';
    transform = 'scale(1.05)';
  } else if (isSoldOut) {
    bg = '#f1f5f9';
    border = '#cbd5e1';
    priceColor = '#64748b';
    approvalColor = '#94a3b8';
    shadow = '0 2px 6px rgba(15, 23, 42, 0.08)';
  } else if (isLimited) {
    bg = '#ffffff';
    border = '#f59e0b';
    priceColor = '#0f172a';
    approvalColor = '#b45309';
  }

  return `
    <div style="
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      border-radius: 8px;
      background: ${bg};
      border: 1.5px solid ${border};
      box-shadow: ${shadow};
      transform: translate(-50%, -50%) ${transform};
      transition: transform 140ms ease, background-color 140ms ease;
      white-space: nowrap;
      font-family: var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
    ">
      <span style="font-size: 12px; font-weight: 700; color: ${priceColor}; letter-spacing: -0.01em;">
        ${formatPinPrice(plot.priceLakhs)}
      </span>
      <span style="font-size: 10px; font-weight: 600; color: ${approvalColor};">
        ${plot.primaryApproval}
      </span>
    </div>
  `;
}

export default function OpenPlotMap({
  plots,
  selectedPlotId,
  hoveredPlotId,
  shortlistIds,
  cityFilter,
  onSelectPlot,
  onHoverPlot,
  onOpenSiteMap,
  onOpenSatelliteCompare,
  onInspectPlot,
  onToggleShortlist,
}: OpenPlotMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const overlayRef = useRef<L.LayerGroup | null>(null);

  const [mapStyle, setMapStyle] = useState<'roadmap' | 'satellite'>('roadmap');
  const [fitTrigger, setFitTrigger] = useState(0);

  const selectedPlot = useMemo(
    () => plots.find((p) => p.id === selectedPlotId) ?? null,
    [plots, selectedPlotId]
  );

  const coordsKey = plots
    .map((p) => `${p.id}:${p.coordinates.lat},${p.coordinates.lng}`)
    .join('|');

  const onSelectRef = useRef(onSelectPlot);
  const onHoverRef = useRef(onHoverPlot);
  useEffect(() => {
    onSelectRef.current = onSelectPlot;
    onHoverRef.current = onHoverPlot;
  }, [onSelectPlot, onHoverPlot]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.08, 77.6],
      zoom: 6,
      zoomControl: false,
      attributionControl: true,
    });

    const layer = L.tileLayer(STREET_TILE_URL, {
      attribution: STREET_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    map.on('click', () => {
      onSelectRef.current(null);
    });

    mapRef.current = map;
    tileLayerRef.current = layer;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersRef.current = {};
      overlayRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const nextLayer = L.tileLayer(
      mapStyle === 'satellite' ? SATELLITE_TILE_URL : STREET_TILE_URL,
      {
        attribution:
          mapStyle === 'satellite' ? SATELLITE_ATTRIBUTION : STREET_ATTRIBUTION,
        maxZoom: 19,
      }
    ).addTo(map);

    tileLayerRef.current = nextLayer;
  }, [mapStyle]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    const ordered = [...plots].sort((a, b) => b.coordinates.lat - a.coordinates.lat);

    ordered.forEach((plot, idx) => {
      const isSelected = plot.id === selectedPlotId;
      const isHovered = plot.id === hoveredPlotId;

      const icon = L.divIcon({
        html: buildPinHtml(plot, isSelected, isHovered),
        className: 'plotscope-map-pin',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([plot.coordinates.lat, plot.coordinates.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : isHovered ? 999 : idx + 1,
        title: `${plot.name} — ${formatInrPrice(plot.priceLakhs)} (${plot.primaryApproval})`,
      });

      marker.on('click', (evt) => {
        L.DomEvent.stopPropagation(evt);
        onSelectRef.current(plot.id);
      });
      marker.on('mouseover', () => onHoverRef.current(plot.id));
      marker.on('mouseout', () => onHoverRef.current(null));

      marker.addTo(map);
      markersRef.current[plot.id] = marker;
    });
  }, [plots, selectedPlotId, hoveredPlotId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !coordsKey) return;

    const points = coordsKey.split('|').map((entry) => {
      const [, coords] = entry.split(':');
      const [latStr, lngStr] = coords.split(',');
      return [Number(latStr), Number(lngStr)] as [number, number];
    });

    if (points.length === 1) {
      map.flyTo(points[0], 13, { duration: 0.65 });
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, {
      paddingTopLeft: [48, 72],
      paddingBottomRight: [48, 190],
      maxZoom: 13,
      animate: true,
    });
  }, [cityFilter, fitTrigger, coordsKey]);

  // Project layout boundary overlay on geographic map for selected plot (REQ-046)
  const selectedLat = selectedPlot?.coordinates.lat ?? null;
  const selectedLng = selectedPlot?.coordinates.lng ?? null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (overlayRef.current) {
      overlayRef.current.remove();
      overlayRef.current = null;
    }

    if (!selectedPlotId || selectedLat === null || selectedLng === null) return;

    const targetZoom = Math.max(map.getZoom(), 13);
    map.flyTo([selectedLat, selectedLng], targetZoom, { duration: 0.55 });

    const group = L.layerGroup();
    const dLat = 0.0014;
    const dLng = 0.0018;
    L.rectangle(
      [
        [selectedLat - dLat, selectedLng - dLng],
        [selectedLat + dLat, selectedLng + dLng],
      ],
      {
        color: '#065f46',
        weight: 2,
        fillColor: '#10b981',
        fillOpacity: 0.18,
        dashArray: '5 3',
      }
    ).addTo(group);
    group.addTo(map);
    overlayRef.current = group;
  }, [selectedPlotId, selectedLat, selectedLng]);

  const handleFitAll = useCallback(() => {
    onSelectPlot(null);
    setFitTrigger((n) => n + 1);
  }, [onSelectPlot]);

  const fallbackTargetId = selectedPlot?.id ?? plots[0]?.id ?? null;

  return (
    <div className="relative w-full h-full min-h-[460px] bg-slate-100">
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        aria-label="Interactive real estate plot map"
      />

      {/* Top-Left Map Mode Controls: Street, Satellite, Before/After, Plot Selector */}
      <div className="absolute top-4 left-4 z-[400] flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setMapStyle('roadmap')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mapStyle === 'roadmap'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('satellite')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              mapStyle === 'satellite'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            Satellite
          </button>
          {fallbackTargetId && (
            <button
              type="button"
              onClick={() => onOpenSatelliteCompare(fallbackTargetId)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Satellite className="w-3.5 h-3.5" aria-hidden="true" />
              Before / After
            </button>
          )}
          {fallbackTargetId && (
            <button
              type="button"
              onClick={() => onOpenSiteMap(fallbackTargetId)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md text-emerald-800 hover:bg-emerald-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
              Plot Selector
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleFitAll}
          className="h-9 px-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-sm text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          Fit {plots.length} pins
        </button>
      </div>

      {/* Top-Right Zoom Controls */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col items-end gap-2">
        <div className="flex flex-col bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in"
            className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 border-b border-slate-200 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out"
            className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Floating Selected Plot Preview Card */}
      <AnimatePresence>
        {selectedPlot && (
          <motion.div
            key={selectedPlot.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-6 left-4 right-4 sm:left-6 sm:right-6 lg:max-w-xl lg:mx-auto z-[450] bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row">
              <div className="relative w-full sm:w-40 h-32 sm:h-auto shrink-0 bg-slate-100">
                <Image
                  src={resolvePlotImage(selectedPlot.imageKey)}
                  alt={selectedPlot.imageAlt}
                  fill
                  sizes="160px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>

              <div className="flex-1 p-4 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-950 truncate">
                      {selectedPlot.name}
                    </h3>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {selectedPlot.locality}, {selectedPlot.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPlot(null)}
                    aria-label="Close map preview"
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-slate-100">
                  <div>
                    <p className="text-[11px] text-slate-500">Size</p>
                    <p className="text-xs font-bold text-slate-900 tabular-nums">
                      {formatArea(selectedPlot.areaSqFt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Price</p>
                    <p className="text-xs font-bold text-slate-900 tabular-nums">
                      {formatInrPrice(selectedPlot.priceLakhs)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Approval</p>
                    <p className="text-xs font-bold text-slate-900">
                      {selectedPlot.primaryApproval}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      selectedPlot.verificationStatus === 'Verified'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {selectedPlot.verificationStatus === 'Verified' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {selectedPlot.availableUnits > 0
                      ? `${selectedPlot.availableUnits} plots left`
                      : 'Sold Out'}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleShortlist(selectedPlot.id)}
                      aria-label="Save project"
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                        shortlistIds.includes(selectedPlot.id)
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={shortlistIds.includes(selectedPlot.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPlot.coordinates.lat},${selectedPlot.coordinates.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Get directions"
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onOpenSatelliteCompare(selectedPlot.id)}
                      className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Satellite className="w-3.5 h-3.5" aria-hidden="true" />
                      Before/After
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSiteMap(selectedPlot.id)}
                      className="px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                      Select Plot
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectPlot(selectedPlot)}
                      aria-label="Legal dossier"
                      className="p-2 rounded-lg text-emerald-800 bg-emerald-50 hover:bg-emerald-100 cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
