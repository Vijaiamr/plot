'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { formatArea, formatInrPrice } from '@/lib/plots-data';
import { formatCountdownMmSs } from '@/lib/site-layout';
import type {
  BookingRecord,
  InquiryRecord,
  PlotListing,
  PlotUnit,
} from '@/lib/types';

interface BuyerActivityViewProps {
  bookings: BookingRecord[];
  enquiries: InquiryRecord[];
  activeHolds: PlotUnit[];
  projects: PlotListing[];
  nowMs: number;
  onOpenPlotSelector: (projectId: string, plotUnitId?: string) => void;
  onOpenNewInquiry: () => void;
  onBackToExplore: () => void;
}

export function BuyerActivityView({
  bookings,
  enquiries,
  activeHolds,
  projects,
  nowMs,
  onOpenPlotSelector,
  onOpenNewInquiry,
  onBackToExplore,
}: BuyerActivityViewProps) {
  const [tab, setTab] = useState<'bookings' | 'enquiries'>('bookings');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToExplore}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Explore
          </button>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">
            My Bookings, Holds & Enquiries
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track your active 10-minute plot locks, confirmed plot bookings, site visits, and developer responses.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewInquiry}
          className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <CalendarCheck2 className="w-4 h-4" />
          Schedule Site Visit
        </button>
      </div>

      {/* Live Active 10-Minute Holds */}
      {activeHolds.length > 0 && (
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-amber-950 inline-flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-700" />
            Active Temporary Plot Holds ({activeHolds.length})
          </h2>
          <div className="space-y-2.5">
            {activeHolds.map((unit) => {
              const project = projects.find((p) => p.id === unit.projectId);
              const rem = unit.holdExpiresAt
                ? formatCountdownMmSs(unit.holdExpiresAt - nowMs)
                : '00:00';
              return (
                <div
                  key={unit.id}
                  className="bg-white border border-amber-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-950">
                      {project?.name ?? unit.projectId} — Plot #{unit.plotNumber}
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {unit.widthFt} × {unit.depthFt} ft ({formatArea(unit.areaSqFt)}) ·{' '}
                      {formatInrPrice(unit.priceLakhs)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-amber-800 tabular-nums">
                      {rem} remaining
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenPlotSelector(unit.projectId, unit.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                    >
                      Complete Booking
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Segmented Tabs */}
      <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('bookings')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'bookings' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
          }`}
        >
          Confirmed Bookings ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('enquiries')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'enquiries' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
          }`}
        >
          Site Visits & Enquiries ({enquiries.length})
        </button>
      </div>

      {/* Bookings History Tab */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-slate-950">No Bookings Yet</h2>
              <p className="text-sm text-slate-600">
                Select any available green plot on a project layout to hold it for 10 minutes and confirm your booking.
              </p>
            </div>
          ) : (
            bookings.map((bk) => (
              <article
                key={bk.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-emerald-800">
                        {bk.confirmationCode}
                      </span>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          bk.status === 'confirmed'
                            ? 'text-emerald-700'
                            : bk.status === 'cancelled'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {bk.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-950 mt-0.5">
                      {bk.projectName} — Plot #{bk.plotNumber}
                    </h3>
                    <p className="text-xs text-slate-600">{bk.projectLocation}</p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-lg font-bold text-slate-950">
                      {formatInrPrice(bk.bookedPriceLakhs)}
                    </p>
                    {bk.campaignTitle && (
                      <p className="text-xs text-emerald-700 inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {bk.campaignTitle} (saved{' '}
                        {formatInrPrice(
                          Number((bk.originalPriceLakhs - bk.bookedPriceLakhs).toFixed(1))
                        )}
                        )
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">Dimensions</p>
                    <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {bk.dimensionsFt} ({formatArea(bk.areaSqFt)})
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Facing</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{bk.facing}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Loan Assistance</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {bk.loanAssistance ? 'Included' : 'Self-Funded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Booked On</p>
                    <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {new Date(bk.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                {bk.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
                    Notes: {bk.notes}
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* Enquiries & Site Visits Tab */}
      {tab === 'enquiries' && (
        <div className="space-y-4">
          {enquiries.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-slate-950">No Site Visits Scheduled</h2>
              <p className="text-sm text-slate-600">
                Book a site visit or request a verified legal dossier directly from any plot listing.
              </p>
            </div>
          ) : (
            enquiries.map((enq) => (
              <article
                key={enq.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-700">
                        {enq.referenceCode}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-emerald-700 capitalize">
                        {enq.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-950 mt-0.5">
                      {enq.plotName}
                      {enq.plotUnitNumber ? ` · Plot #${enq.plotUnitNumber}` : ''}
                    </h3>
                    <p className="text-xs text-slate-500">{enq.plotLocation}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-600 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    Visit Date: {enq.preferredDate || 'Flexible'}
                  </span>
                </div>

                {enq.notes && <p className="text-sm text-slate-700">{enq.notes}</p>}

                {enq.developerReply && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs text-emerald-950 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Developer Response</p>
                      <p className="mt-0.5">{enq.developerReply}</p>
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
