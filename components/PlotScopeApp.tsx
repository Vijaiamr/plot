'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { List, Map as MapIcon, RotateCcw } from 'lucide-react';
import { usePlatform } from '@/hooks/use-platform';
import { OfflineBanner, usePWAInstall } from './PWAHelper';
import { TopBar } from './TopBar';
import { FilterToolbar } from './FilterToolbar';
import { PlotCard } from './PlotCard';
import { PlotMapView } from './PlotMapView';
import { SiteMapView } from './SiteMapView';
import { PlotDetailDrawer } from './PlotDetailDrawer';
import { LaunchesView } from './LaunchesView';
import { ShortlistView } from './ShortlistView';
import { BuyerActivityView } from './BuyerActivityView';
import { ApprovalsGuideView } from './ApprovalsGuideView';
import { DeveloperPortalView } from './DeveloperPortalView';
import { AdminConsoleView } from './AdminConsoleView';
import { AccountDrawer } from './AccountDrawer';
import { NotificationsDrawer } from './NotificationsDrawer';
import { InquiryModal } from './InquiryModal';
import type {
  ActiveView,
  FilterState,
  InquiryRecord,
  PlotListing,
} from '@/lib/types';

const SatelliteCompareView = dynamic(() => import('./SatelliteCompareView'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[460px] bg-slate-100 flex items-center justify-center">
      <p className="text-sm font-medium text-slate-500">
        Loading historical & current satellite comparison…
      </p>
    </div>
  ),
});

const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  city: 'All Cities',
  category: 'All',
  minPriceLakhs: 0,
  maxPriceLakhs: 250,
  minAreaSqFt: 0,
  maxAreaSqFt: 5000,
  dimensionPreset: 'All Sizes',
  facing: 'All',
  approval: 'All',
  availability: 'All',
  sortBy: 'featured',
};

