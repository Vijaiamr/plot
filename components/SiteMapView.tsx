'use client';

import { useMemo, useState, useRef } from 'react';
import {
  Bookmark,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  Lock,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Satellite,
  Share2,
  ShieldAlert,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { formatInrPrice, formatPerSqFt } from '@/lib/plots-data';
import {
  formatAreaWithUnits,
  formatCountdownMmSs,
  formatLength,
  sqFtToCents,
  sqFtToSqYards,
} from '@/lib/site-layout';
import type {
  LaunchCampaign,
  PlotListing,
  PlotUnit,
  UserAccount,
} from '@/lib/types';

interface SiteMapViewProps {
  plot: PlotListing;
  units: PlotUnit[];
  activeCampaign?: LaunchCampaign | null;
  currentUser: UserAccount | null;
  nowMs: number;
  busyAction: string | null;
  initialUnitId?: string | null;
  shortlistedUnitIds: Set<string>;
  onSwitchToLocationMap: () => void;
  onSwitchToSatelliteCompare: () => void;
  onInspectLegal: (plot: PlotListing) => void;
  onToggleUnitShortlist: (projectId: string, plotUnitId: string) => void;
  onShareUnit: (projectId: string, plotUnitId: string, plotNumber: string) => void;
  onBookVisit: (plot: PlotListing, parcelNote?: string, plotUnitId?: string) => void;
  onHoldPlot: (plotUnitId: string) => Promise<void>;
  onReleaseHold: (plotUnitId: string) => Promise<void>;
  onConfirmBooking: (params: {
    plotUnitId: string;
    loanAssistance: boolean;
    notes: string;
    buyerPhone: string;
    buyerEmail: string;
  }) => Promise<boolean>;
}

export function SiteMapView({
  plot,
  units,
  activeCampaign,
  currentUser,
  nowMs,
  busyAction,
  initialUnitId,
  shortlistedUnitIds,
  onSwitchToLocationMap,
  onSwitchToSatelliteCompare,
  onInspectLegal,
  onToggleUnitShortlist,
  onShareUnit,
  onBookVisit,
  onHoldPlot,
  onReleaseHold,
  onConfirmBooking,
}: SiteMapViewProps) {
  const [unit, setUnit] = useState<'ft' | 'm'>('ft');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Pan & Zoom state (REQ-017)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Booking confirmation sub-panel
  const [showConfirmPanel, setShowConfirmPanel] = useState(false);
  const [loanAssistance, setLoanAssistance] = useState(true);
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingPhone, setBookingPhone] = useState(currentUser?.phone ?? '');
  const [bookingEmail, setBookingEmail] = useState(currentUser?.email ?? '');
  const [blockedNotice, setBlockedNotice] = useState<string | null>(null);

  const defaultParcel = useMemo(() => {
    if (initialUnitId) {
      const match = units.find((u) => u.id === initialUnitId);
      if (match) return match;
    }
    const myHold = units.find(
      (u) => u.status === 'held' && u.heldByUserId === currentUser?.id
    );
    if (myHold) return myHold;
    return units.find((u) => u.status === 'available') ?? units[0] ?? null;
  }, [units, initialUnitId, currentUser?.id]);

  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(
    defaultParcel?.id ?? null
  );

  const activeParcel: PlotUnit | null = useMemo(() => {
    if (!units.length) return null;
    return units.find((u) => u.id === selectedParcelId) ?? defaultParcel ?? units[0];
  }, [units, selectedParcelId, defaultParcel]);

  const northParcels = useMemo(
    () => units.filter((u) => u.row === 'north').sort((a, b) => a.colIndex - b.colIndex),
    [units]
  );
  const southParcels = useMemo(
    () => units.filter((u) => u.row === 'south').sort((a, b) => a.colIndex - b.colIndex),
    [units]
  );

  const geometry = useMemo(() => {
    const safeNorth = northParcels.length ? northParcels : units.slice(0, Math.ceil(units.length / 2));
    const safeSouth = southParcels.length ? southParcels : units.slice(Math.ceil(units.length / 2));

    const northRowWidthFt = safeNorth.reduce((s, p) => s + p.widthFt, 0) || 120;
    const southParcelsWidthFt = safeSouth.reduce((s, p) => s + p.widthFt, 0) || 90;
    const baseWidthFt = safeNorth[0]?.widthFt ?? 30;
    const osrWidthFt = Math.max(baseWidthFt * 1.1, northRowWidthFt - southParcelsWidthFt);
    const totalContentWidthFt = Math.max(northRowWidthFt, southParcelsWidthFt + osrWidthFt);

    const maxNorthDepthFt = Math.max(...safeNorth.map((p) => p.depthFt), 40);
    const maxSouthDepthFt = Math.max(...safeSouth.map((p) => p.depthFt), 40);
    const visualRoadFt = Math.min(46, Math.max(28, plot.roadWidthFt * 0.72));
    const crossRoadFt = Math.min(28, Math.max(18, plot.roadWidthFt * 0.55));

    const totalFeetW = totalContentWidthFt + crossRoadFt + 28;
    const totalFeetH = maxNorthDepthFt + visualRoadFt + maxSouthDepthFt + 36;

    const scale = Math.min(720 / totalFeetW, 410 / totalFeetH);
    const padX = 52;
    const padY = 48;

    const svgWidth = Math.round(totalFeetW * scale + padX * 2);
    const svgHeight = Math.round(totalFeetH * scale + padY * 2);

    const startX = padX + crossRoadFt * scale;
    const northY = padY + 14;
    const roadY = northY + maxNorthDepthFt * scale;
    const roadH = visualRoadFt * scale;
    const southY = roadY + roadH;

    const northRects: { parcel: PlotUnit; x: number; y: number; w: number; h: number }[] = [];
    let northCursorX = startX;
    for (const parcel of safeNorth) {
      const w = parcel.widthFt * scale;
      const h = parcel.depthFt * scale;
      northRects.push({ parcel, x: northCursorX, y: roadY - h, w, h });
      northCursorX += w;
    }

    const southRects: { parcel: PlotUnit; x: number; y: number; w: number; h: number }[] = [];
    let southCursorX = startX;
    for (const parcel of safeSouth) {
      const w = parcel.widthFt * scale;
      const h = parcel.depthFt * scale;
      southRects.push({ parcel, x: southCursorX, y: southY, w, h });
      southCursorX += w;
    }

    const osrRect = {
      x: southCursorX + 4,
      y: southY,
      w: Math.max(osrWidthFt * scale - 4, 62),
      h: maxSouthDepthFt * scale,
    };

    const compoundRect = {
      x: padX - 8,
      y: padY - 2,
      w: totalContentWidthFt * scale + crossRoadFt * scale + 20,
      h: maxNorthDepthFt * scale + roadH + maxSouthDepthFt * scale + 28,
    };

    const totalPlottedSqFt = units.reduce((acc, u) => acc + u.areaSqFt, 0);
    const osrAreaSqFt = Math.round(totalPlottedSqFt * 0.12);

    return {
      scale,
      svgWidth,
      svgHeight,
      padX,
      padY,
      startX,
      roadY,
      roadH,
      southY,
      crossRoadW: crossRoadFt * scale,
      crossRoadWidthFt: Math.max(24, Math.round(plot.roadWidthFt * 0.75)),
      northRects,
      southRects,
      allRects: [...northRects, ...southRects],
      osrRect,
      osrAreaSqFt,
      compoundRect,
      totalRowWidthPx: totalContentWidthFt * scale,
    };
  }, [northParcels, southParcels, units, plot.roadWidthFt]);

  const activeRect = useMemo(
    () =>
      activeParcel
        ? geometry.allRects.find((r) => r.parcel.id === activeParcel.id) ?? geometry.allRects[0]
        : null,
    [geometry, activeParcel]
  );

  const counts = useMemo(() => {
    let available = 0;
    let held = 0;
    let sold = 0;
    let blocked = 0;
    for (const u of units) {
      if (u.status === 'available') available++;
      else if (u.status === 'held') held++;
      else if (u.status === 'sold') sold++;
      else blocked++;
    }
    return { available, held, sold, blocked };
  }, [units]);

  const myActiveHoldInProject = useMemo(
    () =>
      units.find(
        (u) =>
          u.status === 'held' &&
          u.heldByUserId === currentUser?.id &&
          u.holdExpiresAt !== null &&
          u.holdExpiresAt > nowMs
      ) ?? null,
    [units, currentUser?.id, nowMs]
  );

  // Campaign pricing calculation for selected parcel
  const effectiveLaunchPrice = useMemo(() => {
    if (!activeParcel || !activeCampaign) return null;
    const ratio =
      activeCampaign.originalPriceLakhs > 0
        ? activeCampaign.launchPriceLakhs / activeCampaign.originalPriceLakhs
        : 1;
    return Number((activeParcel.priceLakhs * ratio).toFixed(1));
  }, [activeParcel, activeCampaign]);

  const handleSelectParcelClick = (parcel: PlotUnit) => {
    setSelectedParcelId(parcel.id);
    setShowConfirmPanel(false);
    // REQ-019 / REQ-020: Prevent selecting Sold/Blocked/Other-Held plots for booking
    if (parcel.status === 'sold') {
      setBlockedNotice(`Plot #${parcel.plotNumber} is Sold / Closed and cannot be selected for booking.`);
    } else if (parcel.status === 'blocked') {
      setBlockedNotice(`Plot #${parcel.plotNumber} is Blocked by the developer and unavailable for booking.`);
    } else if (parcel.status === 'held' && parcel.heldByUserId !== currentUser?.id) {
      const rem = parcel.holdExpiresAt ? formatCountdownMmSs(parcel.holdExpiresAt - nowMs) : '00:00';
      setBlockedNotice(
        `Plot #${parcel.plotNumber} is temporarily held by another buyer (${rem} left). It will auto-release if unconfirmed.`
      );
    } else {
      setBlockedNotice(null);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-parcel="true"]')) return;
    setIsDragging(true);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const isHeldByMe = Boolean(
    activeParcel &&
      activeParcel.status === 'held' &&
      activeParcel.heldByUserId === currentUser?.id &&
      activeParcel.holdExpiresAt &&
      activeParcel.holdExpiresAt > nowMs
  );

  const isUnitShortlisted = activeParcel ? shortlistedUnitIds.has(activeParcel.id) : false;

  const verifiedDocsCount = plot.legalDocuments.filter((d) => d.status === 'Verified').length;

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeParcel) return;
    const ok = await onConfirmBooking({
      plotUnitId: activeParcel.id,
      loanAssistance,
      notes: bookingNotes,
      buyerPhone: bookingPhone || currentUser?.phone || '',
      buyerEmail: bookingEmail || currentUser?.email || '',
    });
    if (ok) {
      setShowConfirmPanel(false);
      setBookingNotes('');
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#f8fafc] overflow-hidden">
      {/* Top Toolbar: Map Mode Switcher + Zoom/Unit Controls */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={onSwitchToLocationMap}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Map
          </button>
          <button
            type="button"
            onClick={onSwitchToSatelliteCompare}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Satellite className="w-3.5 h-3.5" aria-hidden="true" />
            Before / After
          </button>
          <button
            type="button"
            className="px-2.5 py-1.5 text-xs font-semibold bg-white text-emerald-800 rounded-md shadow-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
            Plot Selector
          </button>
        </div>

        {/* Zoom, Available Filter & Unit Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out layout"
              className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-white rounded-md cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono font-semibold text-slate-700 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in layout"
              className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-white rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset pan and zoom"
                className="w-7 h-7 flex items-center justify-center text-emerald-700 hover:bg-white rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              onlyAvailable
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Available ({counts.available})
          </button>

          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setUnit('ft')}
              className={`px-2 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                unit === 'ft' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
              }`}
            >
              ft
            </button>
            <button
              type="button"
              onClick={() => setUnit('m')}
              className={`px-2 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                unit === 'm' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
              }`}
            >
              m
            </button>
          </div>
        </div>
      </div>

      {/* Active Hold Banner (Live 10:00 Min Countdown) */}
      {myActiveHoldInProject && myActiveHoldInProject.holdExpiresAt && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-amber-950">
            <Lock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span className="font-semibold">
              Plot #{myActiveHoldInProject.plotNumber} locked for you
            </span>
            <span className="font-mono font-bold text-amber-800 tabular-nums">
              {formatCountdownMmSs(myActiveHoldInProject.holdExpiresAt - nowMs)} left
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedParcelId(myActiveHoldInProject.id);
                setBlockedNotice(null);
                setShowConfirmPanel(true);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
            >
              Confirm Booking
            </button>
            <button
              type="button"
              disabled={busyAction === 'RELEASE_HOLD'}
              onClick={() => void onReleaseHold(myActiveHoldInProject.id)}
              className="px-2.5 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 rounded-lg cursor-pointer"
            >
              Release
            </button>
          </div>
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          {/* Header & Strict 4-State BookMyShow Legend (REQ-015, REQ-016) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                {plot.name} — Live Interactive Plot Layout
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Drag to pan · Zoom to inspect exact parcel dimensions · Click an available green plot to lock for 10 min.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-emerald-100 border border-emerald-600 inline-block" />
                Available ({counts.available})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-amber-100 border border-amber-500 inline-block" />
                Held ({counts.held})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-red-100 border border-red-500 inline-block" />
                Sold ({counts.sold})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-slate-200 border border-slate-500 inline-block" />
                Blocked ({counts.blocked})
              </span>
            </div>
          </div>

          {/* Interactive Pan & Zoom SVG Canvas */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full overflow-hidden bg-[#fafcf9] border border-slate-200/80 rounded-xl p-2 cursor-grab active:cursor-grabbing touch-pan-x touch-pan-y"
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: isDragging ? 'none' : 'transform 140ms ease',
              }}
            >
              <svg
                viewBox={`0 0 ${geometry.svgWidth} ${geometry.svgHeight}`}
                className="w-full h-auto min-w-[520px] max-h-[370px] select-none"
                role="img"
                aria-label={`Interactive BookMyShow-style plot layout for ${plot.name}`}
              >
                <defs>
                  <pattern id="drafting-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
                  </pattern>
                  <pattern id="sold-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="8" stroke="#fca5a5" strokeWidth="1.2" />
                  </pattern>
                  <pattern id="blocked-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                    <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" strokeWidth="1.2" />
                  </pattern>
                  <pattern id="park-dots" width="12" height="12" patternUnits="userSpaceOnUse">
                    <circle cx="3" cy="3" r="1" fill="#86efac" opacity="0.65" />
                    <circle cx="9" cy="9" r="1" fill="#86efac" opacity="0.65" />
                  </pattern>
                </defs>

                <rect x={0} y={0} width={geometry.svgWidth} height={geometry.svgHeight} fill="url(#drafting-grid)" />

                <rect
                  x={geometry.compoundRect.x}
                  y={geometry.compoundRect.y}
                  width={geometry.compoundRect.w}
                  height={geometry.compoundRect.h}
                  rx={6}
                  fill="#ffffff"
                  fillOpacity={0.8}
                  stroke="#64748b"
                  strokeWidth={2}
                  strokeDasharray="6 3"
                />

                {/* North Compass */}
                <g transform={`translate(${geometry.svgWidth - 36}, 28)`}>
                  <circle cx={0} cy={0} r={16} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1.2} />
                  <polygon points="0,-11 4,-1 0,-3 -4,-1" fill="#0f172a" />
                  <polygon points="0,11 4,1 0,3 -4,1" fill="#cbd5e1" />
                  <text x={0} y={-18} textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
                    N
                  </text>
                </g>

                {/* Cross Road */}
                <rect
                  x={geometry.padX}
                  y={geometry.padY + 6}
                  width={geometry.crossRoadW}
                  height={geometry.compoundRect.h - 14}
                  fill="#334155"
                  rx={2}
                />
                <text
                  x={geometry.padX + geometry.crossRoadW / 2}
                  y={geometry.roadY - 22}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#f8fafc"
                  transform={`rotate(-90, ${geometry.padX + geometry.crossRoadW / 2}, ${geometry.roadY - 22})`}
                >
                  {formatLength(geometry.crossRoadWidthFt, unit)} Road
                </text>

                {/* Main Avenue Road */}
                <rect
                  x={geometry.padX}
                  y={geometry.roadY}
                  width={geometry.crossRoadW + geometry.totalRowWidthPx + 4}
                  height={geometry.roadH}
                  fill="#334155"
                />
                <line
                  x1={geometry.startX + 8}
                  y1={geometry.roadY + geometry.roadH / 2}
                  x2={geometry.startX + geometry.totalRowWidthPx - 8}
                  y2={geometry.roadY + geometry.roadH / 2}
                  stroke="#e2e8f0"
                  strokeWidth={1.2}
                  strokeDasharray="8 6"
                />
                <rect
                  x={geometry.padX - 18}
                  y={geometry.roadY + 4}
                  width={18}
                  height={geometry.roadH - 8}
                  rx={3}
                  fill="#15803d"
                />
                <text
                  x={geometry.padX - 9}
                  y={geometry.roadY + geometry.roadH / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#ffffff"
                  transform={`rotate(-90, ${geometry.padX - 9}, ${geometry.roadY + geometry.roadH / 2})`}
                >
                  GATE
                </text>
                <rect
                  x={geometry.startX + geometry.totalRowWidthPx / 2 - 92}
                  y={geometry.roadY + geometry.roadH / 2 - 9}
                  width={184}
                  height={18}
                  rx={4}
                  fill="#1e293b"
                />
                <text
                  x={geometry.startX + geometry.totalRowWidthPx / 2}
                  y={geometry.roadY + geometry.roadH / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="#f8fafc"
                >
                  {plot.roadWidthFt} ft Wide Internal Avenue Road
                </text>

                {/* OSR Park Reserve */}
                <g>
                  <rect
                    x={geometry.osrRect.x}
                    y={geometry.osrRect.y}
                    width={geometry.osrRect.w}
                    height={geometry.osrRect.h}
                    rx={4}
                    fill="#ecfdf5"
                    stroke="#16a34a"
                    strokeWidth={1.2}
                    strokeDasharray="4 2"
                  />
                  <rect
                    x={geometry.osrRect.x}
                    y={geometry.osrRect.y}
                    width={geometry.osrRect.w}
                    height={geometry.osrRect.h}
                    rx={4}
                    fill="url(#park-dots)"
                  />
                  <text
                    x={geometry.osrRect.x + geometry.osrRect.w / 2}
                    y={geometry.osrRect.y + geometry.osrRect.h / 2 - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#166534"
                  >
                    OSR Park
                  </text>
                  <text
                    x={geometry.osrRect.x + geometry.osrRect.w / 2}
                    y={geometry.osrRect.y + geometry.osrRect.h / 2 + 8}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="500"
                    fill="#15803d"
                  >
                    {formatAreaWithUnits(geometry.osrAreaSqFt, unit)}
                  </text>
                </g>

                {/* Individual Clickable Parcels with Strict 4-State BookMyShow Color Coding */}
                {geometry.allRects.map(({ parcel, x, y, w, h }) => {
                  const isSelected = parcel.id === activeParcel?.id;
                  const dimmed = onlyAvailable && parcel.status !== 'available';
                  const heldMine =
                    parcel.status === 'held' && parcel.heldByUserId === currentUser?.id;

                  // Green = Available, Amber = Held/Reserved, Red = Sold, Grey = Blocked
                  let fill = '#dcfce7';
                  let stroke = '#16a34a';
                  let textFill = '#064e3b';
                  let subFill = '#15803d';

                  if (parcel.status === 'held') {
                    fill = '#fef3c7';
                    stroke = '#d97706';
                    textFill = '#78350f';
                    subFill = '#b45309';
                  } else if (parcel.status === 'sold') {
                    fill = '#fee2e2';
                    stroke = '#dc2626';
                    textFill = '#7f1d1d';
                    subFill = '#b91c1c';
                  } else if (parcel.status === 'blocked') {
                    fill = '#e2e8f0';
                    stroke = '#64748b';
                    textFill = '#334155';
                    subFill = '#475569';
                  }

                  if (isSelected && (parcel.status === 'available' || heldMine)) {
                    fill = '#065f46';
                    stroke = '#022c22';
                    textFill = '#ffffff';
                    subFill = '#a7f3d0';
                  }

                  const holdLabel =
                    parcel.status === 'held' && parcel.holdExpiresAt
                      ? formatCountdownMmSs(parcel.holdExpiresAt - nowMs)
                      : null;

                  return (
                    <g
                      key={parcel.id}
                      data-parcel="true"
                      onClick={() => handleSelectParcelClick(parcel)}
                      className={
                        parcel.status === 'available' || heldMine
                          ? 'cursor-pointer transition-opacity duration-150'
                          : 'cursor-not-allowed transition-opacity duration-150'
                      }
                      opacity={dimmed && !isSelected ? 0.25 : 1}
                      role="button"
                      tabIndex={0}
                      aria-label={`Plot ${parcel.plotNumber}, ${parcel.widthFt} by ${parcel.depthFt} ft, ${parcel.status}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectParcelClick(parcel);
                        }
                      }}
                    >
                      <rect
                        x={x + 1}
                        y={y + 1}
                        width={w - 2}
                        height={h - 2}
                        rx={3}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSelected ? 2.6 : 1.3}
                      />
                      {parcel.status === 'sold' && (
                        <rect
                          x={x + 1}
                          y={y + 1}
                          width={w - 2}
                          height={h - 2}
                          rx={3}
                          fill="url(#sold-hatch)"
                        />
                      )}
                      {parcel.status === 'blocked' && (
                        <rect
                          x={x + 1}
                          y={y + 1}
                          width={w - 2}
                          height={h - 2}
                          rx={3}
                          fill="url(#blocked-hatch)"
                        />
                      )}

                      <text
                        x={x + w / 2}
                        y={y + h / 2 - 12}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={textFill}
                      >
                        #{parcel.plotNumber}
                      </text>
                      <text
                        x={x + w / 2}
                        y={y + h / 2 + 2}
                        textAnchor="middle"
                        fontSize="8.6"
                        fontWeight="600"
                        fill={subFill}
                      >
                        {unit === 'ft'
                          ? `${parcel.widthFt}×${parcel.depthFt} ft`
                          : `${(parcel.widthFt * 0.3048).toFixed(1)}×${(parcel.depthFt * 0.3048).toFixed(1)}m`}
                      </text>
                      <text
                        x={x + w / 2}
                        y={y + h / 2 + 15}
                        textAnchor="middle"
                        fontSize="7.8"
                        fontWeight="600"
                        fill={subFill}
                      >
                        {holdLabel
                          ? `HELD ${holdLabel}`
                          : parcel.status === 'sold'
                          ? 'SOLD'
                          : parcel.status === 'blocked'
                          ? 'BLOCKED'
                          : `${parcel.areaSqFt} sf`}
                      </text>
                    </g>
                  );
                })}

                {/* Outer Architectural Dimension Callouts for Selected Parcel */}
                {activeRect && (
                  <g pointerEvents="none">
                    {(() => {
                      const dimY =
                        activeRect.parcel.row === 'north'
                          ? activeRect.y - 14
                          : activeRect.y + activeRect.h + 15;
                      const x1 = activeRect.x + 1;
                      const x2 = activeRect.x + activeRect.w - 1;
                      const midX = (x1 + x2) / 2;
                      return (
                        <g>
                          <line x1={x1} y1={dimY} x2={x2} y2={dimY} stroke="#065f46" strokeWidth={1.6} />
                          <line x1={x1} y1={dimY - 4} x2={x1} y2={dimY + 4} stroke="#065f46" strokeWidth={1.6} />
                          <line x1={x2} y1={dimY - 4} x2={x2} y2={dimY + 4} stroke="#065f46" strokeWidth={1.6} />
                          <rect x={midX - 24} y={dimY - 8} width={48} height={15} rx={3} fill="#065f46" />
                          <text
                            x={midX}
                            y={dimY}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="8.5"
                            fontWeight="700"
                            fill="#ffffff"
                          >
                            {formatLength(activeRect.parcel.widthFt, unit)}
                          </text>
                        </g>
                      );
                    })()}
                    {(() => {
                      const placeOnLeft = activeRect.parcel.colIndex === 0;
                      const dimX = placeOnLeft
                        ? activeRect.x - 14
                        : activeRect.x + activeRect.w + 14;
                      const y1 = activeRect.y + 1;
                      const y2 = activeRect.y + activeRect.h - 1;
                      const midY = (y1 + y2) / 2;
                      return (
                        <g>
                          <line x1={dimX} y1={y1} x2={dimX} y2={y2} stroke="#065f46" strokeWidth={1.6} />
                          <line x1={dimX - 4} y1={y1} x2={dimX + 4} y2={y1} stroke="#065f46" strokeWidth={1.6} />
                          <line x1={dimX - 4} y1={y2} x2={dimX + 4} y2={y2} stroke="#065f46" strokeWidth={1.6} />
                          <rect x={dimX - 22} y={midY - 8} width={44} height={16} rx={3} fill="#065f46" />
                          <text
                            x={dimX}
                            y={midY}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="8.5"
                            fontWeight="700"
                            fill="#ffffff"
                          >
                            {formatLength(activeRect.parcel.depthFt, unit)}
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* Scale Bar */}
                <g transform={`translate(${geometry.padX}, ${geometry.svgHeight - 16})`}>
                  <line x1={0} y1={0} x2={20 * geometry.scale} y2={0} stroke="#475569" strokeWidth={2} />
                  <line x1={0} y1={-4} x2={0} y2={4} stroke="#475569" strokeWidth={1.5} />
                  <line x1={20 * geometry.scale} y1={-4} x2={20 * geometry.scale} y2={4} stroke="#475569" strokeWidth={1.5} />
                  <text x={20 * geometry.scale + 8} y={3} fontSize="9" fontWeight="600" fill="#475569">
                    Scale: {formatLength(20, unit)} · Live Real-Time Inventory
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {blockedNotice && (
            <div className="flex items-center gap-2 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{blockedNotice}</span>
            </div>
          )}
        </div>

        {/* Selected Parcel Inspector & Atomic 10-Min Lock / Booking Confirmation */}
        {activeParcel && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base sm:text-lg font-bold text-slate-950">
                    Plot #{activeParcel.plotNumber}
                    {activeParcel.isCorner ? ' (Corner Parcel)' : ''}
                  </h3>
                  <span
                    className={`text-xs font-semibold uppercase tracking-wide ${
                      activeParcel.status === 'available'
                        ? 'text-emerald-700'
                        : activeParcel.status === 'held'
                        ? 'text-amber-700'
                        : activeParcel.status === 'sold'
                        ? 'text-red-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {activeParcel.status === 'held'
                      ? isHeldByMe
                        ? 'Held by You'
                        : 'Temporarily Held'
                      : activeParcel.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {activeParcel.subdivisionCode} · {plot.primaryApproval} {plot.approvalNumber}
                </p>
              </div>

              <div className="text-right tabular-nums">
                {effectiveLaunchPrice !== null && activeCampaign ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      Launch Offer Applied
                    </div>
                    <p className="text-lg font-bold text-emerald-800">
                      {formatInrPrice(effectiveLaunchPrice)}{' '}
                      <span className="text-xs font-normal text-slate-400 line-through">
                        {formatInrPrice(activeParcel.priceLakhs)}
                      </span>
                    </p>
                  </>
                ) : (
                  <p className="text-lg font-bold text-slate-950">
                    {formatInrPrice(activeParcel.priceLakhs)}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  {formatPerSqFt(activeParcel.pricePerSqFt)}
                </p>
              </div>
            </div>

            {/* Exact Dimension Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 border-y border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Frontage × Depth</p>
                <p className="text-sm font-bold text-slate-950 tabular-nums mt-0.5">
                  {formatLength(activeParcel.widthFt, unit)} ×{' '}
                  {formatLength(activeParcel.depthFt, unit)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Exact Plot Area</p>
                <p className="text-sm font-bold text-slate-950 tabular-nums mt-0.5">
                  {formatAreaWithUnits(activeParcel.areaSqFt, unit)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {sqFtToCents(activeParcel.areaSqFt)} · {sqFtToSqYards(activeParcel.areaSqFt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Facing & Road</p>
                <p className="text-sm font-bold text-slate-950 mt-0.5 inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  {activeParcel.facing}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {activeParcel.roadWidthFt} ft avenue access
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">4-Side Boundaries</p>
                <p className="text-xs font-mono font-semibold text-slate-900 tabular-nums mt-1">
                  N: {formatLength(activeParcel.boundariesFt.north, unit)} · S:{' '}
                  {formatLength(activeParcel.boundariesFt.south, unit)}
                </p>
                <p className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                  E: {formatLength(activeParcel.boundariesFt.east, unit)} · W:{' '}
                  {formatLength(activeParcel.boundariesFt.west, unit)}
                </p>
              </div>
            </div>

            {/* Inline Simulated Booking Confirmation Form (when user holds this plot) */}
            {isHeldByMe && showConfirmPanel && (
              <form
                onSubmit={handleSubmitBooking}
                className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-emerald-950">
                    Confirm Plot #{activeParcel.plotNumber} Booking (Simulated)
                  </p>
                  <span className="text-xs font-mono font-bold text-amber-800 tabular-nums">
                    Lock expires in{' '}
                    {activeParcel.holdExpiresAt
                      ? formatCountdownMmSs(activeParcel.holdExpiresAt - nowMs)
                      : '00:00'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Buyer Mobile
                    </label>
                    <input
                      type="tel"
                      required
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      placeholder="+91 98401 22190"
                      className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Buyer Email
                    </label>
                    <input
                      type="email"
                      required
                      value={bookingEmail}
                      onChange={(e) => setBookingEmail(e.target.value)}
                      placeholder="buyer@example.in"
                      className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loanAssistance}
                    onChange={(e) => setLoanAssistance(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700 rounded-sm"
                  />
                  Include pre-approved bank plot loan pack ({plot.approvedBanks.join(', ')})
                </label>

                <input
                  type="text"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Optional registration or sale-agreement note for developer"
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowConfirmPanel(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction === 'CONFIRM_BOOKING'}
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    {busyAction === 'CONFIRM_BOOKING'
                      ? 'Confirming...'
                      : `Confirm Booking · ${formatInrPrice(
                          effectiveLaunchPrice ?? activeParcel.priceLakhs
                        )}`}
                  </button>
                </div>
              </form>
            )}

            {/* Legal Strip + Primary Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    plot.verificationStatus === 'Verified' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {plot.verificationStatus === 'Verified' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {plot.verificationStatus}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {verifiedDocsCount}/{plot.legalDocuments.length} docs verified
                </span>
                <span aria-hidden="true">·</span>
                <span>{plot.pattaStatus}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleUnitShortlist(plot.id, activeParcel.id)}
                  className={`px-2.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    isUnitShortlisted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark
                    className="w-3.5 h-3.5"
                    fill={isUnitShortlisted ? 'currentColor' : 'none'}
                  />
                  {isUnitShortlisted ? 'Plot Saved' : 'Save Plot'}
                </button>

                <button
                  type="button"
                  onClick={() => onShareUnit(plot.id, activeParcel.id, activeParcel.plotNumber)}
                  aria-label="Share plot link"
                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onInspectLegal(plot)}
                  className="px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Legal
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onBookVisit(
                      plot,
                      `Site visit request for Plot #${activeParcel.plotNumber} (${activeParcel.widthFt}×${activeParcel.depthFt} ft, ${activeParcel.facing})`,
                      activeParcel.id
                    )
                  }
                  className="px-2.5 py-2 rounded-lg text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Visit
                </button>

                {activeParcel.status === 'available' && (
                  <button
                    type="button"
                    disabled={busyAction === 'HOLD_PLOT'}
                    onClick={() => void onHoldPlot(activeParcel.id)}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    {busyAction === 'HOLD_PLOT' ? 'Locking...' : 'Hold Plot (10:00)'}
                  </button>
                )}

                {isHeldByMe && !showConfirmPanel && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingPhone(currentUser?.phone ?? '');
                        setBookingEmail(currentUser?.email ?? '');
                        setShowConfirmPanel(true);
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Confirm Booking
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === 'RELEASE_HOLD'}
                      onClick={() => void onReleaseHold(activeParcel.id)}
                      className="px-2.5 py-2 rounded-lg text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      Release
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
