'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Grid2x2,
  Scale,
  Share2,
  Trash2,
} from 'lucide-react';
import { formatArea, formatInrPrice, formatPerSqFt } from '@/lib/plots-data';
import { resolvePlotImage } from '@/lib/plot-images';
import type { PlotListing, PlotUnit, ShortlistEntry } from '@/lib/types';

interface ShortlistViewProps {
  shortlistEntries: ShortlistEntry[];
  projects: PlotListing[];
  plotUnits: PlotUnit[];
  onRemoveShortlist: (projectId: string, plotUnitId: string | null) => void;
  onOpenPlotSelector: (projectId: string, plotUnitId?: string) => void;
  onInspectProject: (project: PlotListing) => void;
  onShareItem: (projectId: string, plotUnitId?: string | null, label?: string) => void;
  onBackToExplore: () => void;
}

export function ShortlistView({
  shortlistEntries,
  projects,
  plotUnits,
  onRemoveShortlist,
  onOpenPlotSelector,
  onInspectProject,
  onShareItem,
  onBackToExplore,
}: ShortlistViewProps) {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const resolvedItems = shortlistEntries
    .map((entry) => {
      const project = projects.find((p) => p.id === entry.projectId);
      if (!project) return null;
      const unit = entry.plotUnitId
        ? plotUnits.find((u) => u.id === entry.plotUnitId) ?? null
        : null;
      return { entry, project, unit };
    })
    .filter((item): item is { entry: ShortlistEntry; project: PlotListing; unit: PlotUnit | null } => Boolean(item));

  const toggleCompare = (entryId: string) => {
    setCompareIds((prev) =>
      prev.includes(entryId)
        ? prev.filter((id) => id !== entryId)
        : prev.length < 4
        ? [...prev, entryId]
        : prev
    );
  };

  const comparedItems = resolvedItems.filter((item) =>
    compareIds.includes(item.entry.id)
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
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
            Saved Shortlist & Plot Comparison
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Compare shortlisted projects and individual numbered plots side by side across pricing, exact dimensions, facing, and approvals.
          </p>
        </div>

        {resolvedItems.length >= 2 && compareIds.length === 0 && (
          <button
            type="button"
            onClick={() =>
              setCompareIds(resolvedItems.slice(0, Math.min(3, resolvedItems.length)).map((i) => i.entry.id))
            }
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            Compare Top {Math.min(3, resolvedItems.length)} Saved
          </button>
        )}
      </div>

      {/* Side-by-Side Comparison Matrix (REQ-013) */}
      {comparedItems.length >= 2 && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <h2 className="text-sm font-bold text-slate-950">
                Side-by-Side Comparison ({comparedItems.length} plots)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
            >
              Clear Comparison
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-white">
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 w-40">
                    Attribute
                  </th>
                  {comparedItems.map(({ entry, project, unit }) => (
                    <th key={entry.id} className="py-3 px-4 min-w-[200px]">
                      <p className="text-sm font-bold text-slate-950">
                        {project.name}
                        {unit ? ` · Plot #${unit.plotNumber}` : ''}
                      </p>
                      <p className="text-xs font-normal text-slate-500">
                        {project.locality}, {project.city}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                <tr>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Total Price</td>
                  {comparedItems.map(({ entry, project, unit }) => (
                    <td key={entry.id} className="py-2.5 px-4 font-bold text-slate-950">
                      {formatInrPrice(unit ? unit.priceLakhs : project.priceLakhs)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Price / sq.ft.</td>
                  {comparedItems.map(({ entry, project, unit }) => (
                    <td key={entry.id} className="py-2.5 px-4 text-slate-700">
                      {formatPerSqFt(unit ? unit.pricePerSqFt : project.pricePerSqFt)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Dimensions & Area</td>
                  {comparedItems.map(({ entry, project, unit }) => (
                    <td key={entry.id} className="py-2.5 px-4 text-slate-800">
                      {unit ? `${unit.widthFt} × ${unit.depthFt} ft` : project.dimensionsFt} ·{' '}
                      {formatArea(unit ? unit.areaSqFt : project.areaSqFt)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Facing & Road</td>
                  {comparedItems.map(({ entry, project, unit }) => (
                    <td key={entry.id} className="py-2.5 px-4 text-slate-700">
                      {unit ? unit.facing : project.facing} · {unit ? unit.roadWidthFt : project.roadWidthFt} ft Road
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Primary Approval</td>
                  {comparedItems.map(({ entry, project }) => (
                    <td key={entry.id} className="py-2.5 px-4 font-semibold text-emerald-800">
                      {project.primaryApproval} ({project.verificationStatus})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Live Status</td>
                  {comparedItems.map(({ entry, project, unit }) => (
                    <td key={entry.id} className="py-2.5 px-4 capitalize font-medium text-slate-800">
                      {unit ? unit.status : `${project.availableUnits} plots available`}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Shortlisted Projects & Individual Plots */}
      {resolvedItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-950">Your Shortlist is Empty</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Save projects from Explore or bookmark individual numbered plots inside the interactive Plot Selector to compare them side by side.
          </p>
          <button
            type="button"
            onClick={onBackToExplore}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
          >
            Explore Verified Plots
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resolvedItems.map(({ entry, project, unit }) => {
            const isComparing = compareIds.includes(entry.id);
            const price = unit ? unit.priceLakhs : project.priceLakhs;
            const rate = unit ? unit.pricePerSqFt : project.pricePerSqFt;
            const area = unit ? unit.areaSqFt : project.areaSqFt;
            const dims = unit ? `${unit.widthFt} × ${unit.depthFt} ft` : project.dimensionsFt;

            return (
              <article
                key={entry.id}
                className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                  isComparing ? 'border-emerald-700 ring-2 ring-emerald-700/15' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="relative aspect-[16/9] bg-slate-100">
                    <Image
                      src={resolvePlotImage(project.imageKey)}
                      alt={project.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 text-white text-xs font-semibold">
                      {unit ? `Individual Plot #${unit.plotNumber}` : 'Project Shortlist'}
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-950">
                          {project.name}
                          {unit ? ` — #${unit.plotNumber}` : ''}
                        </h3>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {project.locality}, {project.city}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 tabular-nums">
                      <div>
                        <p className="text-[11px] text-slate-500">Price</p>
                        <p className="text-sm font-bold text-slate-950">
                          {formatInrPrice(price)}
                        </p>
                        <p className="text-[11px] text-slate-500">{formatPerSqFt(rate)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Dimensions</p>
                        <p className="text-sm font-bold text-slate-950">{dims}</p>
                        <p className="text-[11px] text-slate-500">{formatArea(area)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isComparing}
                      onChange={() => toggleCompare(entry.id)}
                      className="w-4 h-4 accent-emerald-700 rounded-sm"
                    />
                    Compare
                  </label>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onShareItem(
                          project.id,
                          unit?.id ?? null,
                          unit ? `${project.name} Plot #${unit.plotNumber}` : project.name
                        )
                      }
                      aria-label="Share shortlisted item"
                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectProject(project)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white rounded-md cursor-pointer"
                    >
                      Legal
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPlotSelector(project.id, unit?.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Grid2x2 className="w-3.5 h-3.5" />
                      Layout
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveShortlist(project.id, unit?.id ?? null)}
                      aria-label="Remove from shortlist"
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