export function PlotScopeApp() {
  const {
    snapshot,
    loading,
    busyAction,
    nowMs,
    currentUser,
    activeUserHolds,
    activeCampaignsByProject,
    userNotifications,
    unreadNotificationsCount,
    switchUser,
    dispatchAction,
  } = usePlatform();

  const { canInstall, installed, isOffline, promptInstall } = usePWAInstall();

  const [activeView, setActiveView] = useState<ActiveView>('explore');
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');
  const [rightPaneMode, setRightPaneMode] = useState<'location' | 'sitemap' | 'satellite'>(
    'location'
  );
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [hoveredPlotId, setHoveredPlotId] = useState<string | null>(null);
  const [inspectedPlot, setInspectedPlot] = useState<PlotListing | null>(null);

  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [inquiryTargetPlot, setInquiryTargetPlot] = useState<PlotListing | null>(null);
  const [inquiryTargetUnitId, setInquiryTargetUnitId] = useState<string | null>(null);
  const [inquiryNotes, setInquiryNotes] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const deepLinkAppliedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Support shareable plot/project URL deep links (?project=...&plot=...) (REQ-058)
  useEffect(() => {
    if (!snapshot || deepLinkAppliedRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const projId = params.get('project');
    const unitId = params.get('plot');
    if (projId && snapshot.projects.some((p) => p.id === projId)) {
      deepLinkAppliedRef.current = true;
      const timer = window.setTimeout(() => {
        setSelectedPlotId(projId);
        setSelectedUnitId(unitId);
        setRightPaneMode('sitemap');
        setActiveView('explore');
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [snapshot]);

  // Only show Admin-approved projects in public buyer marketplace
  const marketplaceProjects = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.projects.filter((p) => p.moderationStatus === 'approved');
  }, [snapshot]);

  const cities = useMemo(
    () => ['All Cities', ...Array.from(new Set(marketplaceProjects.map((p) => p.city)))],
    [marketplaceProjects]
  );

  const filteredPlots = useMemo(() => {
    const query = filters.searchQuery.trim().toLowerCase();
    const matching = marketplaceProjects.filter((plot) => {
      if (filters.city !== 'All Cities' && plot.city !== filters.city) return false;
      if (filters.category !== 'All' && plot.category !== filters.category) return false;

      const camp = activeCampaignsByProject.get(plot.id);
      const effectivePrice = camp ? camp.launchPriceLakhs : plot.priceLakhs;
      if (
        effectivePrice < filters.minPriceLakhs ||
        (filters.maxPriceLakhs < 250 && effectivePrice > filters.maxPriceLakhs)
      ) {
        return false;
      }

      if (
        plot.areaSqFt < filters.minAreaSqFt ||
        (filters.maxAreaSqFt < 5000 && plot.areaSqFt > filters.maxAreaSqFt)
      ) {
        return false;
      }

      if (
        filters.dimensionPreset !== 'All Sizes' &&
        plot.dimensionsFt !== filters.dimensionPreset
      ) {
        return false;
      }

      if (filters.facing !== 'All') {
        const unitsForProject =
          snapshot?.plotUnits.filter((u) => u.projectId === plot.id) ?? [];
        const hasFacing =
          plot.facing === filters.facing ||
          unitsForProject.some((u) => u.facing === filters.facing);
        if (!hasFacing) return false;
      }

      if (filters.approval !== 'All' && plot.primaryApproval !== filters.approval) {
        return false;
      }
      if (
        filters.availability !== 'All' &&
        plot.availabilityStatus !== filters.availability
      ) {
        return false;
      }
      if (query) {
        const searchable =
          `${plot.name} ${plot.developer} ${plot.locality} ${plot.city} ${plot.state} ${plot.primaryApproval} ${plot.category} ${plot.dimensionsFt} ${plot.slug}`.toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...matching];
    if (filters.sortBy === 'price-asc') {
      sorted.sort((a, b) => a.priceLakhs - b.priceLakhs);
    } else if (filters.sortBy === 'price-desc') {
      sorted.sort((a, b) => b.priceLakhs - a.priceLakhs);
    } else if (filters.sortBy === 'area-desc') {
      sorted.sort((a, b) => b.areaSqFt - a.areaSqFt);
    }
    return sorted;
  }, [marketplaceProjects, filters, activeCampaignsByProject, snapshot]);

  const userShortlistEntries = useMemo(() => {
    if (!snapshot || !currentUser) return [];
    return snapshot.shortlists.filter((s) => s.userId === currentUser.id);
  }, [snapshot, currentUser]);

  const shortlistedProjectIds = useMemo(
    () =>
      userShortlistEntries
        .filter((s) => s.plotUnitId === null)
        .map((s) => s.projectId),
    [userShortlistEntries]
  );

  const shortlistedUnitIds = useMemo(
    () =>
      new Set(
        userShortlistEntries
          .filter((s) => s.plotUnitId !== null)
          .map((s) => s.plotUnitId as string)
      ),
    [userShortlistEntries]
  );

  const userBookings = useMemo(() => {
    if (!snapshot || !currentUser) return [];
    return snapshot.bookings.filter((b) => b.buyerId === currentUser.id);
  }, [snapshot, currentUser]);

  const userEnquiries = useMemo(() => {
    if (!snapshot || !currentUser) return [];
    return snapshot.enquiries.filter((e) => e.buyerId === currentUser.id);
  }, [snapshot, currentUser]);

  const pendingAdminCount = useMemo(() => {
    if (!snapshot) return 0;
    const pProj = snapshot.projects.filter((p) => p.moderationStatus === 'pending_review').length;
    const pCamp = snapshot.campaigns.filter((c) => c.approvalStatus === 'pending').length;
    return pProj + pCamp;
  }, [snapshot]);

  const activeSiteMapPlot = useMemo(() => {
    const pool = marketplaceProjects.length ? marketplaceProjects : snapshot?.projects ?? [];
    return (
      pool.find((p) => p.id === selectedPlotId) ??
      filteredPlots[0] ??
      pool[0] ??
      null
    );
  }, [marketplaceProjects, snapshot, selectedPlotId, filteredPlots]);

  const activeSiteMapUnits = useMemo(() => {
    if (!snapshot || !activeSiteMapPlot) return [];
    return snapshot.plotUnits.filter((u) => u.projectId === activeSiteMapPlot.id);
  }, [snapshot, activeSiteMapPlot]);

  const handleOpenSiteMapForPlot = useCallback((plotId: string, unitId?: string) => {
    setSelectedPlotId(plotId);
    setSelectedUnitId(unitId ?? null);
    setRightPaneMode('sitemap');
    setActiveView('explore');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobilePane('map');
    }
  }, []);

  const handleOpenSatelliteCompare = useCallback((plotId: string) => {
    setSelectedPlotId(plotId);
    setRightPaneMode('satellite');
    setActiveView('explore');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobilePane('map');
    }
  }, []);

  const handleLocatePlotOnMap = useCallback((plotId: string) => {
    setSelectedPlotId(plotId);
    setRightPaneMode('location');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobilePane('map');
    }
  }, []);

  const handleSelectPlotFromMap = useCallback((plotId: string | null) => {
    setSelectedPlotId(plotId);
    if (plotId && cardRefs.current[plotId]) {
      cardRefs.current[plotId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, []);

  const handleToggleShortlist = useCallback(
    async (projectId: string, plotUnitId: string | null = null) => {
      const res = await dispatchAction('TOGGLE_SHORTLIST', { projectId, plotUnitId });
      if (res.ok) {
        const saved = Boolean((res.result as { saved?: boolean } | undefined)?.saved);
        showToast(
          saved
            ? plotUnitId
              ? 'Individual plot saved to shortlist & comparison'
              : 'Project saved to shortlist'
            : 'Removed from shortlist'
        );
      } else {
        showToast(res.error ?? 'Could not update shortlist.');
      }
    },
    [dispatchAction, showToast]
  );

  const handleShare = useCallback(
    (projectId: string, plotUnitId?: string | null, label?: string) => {
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      url.searchParams.set('project', projectId);
      if (plotUnitId) url.searchParams.set('plot', plotUnitId);
      else url.searchParams.delete('plot');
      navigator.clipboard?.writeText(url.toString()).catch(() => {});
      showToast(`Copied shareable link for ${label || 'plot listing'}`);
    },
    [showToast]
  );

  const handleHoldPlot = useCallback(
    async (plotUnitId: string) => {
      const res = await dispatchAction('HOLD_PLOT', { plotUnitId });
      if (res.ok) {
        showToast('Plot locked for 10:00 minutes! Complete booking before the timer expires.');
      } else {
        showToast(res.error ?? 'Unable to lock plot.');
      }
    },
    [dispatchAction, showToast]
  );

  const handleReleaseHold = useCallback(
    async (plotUnitId: string) => {
      const res = await dispatchAction('RELEASE_HOLD', { plotUnitId });
      if (res.ok) {
        showToast('Temporary plot hold released.');
      } else {
        showToast(res.error ?? 'Could not release hold.');
      }
    },
    [dispatchAction, showToast]
  );

  const handleConfirmBooking = useCallback(
    async (params: {
      plotUnitId: string;
      loanAssistance: boolean;
      notes: string;
      buyerPhone: string;
      buyerEmail: string;
    }): Promise<boolean> => {
      const res = await dispatchAction('CONFIRM_BOOKING', params);
      if (res.ok) {
        const bk = (res.result as { booking?: { confirmationCode?: string } } | undefined)?.booking;
        showToast(
          `Booking confirmed (${bk?.confirmationCode ?? 'Confirmed'})! Receipt saved in Activity.`
        );
        return true;
      }
      showToast(res.error ?? 'Booking confirmation failed.');
      return false;
    },
    [dispatchAction, showToast]
  );

  const handleOpenInquiry = useCallback(
    (plot: PlotListing | null = null, presetNotes = '', plotUnitId: string | null = null) => {
      setInquiryTargetPlot(plot);
      setInquiryTargetUnitId(plotUnitId);
      setInquiryNotes(presetNotes);
      setIsInquiryOpen(true);
    },
    []
  );

  const handleSubmitInquiry = useCallback(
    async (payload: {
      projectId: string;
      plotUnitId: string | null;
      type: 'enquiry' | 'site_visit';
      fullName: string;
      phone: string;
      email: string;
      preferredDate: string;
      requestLegalPack: boolean;
      notes: string;
    }): Promise<InquiryRecord | null> => {
      const res = await dispatchAction('SUBMIT_ENQUIRY', payload);
      if (res.ok) {
        const enq = (res.result as { enquiry?: InquiryRecord } | undefined)?.enquiry ?? null;
        if (enq) showToast(`Request ${enq.referenceCode} sent to developer.`);
        return enq;
      }
      showToast(res.error ?? 'Could not submit inquiry.');
      return null;
    },
    [dispatchAction, showToast]
  );

  // Switch active view cleanly when changing role
  const handleSwitchUser = useCallback(
    (userId: string) => {
      switchUser(userId);
      const nextUser = snapshot?.users.find((u) => u.id === userId);
      if (nextUser?.role === 'developer') {
        setActiveView('developer');
      } else if (nextUser?.role === 'admin') {
        setActiveView('admin');
      } else {
        setActiveView('explore');
      }
      if (nextUser) {
        showToast(`Signed in as ${nextUser.name} (${nextUser.role})`);
      }
    },
    [switchUser, snapshot, showToast]
  );

  if (loading || !snapshot) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600">Loading PlotScope live marketplace…</p>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 ${
        activeView === 'explore' ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      <OfflineBanner isOffline={isOffline} />

      {/* Strict 3-Zone Role-Aware Top Bar */}
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        currentUser={currentUser}
        shortlistCount={userShortlistEntries.length}
        activeLaunchesCount={activeCampaignsByProject.size}
        activityCount={userBookings.length + userEnquiries.length + activeUserHolds.length}
        unreadNotifications={unreadNotificationsCount}
        pendingAdminCount={pendingAdminCount}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenAccount={() => setIsAccountOpen(true)}
      />

      {/* VIEW 1: EXPLORE (Split-Screen Listings + Live Map / Before-After Satellite / BookMyShow Plot Selector) */}
      {activeView === 'explore' && (
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
          {/* Mobile List / Map Switcher */}
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {filteredPlots.length} approved layouts
            </span>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMobilePane('list')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
                  mobilePane === 'list' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('map')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
                  mobilePane === 'map' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                Map / Plots
              </button>
            </div>
          </div>

          {/* Left Pane: Filters + Plot Listing Cards */}
          <section
            aria-label="Plot filters and listings"
            className={`w-full lg:w-[45%] xl:w-[43%] flex flex-col bg-[#f8fafc] lg:border-r lg:border-slate-200 lg:h-full ${
              mobilePane === 'map' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <FilterToolbar
              cities={cities}
              filters={filters}
              onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onReset={() => setFilters(DEFAULT_FILTERS)}
              resultCount={filteredPlots.length}
              totalCount={marketplaceProjects.length}
            />

            <div className="flex-1 lg:overflow-y-auto p-4 sm:p-5 space-y-5">
              {filteredPlots.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                  <h2 className="text-base font-bold text-slate-950">
                    No Plots Match Your Filters
                  </h2>
                  <p className="text-sm text-slate-600 max-w-sm mx-auto">
                    Try widening your budget, dimensions, facing direction, or city filter to explore available layouts.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset All Filters
                  </button>
                </div>
              ) : (
                filteredPlots.map((plot) => (
                  <div
                    key={plot.id}
                    ref={(el) => {
                      cardRefs.current[plot.id] = el;
                    }}
                  >
                    <PlotCard
                      plot={plot}
                      activeCampaign={activeCampaignsByProject.get(plot.id)}
                      nowMs={nowMs}
                      isSelected={selectedPlotId === plot.id}
                      isShortlisted={shortlistedProjectIds.includes(plot.id)}
                      onOpenSiteMap={() => handleOpenSiteMapForPlot(plot.id)}
                      onLocate={() => handleLocatePlotOnMap(plot.id)}
                      onInspect={() => {
                        setSelectedPlotId(plot.id);
                        setInspectedPlot(plot);
                      }}
                      onToggleShortlist={() => void handleToggleShortlist(plot.id, null)}
                      onShare={() => handleShare(plot.id, null, plot.name)}
                      onMouseEnter={() => setHoveredPlotId(plot.id)}
                      onMouseLeave={() => setHoveredPlotId(null)}
                    />
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Right Pane: Interactive Map | Before/After Satellite Slider | BookMyShow Plot Selector */}
          <section
            aria-label="Interactive plot map and parcel selector"
            className={`w-full lg:w-[55%] xl:w-[57%] h-[calc(100vh-118px)] lg:h-full ${
              mobilePane === 'list' ? 'hidden lg:block' : 'block'
            }`}
          >
            {rightPaneMode === 'sitemap' && activeSiteMapPlot ? (
              <SiteMapView
                key={activeSiteMapPlot.id}
                plot={activeSiteMapPlot}
                units={activeSiteMapUnits}
                activeCampaign={activeCampaignsByProject.get(activeSiteMapPlot.id)}
                currentUser={currentUser}
                nowMs={nowMs}
                busyAction={busyAction}
                initialUnitId={selectedUnitId}
                shortlistedUnitIds={shortlistedUnitIds}
                onSwitchToLocationMap={() => setRightPaneMode('location')}
                onSwitchToSatelliteCompare={() => setRightPaneMode('satellite')}
                onInspectLegal={(p) => setInspectedPlot(p)}
                onToggleUnitShortlist={(projId, unitId) =>
                  void handleToggleShortlist(projId, unitId)
                }
                onShareUnit={(projId, unitId, num) =>
                  handleShare(projId, unitId, `${activeSiteMapPlot.name} Plot #${num}`)
                }
                onBookVisit={(p, note, unitId) => handleOpenInquiry(p, note ?? '', unitId ?? null)}
                onHoldPlot={handleHoldPlot}
                onReleaseHold={handleReleaseHold}
                onConfirmBooking={handleConfirmBooking}
              />
            ) : rightPaneMode === 'satellite' && activeSiteMapPlot ? (
              <SatelliteCompareView
                plot={activeSiteMapPlot}
                onSwitchToLocationMap={() => setRightPaneMode('location')}
                onSwitchToSiteMap={() => setRightPaneMode('sitemap')}
              />
            ) : (
              <PlotMapView
                plots={filteredPlots}
                selectedPlotId={selectedPlotId}
                hoveredPlotId={hoveredPlotId}
                shortlistIds={shortlistedProjectIds}
                cityFilter={filters.city}
                onSelectPlot={handleSelectPlotFromMap}
                onHoverPlot={setHoveredPlotId}
                onOpenSiteMap={(id) => handleOpenSiteMapForPlot(id)}
                onOpenSatelliteCompare={handleOpenSatelliteCompare}
                onInspectPlot={(p) => setInspectedPlot(p)}
                onToggleShortlist={(id) => void handleToggleShortlist(id, null)}
              />
            )}
          </section>
        </main>
      )}

      {/* VIEW 2: NEW PROJECT LAUNCHES & PROMOTIONAL CAMPAIGNS */}
      {activeView === 'launches' && (
        <main className="flex-1">
          <LaunchesView
            campaigns={snapshot.campaigns}
            projects={marketplaceProjects}
            nowMs={nowMs}
            onExploreProjectPlots={(projId) => handleOpenSiteMapForPlot(projId)}
            onInspectProjectLegal={(proj) => setInspectedPlot(proj)}
          />
        </main>
      )}

      {/* VIEW 3: SHORTLIST & SIDE-BY-SIDE COMPARISON */}
      {activeView === 'shortlist' && (
        <main className="flex-1">
          <ShortlistView
            shortlistEntries={userShortlistEntries}
            projects={snapshot.projects}
            plotUnits={snapshot.plotUnits}
            onRemoveShortlist={(projId, unitId) =>
              void handleToggleShortlist(projId, unitId)
            }
            onOpenPlotSelector={(projId, unitId) =>
              handleOpenSiteMapForPlot(projId, unitId)
            }
            onInspectProject={(proj) => setInspectedPlot(proj)}
            onShareItem={handleShare}
            onBackToExplore={() => setActiveView('explore')}
          />
        </main>
      )}

      {/* VIEW 4: BUYER ACTIVITY (ACTIVE HOLDS, BOOKINGS & ENQUIRIES) */}
      {activeView === 'activity' && (
        <main className="flex-1">
          <BuyerActivityView
            bookings={userBookings}
            enquiries={userEnquiries}
            activeHolds={activeUserHolds}
            projects={snapshot.projects}
            nowMs={nowMs}
            onOpenPlotSelector={(projId, unitId) =>
              handleOpenSiteMapForPlot(projId, unitId)
            }
            onOpenNewInquiry={() => handleOpenInquiry(null)}
            onBackToExplore={() => setActiveView('explore')}
          />
        </main>
      )}

      {/* VIEW 5: APPROVALS GUIDE */}
      {activeView === 'approvals' && (
        <main className="flex-1">
          <ApprovalsGuideView onBackToExplore={() => setActiveView('explore')} />
        </main>
      )}

      {/* VIEW 6: DEVELOPER / PLOT OWNER PORTAL */}
      {activeView === 'developer' && currentUser && (
        <main className="flex-1">
          <DeveloperPortalView
            currentUser={currentUser}
            projects={snapshot.projects}
            plotUnits={snapshot.plotUnits}
            campaigns={snapshot.campaigns}
            bookings={snapshot.bookings}
            enquiries={snapshot.enquiries}
            busyAction={busyAction}
            onDispatch={dispatchAction}
            onToast={showToast}
            onOpenPlotSelector={(projId) => handleOpenSiteMapForPlot(projId)}
          />
        </main>
      )}

      {/* VIEW 7: ADMINISTRATOR CONSOLE */}
      {activeView === 'admin' && currentUser && (
        <main className="flex-1">
          <AdminConsoleView
            currentUser={currentUser}
            users={snapshot.users}
            projects={snapshot.projects}
            plotUnits={snapshot.plotUnits}
            campaigns={snapshot.campaigns}
            bookings={snapshot.bookings}
            enquiries={snapshot.enquiries}
            auditLogs={snapshot.auditLogs}
            nowMs={nowMs}
            busyAction={busyAction}
            onDispatch={dispatchAction}
            onToast={showToast}
          />
        </main>
      )}

      {/* Drawers & Modals */}
      <PlotDetailDrawer
        plot={inspectedPlot}
        isShortlisted={
          inspectedPlot ? shortlistedProjectIds.includes(inspectedPlot.id) : false
        }
        onClose={() => setInspectedPlot(null)}
        onToggleShortlist={(id) => void handleToggleShortlist(id, null)}
        onBookVisit={(plot) => {
          setInspectedPlot(null);
          handleOpenInquiry(plot);
        }}
      />

      <InquiryModal
        isOpen={isInquiryOpen}
        plots={marketplaceProjects.length ? marketplaceProjects : snapshot.projects}
        currentUser={currentUser}
        initialPlot={inquiryTargetPlot}
        initialPlotUnitId={inquiryTargetUnitId}
        initialNotes={inquiryNotes}
        onClose={() => setIsInquiryOpen(false)}
        onSubmitInquiry={handleSubmitInquiry}
      />

      <AccountDrawer
        isOpen={isAccountOpen}
        currentUser={currentUser}
        users={snapshot.users}
        canInstallPWA={canInstall}
        installedPWA={installed}
        onInstallPWA={() => void promptInstall()}
        onClose={() => setIsAccountOpen(false)}
        onSwitchUser={handleSwitchUser}
        onRegisterUser={async (payload) => {
          const res = await dispatchAction('REGISTER_USER', payload, '');
          if (res.ok) {
            const created = (res.result as { user?: { id: string; name: string; role: string } } | undefined)?.user;
            if (created) {
              switchUser(created.id);
              setActiveView(created.role === 'developer' ? 'developer' : 'explore');
              showToast(`Welcome ${created.name}! Account created.`);
              setIsAccountOpen(false);
            }
            return true;
          }
          showToast(res.error ?? 'Registration failed.');
          return false;
        }}
        onUpdatePrefs={async (payload) => {
          const res = await dispatchAction('UPDATE_USER_PREFS', payload);
          showToast(res.ok ? 'Preferences updated.' : res.error ?? 'Error');
        }}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        notifications={userNotifications}
        currentUser={currentUser}
        onClose={() => setIsNotificationsOpen(false)}
        onMarkAllRead={() => void dispatchAction('MARK_NOTIFICATIONS_READ', {})}
        onOpenProject={(projId, unitId) => handleOpenSiteMapForPlot(projId, unitId)}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg max-w-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
