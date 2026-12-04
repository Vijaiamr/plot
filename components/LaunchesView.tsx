'use client';

import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Grid2x2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { formatArea, formatInrPrice } from '@/lib/plots-data';
import { resolvePlotImage } from '@/lib/plot-images';
import { formatCampaignCountdown } from '@/lib/site-layout';
import type { LaunchCampaign, PlotListing } from '@/lib/types';

interface LaunchesViewProps {
  campaigns: LaunchCampaign[];
  projects: PlotListing[];
  nowMs: number;
  onExploreProjectPlots: (projectId: string) => void;
  onInspectProjectLegal: (project: PlotListing) => void;
}

export function LaunchesView({
  campaigns,
  projects,
  nowMs,
  onExploreProjectPlots,
  onInspectProjectLegal,
}: LaunchesViewProps) {
  const approvedCampaigns = campaigns.filter((c) => c.approvalStatus === 'approved');

  const liveCampaigns = approvedCampaigns.filter((c) => {
    const endMs = new Date(c.endAt).getTime();
    return c.isActive && endMs > nowMs && c.claimedCount < c.eligiblePlotQuota;
  });

  const endedCampaigns = approvedCampaigns.filter((c) => !liveCampaigns.includes(c));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Tasteful Architectural Launch Header */}
      <section className="bg-slate-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Admin-Verified New Project Launches
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Launch-Price Plotted Developments
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Time-bound introductory pricing on newly sanctioned DTCP, RERA, CMDA, and BIAAPA layouts. Every launch offer is vetted by PlotScope Administrators and automatically expires once the eligible plot quota is claimed.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 shrink-0 bg-white/5 border border-white/10 rounded-xl p-4">
          <div>
            <p className="text-xs text-slate-400">Active Offers</p>
            <p className="text-2xl font-bold text-emerald-300 tabular-nums mt-0.5">
              {liveCampaigns.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Quota Open</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
              {liveCampaigns.reduce(
                (acc, c) => acc + Math.max(0, c.eligiblePlotQuota - c.claimedCount),
                0
              )}{' '}
              plots
            </p>
          </div>
        </div>
      </section>

      {/* Active Launch Campaigns Grid */}
      {liveCampaigns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <h2 className="text-base font-bold text-slate-950">No Active Launch Campaigns</h2>
          <p className="text-sm text-slate-600">
            Developers can submit new launch campaigns from the Developer Portal for Administrator approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {liveCampaigns.map((camp) => {
            const project = projects.find((p) => p.id === camp.projectId);
            if (!project) return null;
            const countdown = formatCampaignCountdown(camp.endAt, nowMs);
            const savings = Number((camp.originalPriceLakhs - camp.launchPriceLakhs).toFixed(1));
            const remainingQuota = Math.max(0, camp.eligiblePlotQuota - camp.claimedCount);
            const quotaPct = Math.min(
              100,
              Math.round((camp.claimedCount / Math.max(1, camp.eligiblePlotQuota)) * 100)
            );

            return (
              <article
                key={camp.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-sm transition-shadow"
              >
                <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                  <Image
                    src={resolvePlotImage(project.imageKey)}
                    alt={project.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-emerald-700 text-white text-xs font-semibold">
                      {camp.bannerHighlight}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-slate-950/80 text-emerald-200 text-xs font-mono font-semibold tabular-nums inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      Ends in {countdown.label}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-xs text-emerald-200 font-medium">
                      {project.developer} · {project.primaryApproval} Approved
                    </p>
                    <h2 className="text-xl font-bold tracking-tight mt-0.5">
                      {project.name}
                    </h2>
                    <p className="text-xs text-white/85 inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {project.locality}, {project.city}, {project.state}
                    </p>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-950">{camp.title}</h3>
                      <p className="text-sm text-slate-600 mt-1">{camp.tagline}</p>
                    </div>

                    {/* Launch Price Comparison Strip (REQ-031) */}
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-emerald-900 font-medium">Launch Offer Price</p>
                        <div className="flex items-baseline gap-2.5 mt-0.5 tabular-nums">
                          <span className="text-2xl font-bold text-emerald-900">
                            {formatInrPrice(camp.launchPriceLakhs)}
                          </span>
                          <span className="text-sm text-slate-400 line-through">
                            {formatInrPrice(camp.originalPriceLakhs)}
                          </span>
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                          <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                          Save {formatInrPrice(savings)} ({camp.discountPercent}% off)
                        </span>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Standard plot: {formatArea(project.areaSqFt)} ({project.dimensionsFt})
                        </p>
                      </div>
                    </div>

                    {/* Quota Bar (REQ-033) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          Launch Quota Claimed ({camp.claimedCount} of {camp.eligiblePlotQuota} plots)
                        </span>
                        <span className="font-semibold text-emerald-800 tabular-nums">
                          {remainingQuota} eligible plots remaining
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-700 rounded-full transition-all"
                          style={{ width: `${quotaPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Direct Navigation to Plot Layout & Legal Verification (REQ-039) */}
                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      {project.verificationStatus} · {project.availableUnits} plots live
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectProjectLegal(project)}
                        className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        Legal Dossier
                      </button>
                      <button
                        type="button"
                        onClick={() => onExploreProjectPlots(project.id)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Select Launch Plot
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Closed / Quota-Completed Campaigns */}
      {endedCampaigns.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-slate-200">
          <h2 className="text-sm font-bold text-slate-700">
            Completed & Expired Launch Offers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {endedCampaigns.map((camp) => {
              const project = projects.find((p) => p.id === camp.projectId);
              return (
                <div
                  key={camp.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4 opacity-80"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{camp.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {project?.name ?? camp.projectId} · {camp.claimedCount}/{camp.eligiblePlotQuota} claimed
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Closed
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
