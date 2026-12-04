'use client';

import { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  FilePlus2,
  Grid2x2,
  MessageSquare,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import { formatArea, formatInrPrice } from '@/lib/plots-data';
import { PLOT_IMAGE_OPTIONS } from '@/lib/plot-images';
import type {
  ApprovalAuthority,
  BookingRecord,
  EnquiryStatus,
  InquiryRecord,
  LaunchCampaign,
  ParcelStatus,
  PlotCategory,
  PlotListing,
  PlotUnit,
  UserAccount,
} from '@/lib/types';
import type { ActionResponse } from '@/hooks/use-platform';

interface DeveloperPortalViewProps {
  currentUser: UserAccount;
  projects: PlotListing[];
  plotUnits: PlotUnit[];
  campaigns: LaunchCampaign[];
  bookings: BookingRecord[];
  enquiries: InquiryRecord[];
  busyAction: string | null;
  onDispatch: (action: string, payload: Record<string, unknown>) => Promise<ActionResponse>;
  onToast: (msg: string) => void;
  onOpenPlotSelector: (projectId: string) => void;
}

const SAMPLE_CSV = `plotNumber,widthFt,depthFt,facing,priceLakhs,status
12,30,40,East,24.5,available
13,30,45,North,27.5,available
14,35,45,North-East Corner,33.0,available
15,30,40,West,24.0,blocked`;

export function DeveloperPortalView({
  currentUser,
  projects,
  plotUnits,
  campaigns,
  bookings,
  enquiries,
  busyAction,
  onDispatch,
  onToast,
  onOpenPlotSelector,
}: DeveloperPortalViewProps) {
  const [tab, setTab] = useState<'overview' | 'projects' | 'inventory' | 'campaigns' | 'crm'>('overview');

  const myProjects = useMemo(
    () =>
      currentUser.role === 'admin'
        ? projects
        : projects.filter((p) => p.developerId === currentUser.id),
    [projects, currentUser]
  );

  const myProjectIds = useMemo(() => new Set(myProjects.map((p) => p.id)), [myProjects]);

  const myUnits = useMemo(
    () => plotUnits.filter((u) => myProjectIds.has(u.projectId)),
    [plotUnits, myProjectIds]
  );

  const myCampaigns = useMemo(
    () => campaigns.filter((c) => myProjectIds.has(c.projectId)),
    [campaigns, myProjectIds]
  );

  const myBookings = useMemo(
    () => bookings.filter((b) => myProjectIds.has(b.projectId)),
    [bookings, myProjectIds]
  );

  const myEnquiries = useMemo(
    () => enquiries.filter((e) => myProjectIds.has(e.plotId)),
    [enquiries, myProjectIds]
  );

  // Inventory project selector
  const [selectedInvProjectId, setSelectedInvProjectId] = useState<string>(
    myProjects[0]?.id ?? ''
  );
  const activeInvProjectId = myProjects.some((p) => p.id === selectedInvProjectId)
    ? selectedInvProjectId
    : myProjects[0]?.id ?? '';

  const activeInvUnits = useMemo(
    () =>
      myUnits
        .filter((u) => u.projectId === activeInvProjectId)
        .sort((a, b) => Number(a.plotNumber) - Number(b.plotNumber)),
    [myUnits, activeInvProjectId]
  );

  // Price editing map
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Bulk CSV state (REQ-063)
  const [csvText, setCsvText] = useState('');
  const [showCsvPanel, setShowCsvPanel] = useState(false);

  // New Project form state (REQ-060)
  const [showNewProj, setShowNewProj] = useState(false);
  const [projForm, setProjForm] = useState({
    name: '',
    locality: '',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    category: 'Gated Community' as PlotCategory,
    widthFt: 30,
    depthFt: 40,
    priceLakhs: 28,
    roadWidthFt: 40,
    primaryApproval: 'DTCP' as ApprovalAuthority,
    approvalNumber: 'DTCP/2026/8841',
    reraId: 'TN/11/Layout/0912/2026',
    surveyNumber: 'S.F. No. 304/1B',
    imageKey: 'gated-coimbatore',
    initialPlotCount: 8,
  });

  // Legal doc upload state (REQ-068)
  const [docProjectId, setDocProjectId] = useState(myProjects[0]?.id ?? '');
  const [docTitle, setDocTitle] = useState('');
  const [docRef, setDocRef] = useState('');
  const [docSummary, setDocSummary] = useState('');

  // Campaign form state (REQ-065)
  const [campForm, setCampForm] = useState({
    projectId: myProjects[0]?.id ?? '',
    title: '',
    tagline: '',
    bannerHighlight: 'Founding Buyer Offer',
    launchPriceLakhs: 21,
    durationDays: 7,
    eligiblePlotQuota: 5,
  });

  // Enquiry reply drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Analytics metrics (REQ-069)
  const stats = useMemo(() => {
    const available = myUnits.filter((u) => u.status === 'available').length;
    const held = myUnits.filter((u) => u.status === 'held').length;
    const sold = myUnits.filter((u) => u.status === 'sold').length;
    const blocked = myUnits.filter((u) => u.status === 'blocked').length;
    const bookedRevenueLakhs = myBookings
      .filter((b) => b.status === 'confirmed')
      .reduce((acc, b) => acc + b.bookedPriceLakhs, 0);
    return { total: myUnits.length, available, held, sold, blocked, bookedRevenueLakhs };
  }, [myUnits, myBookings]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onDispatch('CREATE_PROJECT', {
      ...projForm,
      areaSqFt: projForm.widthFt * projForm.depthFt,
    });
    if (res.ok) {
      onToast('Project submitted for Administrator approval.');
      setShowNewProj(false);
      setProjForm((prev) => ({ ...prev, name: '', locality: '' }));
    } else {
      onToast(res.error ?? 'Unable to create project.');
    }
  };

  const handleAddLegalDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = docProjectId || myProjects[0]?.id;
    if (!targetId) return;
    const res = await onDispatch('ADD_LEGAL_DOC', {
      projectId: targetId,
      title: docTitle,
      referenceCode: docRef,
      summary: docSummary,
    });
    if (res.ok) {
      onToast('Legal approval document submitted for Admin verification.');
      setDocTitle('');
      setDocRef('');
      setDocSummary('');
    } else {
      onToast(res.error ?? 'Failed to add document.');
    }
  };

  const handleBulkCsvImport = async () => {
    if (!activeInvProjectId || !csvText.trim()) return;
    const lines = csvText
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const dataLines = lines[0]?.toLowerCase().includes('plotnumber')
      ? lines.slice(1)
      : lines;

    const rows = dataLines.map((line) => {
      const [plotNumber, widthFt, depthFt, facing, priceLakhs, status] = line
        .split(',')
        .map((c) => c.trim());
      return {
        plotNumber,
        widthFt: Number(widthFt) || 30,
        depthFt: Number(depthFt) || 40,
        facing: facing || 'East',
        priceLakhs: Number(priceLakhs) || 24,
        status: status || 'available',
      };
    });

    const res = await onDispatch('BULK_UPLOAD_PLOTS', {
      projectId: activeInvProjectId,
      rows,
    });
    if (res.ok) {
      const r = res.result as { added?: number; updated?: number } | undefined;
      onToast(`CSV imported: ${r?.added ?? 0} added, ${r?.updated ?? 0} updated.`);
      setCsvText('');
      setShowCsvPanel(false);
    } else {
      onToast(res.error ?? 'CSV upload failed.');
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProject =
      myProjects.find((p) => p.id === campForm.projectId) ?? myProjects[0];
    if (!targetProject) return;
    const res = await onDispatch('CREATE_CAMPAIGN', {
      ...campForm,
      projectId: targetProject.id,
      originalPriceLakhs: targetProject.priceLakhs,
    });
    if (res.ok) {
      onToast('Launch campaign submitted for Administrator approval.');
      setCampForm((prev) => ({ ...prev, title: '', tagline: '' }));
    } else {
      onToast(res.error ?? 'Could not create campaign.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Plot Owner & Developer Workspace
          </p>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight mt-0.5">
            {currentUser.companyName || currentUser.name}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage plotted layouts, bulk CSV inventory, real-time pricing, launch campaigns, and buyer enquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab('projects');
            setShowNewProj(true);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Plotted Project
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
          { id: 'projects', label: `Projects & Docs (${myProjects.length})`, icon: Building2 },
          { id: 'inventory', label: `Plot Inventory & CSV (${myUnits.length})`, icon: Grid2x2 },
          { id: 'campaigns', label: `Launch Campaigns (${myCampaigns.length})`, icon: Sparkles },
          { id: 'crm', label: `Enquiries & Bookings (${myEnquiries.length + myBookings.length})`, icon: MessageSquare },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'border-emerald-700 text-emerald-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-950'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS OVERVIEW (REQ-069) */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Plots', value: stats.total, sub: `${myProjects.length} layouts`, tone: 'text-slate-950' },
              { label: 'Available', value: stats.available, sub: 'Ready to lock', tone: 'text-emerald-700' },
              { label: 'Held (10m Lock)', value: stats.held, sub: 'Live buyer locks', tone: 'text-amber-700' },
              { label: 'Sold / Booked', value: stats.sold, sub: `${stats.blocked} blocked`, tone: 'text-red-700' },
              {
                label: 'Confirmed Booking Value',
                value: formatInrPrice(Number(stats.bookedRevenueLakhs.toFixed(1))),
                sub: `${myBookings.length} confirmed`,
                tone: 'text-emerald-900',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.tone}`}>
                  {kpi.value}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">Project Inventory Health</h2>
            <div className="space-y-4">
              {myProjects.map((proj) => {
                const units = myUnits.filter((u) => u.projectId === proj.id);
                const soldCount = units.filter((u) => u.status === 'sold').length;
                const availCount = units.filter((u) => u.status === 'available').length;
                const soldPct = Math.round((soldCount / Math.max(1, units.length)) * 100);

                return (
                  <div key={proj.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-bold text-slate-950">{proj.name}</span>
                        <span className="text-xs text-slate-500 ml-2">
                          {proj.locality}, {proj.city} · Moderation:{' '}
                          <strong className="capitalize">{proj.moderationStatus.replace('_', ' ')}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="text-emerald-700 font-semibold">{availCount} available</span>
                        <span className="text-slate-600">{soldCount}/{units.length} sold ({soldPct}%)</span>
                        <button
                          type="button"
                          onClick={() => onOpenPlotSelector(proj.id)}
                          className="text-emerald-800 hover:underline font-semibold cursor-pointer"
                        >
                          Open Layout
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-700" style={{ width: `${soldPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROJECTS & LEGAL DOCS (REQ-060, REQ-061, REQ-068) */}
      {tab === 'projects' && (
        <div className="space-y-6">
          {showNewProj && (
            <form
              onSubmit={handleCreateProject}
              className="bg-white border border-emerald-200 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-950">Create New Plotted Project</h2>
                <button
                  type="button"
                  onClick={() => setShowNewProj(false)}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Project Name *"
                  value={projForm.name}
                  onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  required
                  placeholder="Locality / Corridor *"
                  value={projForm.locality}
                  onChange={(e) => setProjForm({ ...projForm, locality: e.target.value })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  required
                  placeholder="City *"
                  value={projForm.city}
                  onChange={(e) => setProjForm({ ...projForm, city: e.target.value })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={projForm.category}
                  onChange={(e) => setProjForm({ ...projForm, category: e.target.value as PlotCategory })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Gated Community">Gated Community</option>
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                </select>
                <select
                  value={projForm.primaryApproval}
                  onChange={(e) =>
                    setProjForm({ ...projForm, primaryApproval: e.target.value as ApprovalAuthority })
                  }
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="DTCP">DTCP</option>
                  <option value="RERA">RERA</option>
                  <option value="CMDA">CMDA</option>
                  <option value="BMRDA">BMRDA</option>
                  <option value="HMDA">HMDA</option>
                </select>
                <select
                  value={projForm.imageKey}
                  onChange={(e) => setProjForm({ ...projForm, imageKey: e.target.value })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {PLOT_IMAGE_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={20}
                  max={100}
                  placeholder="Width (ft)"
                  value={projForm.widthFt}
                  onChange={(e) => setProjForm({ ...projForm, widthFt: Number(e.target.value) })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  min={20}
                  max={120}
                  placeholder="Depth (ft)"
                  value={projForm.depthFt}
                  onChange={(e) => setProjForm({ ...projForm, depthFt: Number(e.target.value) })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  min={5}
                  max={500}
                  step="0.5"
                  placeholder="Base Price (₹ Lakhs)"
                  value={projForm.priceLakhs}
                  onChange={(e) => setProjForm({ ...projForm, priceLakhs: Number(e.target.value) })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="Approval Sanction Number"
                  value={projForm.approvalNumber}
                  onChange={(e) => setProjForm({ ...projForm, approvalNumber: e.target.value })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="RERA Registration ID"
                  value={projForm.reraId}
                  onChange={(e) => setProjForm({ ...projForm, reraId: e.target.value })}
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  min={4}
                  max={16}
                  placeholder="Starter Plot Units"
                  value={projForm.initialPlotCount}
                  onChange={(e) =>
                    setProjForm({ ...projForm, initialPlotCount: Number(e.target.value) })
                  }
                  className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyAction === 'CREATE_PROJECT'}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Submit Project for Admin Approval
                </button>
              </div>
            </form>
          )}

          {/* Legal Document Upload Form (REQ-068) */}
          <form
            onSubmit={handleAddLegalDoc}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-950 inline-flex items-center gap-2">
              <FilePlus2 className="w-4 h-4 text-emerald-700" />
              Submit Legal Approval Document for Admin Verification
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={docProjectId || myProjects[0]?.id || ''}
                onChange={(e) => setDocProjectId(e.target.value)}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {myProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Document Title (e.g. Patta Extract)"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                required
                placeholder="Reference / Sanction Code"
                value={docRef}
                onChange={(e) => setDocRef(e.target.value)}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={busyAction === 'ADD_LEGAL_DOC'}
                className="h-10 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Upload for Verification
              </button>
            </div>
            <input
              placeholder="Optional summary note for legal reviewer"
              value={docSummary}
              onChange={(e) => setDocSummary(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg"
            />
          </form>

          {/* Owned Projects List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myProjects.map((p) => (
              <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">{p.name}</h3>
                    <p className="text-xs text-slate-500">
                      {p.locality}, {p.city} · {p.primaryApproval} {p.approvalNumber}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold capitalize ${
                      p.moderationStatus === 'approved'
                        ? 'text-emerald-700'
                        : p.moderationStatus === 'pending_review'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {p.moderationStatus.replace('_', ' ')}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2.5">
                  {p.legalDocuments.map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{d.title}</span>
                      <span
                        className={`font-semibold shrink-0 ${
                          d.status === 'Verified'
                            ? 'text-emerald-700'
                            : d.status === 'Rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PLOT INVENTORY & BULK CSV UPLOAD (REQ-062, REQ-063, REQ-064) */}
      {tab === 'inventory' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label htmlFor="dev-inv-project" className="text-xs font-semibold text-slate-700">
                Select Project:
              </label>
              <select
                id="dev-inv-project"
                value={activeInvProjectId}
                onChange={(e) => setSelectedInvProjectId(e.target.value)}
                className="h-9 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {myProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.city})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowCsvPanel((v) => !v)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Bulk CSV Plot Upload
            </button>
          </div>

          {showCsvPanel && (
            <div className="bg-white border border-emerald-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Bulk CSV Plot Inventory Upload (REQ-063)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Format: <code className="font-mono">plotNumber,widthFt,depthFt,facing,priceLakhs,status</code>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCsvText(SAMPLE_CSV)}
                    className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                  >
                    Load Sample CSV
                  </button>
                  <label className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                    Upload .csv File
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={SAMPLE_CSV}
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-700"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCsvPanel(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!csvText.trim() || busyAction === 'BULK_UPLOAD_PLOTS'}
                  onClick={() => void handleBulkCsvImport()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  Import & Sync Plots
                </button>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 px-4">Plot #</th>
                    <th className="py-3 px-4">Dimensions & Area</th>
                    <th className="py-3 px-4">Facing</th>
                    <th className="py-3 px-4">Price (₹ Lakhs)</th>
                    <th className="py-3 px-4">Live Status</th>
                    <th className="py-3 px-4 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {activeInvUnits.map((u) => {
                    const draft = priceDrafts[u.id] ?? String(u.priceLakhs);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-bold text-slate-950">#{u.plotNumber}</td>
                        <td className="py-2.5 px-4 text-xs text-slate-700">
                          {u.widthFt} × {u.depthFt} ft · {formatArea(u.areaSqFt)}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-700">{u.facing}</td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="0.5"
                              min={1}
                              value={draft}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({ ...prev, [u.id]: e.target.value }))
                              }
                              className="w-20 h-8 px-2 text-xs border border-slate-300 rounded-md"
                            />
                            {Number(draft) !== u.priceLakhs && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await onDispatch('UPDATE_PLOT_UNIT', {
                                    plotUnitId: u.id,
                                    priceLakhs: Number(draft),
                                  });
                                  onToast(res.ok ? `Plot #${u.plotNumber} price updated.` : res.error ?? 'Error');
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-emerald-700 rounded-md cursor-pointer"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`text-xs font-semibold uppercase ${
                              u.status === 'available'
                                ? 'text-emerald-700'
                                : u.status === 'held'
                                ? 'text-amber-700'
                                : u.status === 'sold'
                                ? 'text-red-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {u.status === 'held' ? (
                            <span className="text-[11px] text-amber-700">
                              Locked by {u.heldByUserName}
                            </span>
                          ) : (
                            <select
                              value={u.status}
                              onChange={async (e) => {
                                const res = await onDispatch('UPDATE_PLOT_UNIT', {
                                  plotUnitId: u.id,
                                  status: e.target.value as ParcelStatus,
                                });
                                onToast(
                                  res.ok
                                    ? `Plot #${u.plotNumber} set to ${e.target.value}.`
                                    : res.error ?? 'Update failed'
                                );
                              }}
                              className="h-8 px-2 text-xs border border-slate-300 rounded-md bg-white cursor-pointer"
                            >
                              <option value="available">Available</option>
                              <option value="blocked">Blocked</option>
                              <option value="sold">Sold</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LAUNCH CAMPAIGNS (REQ-065) */}
      {tab === 'campaigns' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCampaign}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Create Launch-Price Promotional Campaign
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Campaigns require Administrator approval before appearing in the New Project Launches storefront.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={campForm.projectId || myProjects[0]?.id || ''}
                onChange={(e) => setCampForm({ ...campForm, projectId: e.target.value })}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {myProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Base: ₹{p.priceLakhs}L)
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Campaign Title *"
                value={campForm.title}
                onChange={(e) => setCampForm({ ...campForm, title: e.target.value })}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                placeholder="Banner Highlight (e.g. First 5 Plots)"
                value={campForm.bannerHighlight}
                onChange={(e) => setCampForm({ ...campForm, bannerHighlight: e.target.value })}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                step="0.5"
                min={1}
                required
                placeholder="Launch Offer Price (₹ Lakhs)"
                value={campForm.launchPriceLakhs}
                onChange={(e) =>
                  setCampForm({ ...campForm, launchPriceLakhs: Number(e.target.value) })
                }
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={1}
                max={60}
                placeholder="Duration (Days)"
                value={campForm.durationDays}
                onChange={(e) =>
                  setCampForm({ ...campForm, durationDays: Number(e.target.value) })
                }
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={1}
                max={30}
                placeholder="Eligible Plot Quota"
                value={campForm.eligiblePlotQuota}
                onChange={(e) =>
                  setCampForm({ ...campForm, eligiblePlotQuota: Number(e.target.value) })
                }
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <input
              placeholder="Campaign description / buyer benefit"
              value={campForm.tagline}
              onChange={(e) => setCampForm({ ...campForm, tagline: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busyAction === 'CREATE_CAMPAIGN'}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
              >
                Submit Campaign for Approval
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myCampaigns.map((c) => {
              const proj = myProjects.find((p) => p.id === c.projectId);
              return (
                <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-950">{c.title}</h3>
                      <p className="text-xs text-slate-500">{proj?.name}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        c.approvalStatus === 'approved'
                          ? 'text-emerald-700'
                          : c.approvalStatus === 'pending'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {c.approvalStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 tabular-nums">
                    Offer: <strong>{formatInrPrice(c.launchPriceLakhs)}</strong> (was{' '}
                    {formatInrPrice(c.originalPriceLakhs)}) · Quota: {c.claimedCount}/{c.eligiblePlotQuota}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: ENQUIRIES, VISITS & BOOKINGS (REQ-066, REQ-067) */}
      {tab === 'crm' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              Buyer Enquiries & Site Visits ({myEnquiries.length})
            </h2>
            {myEnquiries.length === 0 ? (
              <p className="text-xs text-slate-500">No enquiries received yet.</p>
            ) : (
              <div className="space-y-3">
                {myEnquiries.map((e) => (
                  <div key={e.id} className="border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-950">
                        {e.fullName} · {e.phone}
                      </span>
                      <span className="font-semibold text-emerald-700 capitalize">{e.status}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {e.plotName}
                      {e.plotUnitNumber ? ` · Plot #${e.plotUnitNumber}` : ''} · Preferred:{' '}
                      {e.preferredDate || 'Flexible'}
                    </p>
                    {e.notes && <p className="text-xs text-slate-700">{e.notes}</p>}

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        placeholder="Reply to buyer..."
                        value={replyDrafts[e.id] ?? e.developerReply ?? ''}
                        onChange={(ev) =>
                          setReplyDrafts((prev) => ({ ...prev, [e.id]: ev.target.value }))
                        }
                        className="flex-1 h-8 px-2.5 text-xs border border-slate-300 rounded-md"
                      />
                      <select
                        value={e.status}
                        onChange={async (ev) => {
                          const res = await onDispatch('RESPOND_ENQUIRY', {
                            enquiryId: e.id,
                            status: ev.target.value as EnquiryStatus,
                            developerReply: replyDrafts[e.id] ?? e.developerReply ?? '',
                          });
                          onToast(res.ok ? 'Enquiry updated & buyer notified.' : res.error ?? 'Error');
                        }}
                        className="h-8 px-2 text-xs border border-slate-300 rounded-md bg-white cursor-pointer"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              Confirmed Plot Bookings ({myBookings.length})
            </h2>
            {myBookings.length === 0 ? (
              <p className="text-xs text-slate-500">No confirmed plot bookings yet.</p>
            ) : (
              <div className="space-y-3">
                {myBookings.map((b) => (
                  <div key={b.id} className="border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-950">
                        {b.projectName} — Plot #{b.plotNumber}
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-800">
                        {b.confirmationCode}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 tabular-nums">
                      Buyer: {b.buyerName} ({b.buyerPhone}) · {formatInrPrice(b.bookedPriceLakhs)} ·{' '}
                      <span className="capitalize font-semibold">{b.status}</span>
                    </p>
                    <div className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {b.dimensionsFt} · {b.facing}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
