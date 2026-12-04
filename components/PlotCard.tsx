'use client';

import Image from 'next/image';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  FileCheck2,
  Share2,
  Sparkles,
  Grid2x2,
} from 'lucide-react';
import { formatArea, formatInrPrice, formatPerSqFt } from '@/lib/plots-data';
import { resolvePlotImage } from '@/lib/plot-images';
import { formatCampaignCountdown } from '@/lib/site-layout';
import type { LaunchCampaign, PlotListing } from '@/lib/types';

interface PlotCardProps {
  plot: PlotListing;
  activeCampaign?: LaunchCampaign | null;
  nowMs: number;
  isSelected: boolean;
  isShortlisted: boolean;
  onOpenSiteMap: () => void;
  onLocate: () => void;
  onInspect: () => void;
  onToggleShortlist: () => void;
  onShare: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export function PlotCard({
  plot,
  activeCampaign,
  nowMs,
  isSelected,
  isShortlisted,
  onOpenSiteMap,
  onLocate,
  onInspect,
  onToggleShortlist,
  onShare,
  onMouseEnter,
  onMouseLeave,
}: PlotCardProps) {
  const verifiedDocsCount = plot.legalDocuments.filter(
    (d) => d.status === 'Verified'
  ).length;

  const availabilityColor =
    plot.availabilityStatus === 'Available'
      ? 'text-emerald-700'
      : plot.availabilityStatus === 'Limited'
      ? 'text-amber-700'
      : 'text-red-700';

  const countdown = activeCampaign
    ? formatCampaignCountdown(activeCampaign.endAt, nowMs)
    : null;
  const showCampaign = Boolean(activeCampaign && countdown && !countdown.expired);
  const quotaLeft = activeCampaign
    ? Math.max(0, activeCampaign.eligiblePlotQuota - activeCampaign.claimedCount)
    : 0;

  return (
    <article
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onOpenSiteMap}
      className={`group bg-white rounded-2xl border transition-all duration-200 overflow-hidden cursor-pointer ${
        isSelected
          ? 'border-emerald-700 ring-2 ring-emerald-700/15 shadow-sm'
          : 'border-slate-200 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-sm'
      }`}
    >
      {/* Aerial Layout Photograph */}
      <div className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden">
        <Image
          src={resolvePlotImage(plot.imageKey)}
          alt={plot.imageAlt}
          fill
          sizes="(max-width: 1024px) 100vw, 45vw"
          referrerPolicy="no-referrer"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent pointer-events-none" />

        <span className="absolute bottom-3 left-3.5 text-xs font-medium text-white/95 tracking-tight">
          {plot.slug}
        </span>

        {/* Top-Right Share & Shortlist Actions */}
        <div className="absolute top-3 right-3 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }}
            aria-label={`Copy shareable link for ${plot.name}`}
            className="w-10 h-10 rounded-xl bg-white/90 text-slate-700 hover:bg-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleShortlist();
            }}
            aria-label={
              isShortlisted
                ? `Remove ${plot.name} from shortlist`
                : `Save ${plot.name} to shortlist`
            }
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isShortlisted
                ? 'bg-emerald-700 text-white'
                : 'bg-white/90 text-slate-700 hover:bg-white'
            }`}
          >
            <Bookmark
              className="w-4 h-4"
              fill={isShortlisted ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>

      {/* Tasteful Launch Offer Strip when Admin-Approved Campaign is Active */}
      {showCampaign && activeCampaign && countdown && (
        <div className="bg-emerald-950 text-white px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold truncate">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
            <span className="truncate">
              Launch Offer · Save {formatInrPrice(Number((activeCampaign.originalPriceLakhs - activeCampaign.launchPriceLakhs).toFixed(1)))}
            </span>
          </span>
          <span className="font-mono text-[11px] text-emerald-200 tabular-nums whitespace-nowrap shrink-0">
            {quotaLeft} left · {countdown.label}
          </span>
        </div>
      )}

      {/* Card Body */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-950 tracking-tight leading-snug">
              {plot.name}
            </h2>
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 pt-1 ${
                plot.verificationStatus === 'Verified'
                  ? 'text-emerald-700'
                  : 'text-amber-700'
              }`}
            >
              {plot.verificationStatus === 'Verified' ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {plot.verificationStatus}
            </span>
          </div>

          <p className="text-sm text-slate-600">
            {plot.locality}, {plot.city}, {plot.state}
          </p>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 pt-0.5">
            <span>{plot.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{plot.dimensionsFt}</span>
            <span aria-hidden="true">·</span>
            <span>{plot.facing} Facing</span>
          </div>
        </div>

        {/* 3-Column Spec Grid */}
        <div className="grid grid-cols-3 gap-3 pt-1">
          <div>
            <p className="text-xs text-slate-500">Plot size</p>
            <p className="text-sm sm:text-base font-bold text-slate-950 tabular-nums mt-0.5">
              {formatArea(plot.areaSqFt)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              {showCampaign ? 'Launch price' : 'Price'}
            </p>
            {showCampaign && activeCampaign ? (
              <div>
                <p className="text-sm sm:text-base font-bold text-emerald-800 tabular-nums mt-0.5">
                  {formatInrPrice(activeCampaign.launchPriceLakhs)}
                </p>
                <p className="text-[11px] text-slate-400 line-through tabular-nums">
                  {formatInrPrice(activeCampaign.originalPriceLakhs)}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm sm:text-base font-bold text-slate-950 tabular-nums mt-0.5">
                  {formatInrPrice(plot.priceLakhs)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {formatPerSqFt(plot.pricePerSqFt)}
                </p>
              </div>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-500">Approval</p>
            <p className="text-sm sm:text-base font-bold text-slate-950 mt-0.5">
              {plot.primaryApproval}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {verifiedDocsCount}/{plot.legalDocuments.length} docs clear
            </p>
          </div>
        </div>

        {/* Availability & Direct Actions */}
        <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className={`text-xs font-semibold tabular-nums ${availabilityColor}`}>
              {plot.availabilityStatus === 'Sold Out'
                ? 'Sold Out · Waitlist Open'
                : `${plot.availableUnits} of ${plot.totalUnits} plots available`}
            </p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              Live plot locking & scaled layout
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLocate();
              }}
              className="px-2.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              Map
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInspect();
              }}
              className="px-2.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
              Legal
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSiteMap();
              }}
              className="px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
              Select Plot
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
