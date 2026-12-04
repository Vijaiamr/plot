'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Bookmark,
  CheckCircle2,
  Clock,
  AlertCircle,
  CalendarCheck2,
  Landmark,
  ShieldCheck,
  Navigation,
} from 'lucide-react';
import { formatArea, formatInrPrice, formatPerSqFt } from '@/lib/plots-data';
import { resolvePlotImage } from '@/lib/plot-images';
import type { LegalDocStatus, PlotListing } from '@/lib/types';

interface PlotDetailDrawerProps {
  plot: PlotListing | null;
  isShortlisted: boolean;
  onClose: () => void;
  onToggleShortlist: (plotId: string) => void;
  onBookVisit: (plot: PlotListing) => void;
}

function DocStatusLabel({ status }: { status: LegalDocStatus }) {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Verified
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        In Progress
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
      Pending
    </span>
  );
}

export function PlotDetailDrawer({
  plot,
  isShortlisted,
  onClose,
  onToggleShortlist,
  onBookVisit,
}: PlotDetailDrawerProps) {
  useEffect(() => {
    if (!plot) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [plot, onClose]);

  const verifiedCount = plot
    ? plot.legalDocuments.filter((d) => d.status === 'Verified').length
    : 0;

  return (
    <AnimatePresence>
      {plot && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-plot-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl bg-white h-full flex flex-col shadow-2xl border-l border-slate-200"
          >
            {/* Top Drawer Header */}
            <div className="flex items-center justify-between gap-4 px-5 sm:px-6 h-16 border-b border-slate-200 shrink-0">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 truncate">
                  {plot.developer} · {plot.category}
                </p>
                <h2
                  id="drawer-plot-title"
                  className="text-base sm:text-lg font-bold text-slate-950 truncate"
                >
                  {plot.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close plot details"
                className="w-10 h-10 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-7">
              {/* Hero Photo */}
              <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-slate-100">
                <Image
                  src={resolvePlotImage(plot.imageKey)}
                  alt={plot.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 640px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-sm font-semibold">
                      {plot.locality}, {plot.city}, {plot.state}
                    </p>
                    <p className="text-xs text-white/80 font-mono tabular-nums mt-0.5">
                      {plot.surveyNumber}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-white/90 whitespace-nowrap shrink-0">
                    {plot.possessionTimeline}
                  </span>
                </div>
              </div>

              {/* Section 1: Pricing, Dimensions & Availability */}
              <section aria-labelledby="specs-heading" className="space-y-3">
                <div className="flex items-baseline justify-between gap-4">
                  <h3
                    id="specs-heading"
                    className="text-base font-bold text-slate-950"
                  >
                    Pricing, Dimensions & Availability
                  </h3>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      plot.availabilityStatus === 'Available'
                        ? 'text-emerald-700'
                        : plot.availabilityStatus === 'Limited'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {plot.availabilityStatus === 'Sold Out'
                      ? 'Sold Out (Waitlist)'
                      : `${plot.availableUnits} of ${plot.totalUnits} plots available`}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">Total Price</p>
                    <p className="text-base font-bold text-slate-950 tabular-nums mt-0.5">
                      {formatInrPrice(plot.priceLakhs)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Rate per sq.ft.</p>
                    <p className="text-base font-bold text-slate-950 tabular-nums mt-0.5">
                      {formatPerSqFt(plot.pricePerSqFt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Plot Area</p>
                    <p className="text-base font-bold text-slate-950 tabular-nums mt-0.5">
                      {formatArea(plot.areaSqFt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Dimensions</p>
                    <p className="text-base font-bold text-slate-950 tabular-nums mt-0.5">
                      {plot.dimensionsFt}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pt-1">
                  <div>
                    <p className="text-xs text-slate-500">Plot Facing</p>
                    <p className="font-medium text-slate-900 mt-0.5">
                      {plot.facing}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Approach Road</p>
                    <p className="font-medium text-slate-900 tabular-nums mt-0.5">
                      {plot.roadWidthFt} ft wide road
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Revenue Record</p>
                    <p className="font-medium text-slate-900 mt-0.5">
                      {plot.pattaStatus}
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 2: Approvals & Legal Documentation Ledger */}
              <section aria-labelledby="legal-heading" className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="w-4 h-4 text-emerald-700"
                      aria-hidden="true"
                    />
                    <h3
                      id="legal-heading"
                      className="text-base font-bold text-slate-950"
                    >
                      Approvals & Legal Documentation Status
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    {verifiedCount} of {plot.legalDocuments.length} documents
                    verified
                  </span>
                </div>

                {/* Primary Approval Metadata Strip */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Primary Authority</p>
                    <p className="text-sm font-bold text-slate-950 mt-0.5">
                      {plot.primaryApproval} Approved
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Sanction Number</p>
                    <p className="text-xs font-mono font-semibold text-slate-900 mt-1 break-all">
                      {plot.approvalNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">RERA Registration</p>
                    <p className="text-xs font-mono font-semibold text-slate-900 mt-1 break-all">
                      {plot.reraId}
                    </p>
                  </div>
                </div>

                {/* Document-by-Document Verification Table */}
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                  {plot.legalDocuments.map((doc) => (
                    <div key={doc.id} className="p-4 bg-white space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-950">
                          {doc.title}
                        </p>
                        <DocStatusLabel status={doc.status} />
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {doc.summary}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                        <span className="font-mono text-slate-700">
                          Ref: {doc.referenceCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{doc.verifiedDate}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bank Loan Approvals */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-1">
                  <Landmark
                    className="w-4 h-4 text-slate-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-800">
                    Pre-approved plot loans:
                  </span>
                  <span>{plot.approvedBanks.join(' · ')}</span>
                </div>
              </section>

              {/* Section 3: Connectivity & Layout Infrastructure */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-slate-950 inline-flex items-center gap-1.5">
                    <Navigation
                      className="w-3.5 h-3.5 text-slate-500"
                      aria-hidden="true"
                    />
                    Key Landmarks
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {plot.landmarks.map((landmark) => (
                      <li key={landmark} className="tabular-nums">
                        {landmark}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-slate-950">
                    Layout Infrastructure
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {plot.amenities.map((amenity) => (
                      <li key={amenity}>{amenity}</li>
                    ))}
                  </ul>
                </div>
              </section>

              {plot.isIllustrative && (
                <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">
                  Illustrative listing – sample pricing, sanction references,
                  and availability are for demonstration purposes and do not
                  represent an active property offer.
                </p>
              )}
            </div>

            {/* Sticky Bottom Action Bar */}
            <div className="p-4 sm:px-6 border-t border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onToggleShortlist(plot.id)}
                className={`px-4 py-2.5 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isShortlisted
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={isShortlisted ? 'currentColor' : 'none'}
                />
                {isShortlisted ? 'Shortlisted' : 'Save Plot'}
              </button>

              <button
                type="button"
                onClick={() => onBookVisit(plot)}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" aria-hidden="true" />
                {plot.availabilityStatus === 'Sold Out'
                  ? 'Join Resale Waitlist'
                  : 'Book Site Visit & Legal Pack'}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
