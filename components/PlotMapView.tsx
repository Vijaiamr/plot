'use client';

import dynamic from 'next/dynamic';
import type { PlotListing } from '@/lib/types';

const OpenPlotMap = dynamic(() => import('./OpenPlotMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[460px] bg-slate-100 flex items-center justify-center">
      <p className="text-sm font-medium text-slate-500">Loading interactive map…</p>
    </div>
  ),
});

interface PlotMapViewProps {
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

export function PlotMapView(props: PlotMapViewProps) {
  return <OpenPlotMap {...props} />;
}
