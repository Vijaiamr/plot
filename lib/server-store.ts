import fs from 'fs';
import path from 'path';
import { INITIAL_PROJECTS } from './plots-data';
import type {
  ApprovalAuthority,
  AuditLogEntry,
  BookingRecord,
  CampaignApprovalStatus,
  EnquiryStatus,
  FacingDirection,
  InquiryRecord,
  LaunchCampaign,
  LegalDocStatus,
  NotificationPrefs,
  ParcelStatus,
  PlatformNotification,
  PlatformSnapshot,
  PlotCategory,
  PlotListing,
  PlotUnit,
  ProjectModerationStatus,
  UserAccount,
  UserRole,
} from './types';

export const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'plotscope-db.json');

function parseDimensions(dimensionsFt: string): { widthFt: number; depthFt: number } {
  const matches = dimensionsFt.match(/(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)/);
  if (matches) {
    return {
      widthFt: Math.round(Number(matches[1])),
      depthFt: Math.round(Number(matches[2])),
    };
  }
  return { widthFt: 30, depthFt: 40 };
}

function makeInitialUsers(nowIso: string): UserAccount[] {
  return [
    {
      id: 'user-buyer-arjun',
      name: 'Arjun Krishnan',
      email: 'arjun.krishnan@example.in',
      phone: '+91 98401 22190',
      role: 'buyer',
      status: 'active',
      consentAcceptedAt: nowIso,
      dataRetentionAgreed: true,
      notificationPrefs: {
        inApp: true,
        browserPush: false,
        emailAlerts: true,
        smsAlerts: true,
      },
      createdAt: '2026-10-10T08:30:00.000Z',
    },
    {
      id: 'user-dev-propshell',
      name: 'Karthik Subramanian',
      email: 'developer@propshell.in',
      phone: '+91 99440 81200',
      role: 'developer',
      companyName: 'Propshell Botanica Developers',
      status: 'active',
      consentAcceptedAt: nowIso,
      dataRetentionAgreed: true,
      notificationPrefs: {
        inApp: true,
        browserPush: false,
        emailAlerts: true,
        smsAlerts: true,
      },
      createdAt: '2026-10-05T07:00:00.000Z',
    },
    {
      id: 'user-dev-aranya',
      name: 'Meera Deshmukh',
      email: 'projects@aranyalands.in',
      phone: '+91 98860 54120',
      role: 'developer',
      companyName: 'Aranya Urban Lands',
      status: 'active',
      consentAcceptedAt: nowIso,
      dataRetentionAgreed: true,
      notificationPrefs: {
        inApp: true,
        browserPush: false,
        emailAlerts: true,
        smsAlerts: false,
      },
      createdAt: '2026-10-06T07:00:00.000Z',
    },
    {
      id: 'user-admin-vijai',
      name: 'Vijai Admin',
      email: 'vijaiamr@gmail.com',
      phone: '+91 90000 10001',
      role: 'admin',
      companyName: 'PlotScope Governance',
      status: 'active',
      consentAcceptedAt: nowIso,
      dataRetentionAgreed: true,
      notificationPrefs: {
        inApp: true,
        browserPush: false,
        emailAlerts: true,
        smsAlerts: true,
      },
      createdAt: '2026-10-01T06:00:00.000Z',
    },
  ];
}

function generateInitialPlotUnits(projects: PlotListing[], nowMs: number): PlotUnit[] {
  const units: PlotUnit[] = [];
  const nowIso = new Date(nowMs).toISOString();

  for (const project of projects) {
    const { widthFt: baseW, depthFt: baseD } = parseDimensions(project.dimensionsFt);
    const isCommercial = project.category === 'Commercial';
    const northCount = isCommercial ? 4 : 6;
    const southCount = isCommercial ? 4 : 5;
    let plotNum = 1;

    // Assign realistic 4-state distribution (available, held, sold, blocked)
    const getSeedStatus = (idx: number): ParcelStatus => {
      if (project.availabilityStatus === 'Limited') {
        if (idx === 1 || idx === 3 || idx === 7) return 'available';
        if (idx === 4) return 'blocked';
        return 'sold';
      }
      if (idx === 0 || idx === 1 || idx === 2 || idx === 5 || idx === 7 || idx === 9) {
        return 'available';
      }
      if (idx === 4) return 'blocked';
      if (idx === 6 && project.id === 'plot-coromandel-omr') return 'held';
      return 'sold';
    };

    for (let col = 0; col < northCount; col++) {
      const idx = plotNum - 1;
      const isCorner = col === 0 || col === northCount - 1;
      const widthFt = isCorner ? baseW + 5 : baseW;
      const depthFt = baseD;
      const areaSqFt = widthFt * depthFt;
      const cornerPremium = isCorner ? 1.05 : 1;
      const priceLakhs = Number(
        ((areaSqFt * project.pricePerSqFt * cornerPremium) / 100000).toFixed(1)
      );
      const status = getSeedStatus(idx);
      const isSeedHeld = status === 'held';

      units.push({
        id: `${project.id}-p-${String(plotNum).padStart(2, '0')}`,
        projectId: project.id,
        developerId: project.developerId,
        plotNumber: String(plotNum).padStart(2, '0'),
        row: 'north',
        colIndex: col,
        widthFt,
        depthFt,
        areaSqFt,
        facing: isCorner ? 'South-East Corner' : col % 2 === 0 ? 'East' : 'South',
        roadWidthFt: project.roadWidthFt,
        isCorner,
        status,
        priceLakhs,
        pricePerSqFt: Math.round((priceLakhs * 100000) / areaSqFt),
        subdivisionCode: `${project.surveyNumber.split('&')[0].trim()} / P-${String(plotNum).padStart(2, '0')}`,
        boundariesFt: { north: widthFt, south: widthFt, east: depthFt, west: depthFt },
        heldByUserId: isSeedHeld ? 'user-buyer-guest-demo' : null,
        heldByUserName: isSeedHeld ? 'Priya Nair' : null,
        holdExpiresAt: isSeedHeld ? nowMs + 8 * 60 * 1000 : null,
        bookedByUserId: status === 'sold' ? 'user-buyer-historical' : null,
        bookedByUserName: status === 'sold' ? 'Verified Allottee' : null,
        bookingId: null,
        updatedAt: nowIso,
      });
      plotNum++;
    }

    for (let col = 0; col < southCount; col++) {
      const idx = plotNum - 1;
      const isCorner = col === 0 || col === southCount - 1;
      const widthFt = isCorner ? baseW + 5 : baseW;
      const depthFt = col % 2 === 1 && !isCommercial ? baseD + 5 : baseD;
      const areaSqFt = widthFt * depthFt;
      const cornerPremium = isCorner ? 1.05 : 1;
      const priceLakhs = Number(
        ((areaSqFt * project.pricePerSqFt * cornerPremium) / 100000).toFixed(1)
      );
      const status = getSeedStatus(idx);

      units.push({
        id: `${project.id}-p-${String(plotNum).padStart(2, '0')}`,
        projectId: project.id,
        developerId: project.developerId,
        plotNumber: String(plotNum).padStart(2, '0'),
        row: 'south',
        colIndex: col,
        widthFt,
        depthFt,
        areaSqFt,
        facing: isCorner ? 'North-East Corner' : 'North',
        roadWidthFt: project.roadWidthFt,
        isCorner,
        status,
        priceLakhs,
        pricePerSqFt: Math.round((priceLakhs * 100000) / areaSqFt),
        subdivisionCode: `${project.surveyNumber.split('&')[0].trim()} / P-${String(plotNum).padStart(2, '0')}`,
        boundariesFt: { north: widthFt, south: widthFt, east: depthFt, west: depthFt },
        heldByUserId: null,
        heldByUserName: null,
        holdExpiresAt: null,
        bookedByUserId: status === 'sold' ? 'user-buyer-historical' : null,
        bookedByUserName: status === 'sold' ? 'Verified Allottee' : null,
        bookingId: null,
        updatedAt: nowIso,
      });
      plotNum++;
    }
  }

  return units;
}

function createInitialSnapshot(): PlatformSnapshot {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const projects = INITIAL_PROJECTS.map((p) => ({ ...p }));
  const plotUnits = generateInitialPlotUnits(projects, nowMs);

  // Sync project availableUnits & totalUnits from generated units
  for (const project of projects) {
    const projectUnits = plotUnits.filter((u) => u.projectId === project.id);
    project.totalUnits = projectUnits.length;
    project.availableUnits = projectUnits.filter((u) => u.status === 'available').length;
    project.availabilityStatus =
      project.availableUnits === 0
        ? 'Sold Out'
        : project.availableUnits <= 3
        ? 'Limited'
        : 'Available';
  }

  const campaigns: LaunchCampaign[] = [
    {
      id: 'camp-green-valley-launch',
      projectId: 'plot-green-valley-cbe',
      developerId: 'user-dev-propshell',
      title: 'Phase 2 Founding Buyer Launch Offer',
      tagline: 'Save ₹2.5 Lakhs on DTCP & RERA verified Saravanampatti avenue plots',
      bannerHighlight: 'First 5 Launch Bookings',
      originalPriceLakhs: 24,
      launchPriceLakhs: 21.5,
      discountPercent: 10.4,
      startAt: new Date(nowMs - 24 * 60 * 60 * 1000).toISOString(),
      endAt: new Date(nowMs + 5 * 24 * 60 * 60 * 1000).toISOString(),
      eligiblePlotQuota: 5,
      claimedCount: 2,
      approvalStatus: 'approved',
      isActive: true,
      createdAt: new Date(nowMs - 48 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'camp-nandi-canopy-earlybird',
      projectId: 'plot-nandi-canopy-blr',
      developerId: 'user-dev-aranya',
      title: 'Airport Corridor Early-Bird Release',
      tagline: 'BIAAPA final-release villa plots with zero corner PLC for limited quota',
      bannerHighlight: 'Limited 4-Day Launch Window',
      originalPriceLakhs: 54,
      launchPriceLakhs: 49.5,
      discountPercent: 8.3,
      startAt: new Date(nowMs - 12 * 60 * 60 * 1000).toISOString(),
      endAt: new Date(nowMs + 4 * 24 * 60 * 60 * 1000).toISOString(),
      eligiblePlotQuota: 4,
      claimedCount: 1,
      approvalStatus: 'approved',
      isActive: true,
      createdAt: new Date(nowMs - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'camp-sahyadri-pending',
      projectId: 'plot-sahyadri-pune',
      developerId: 'user-dev-propshell',
      title: 'Monsoon Terrace Pre-Launch Pricing',
      tagline: 'Special launch price on East-facing PMRDA hillside plots near Hinjewadi Phase 3',
      bannerHighlight: 'Awaiting Admin Approval',
      originalPriceLakhs: 76,
      launchPriceLakhs: 69.5,
      discountPercent: 8.6,
      startAt: new Date(nowMs).toISOString(),
      endAt: new Date(nowMs + 10 * 24 * 60 * 60 * 1000).toISOString(),
      eligiblePlotQuota: 6,
      claimedCount: 0,
      approvalStatus: 'pending',
      isActive: false,
      createdAt: new Date(nowMs - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const bookings: BookingRecord[] = [
    {
      id: 'bk-seed-001',
      confirmationCode: 'PS-BK-4821',
      projectId: 'plot-green-valley-cbe',
      projectName: 'Green Valley Estates',
      projectLocation: 'Saravanampatti, Coimbatore',
      plotUnitId: 'plot-green-valley-cbe-p-04',
      plotNumber: '04',
      dimensionsFt: '30 × 40 ft',
      areaSqFt: 1200,
      facing: 'South',
      buyerId: 'user-buyer-arjun',
      buyerName: 'Arjun Krishnan',
      buyerEmail: 'arjun.krishnan@example.in',
      buyerPhone: '+91 98401 22190',
      developerId: 'user-dev-propshell',
      bookedPriceLakhs: 21.5,
      originalPriceLakhs: 24,
      campaignId: 'camp-green-valley-launch',
      campaignTitle: 'Phase 2 Founding Buyer Launch Offer',
      loanAssistance: true,
      notes: 'Requested HDFC APF loan kit along with sale agreement draft.',
      status: 'confirmed',
      createdAt: new Date(nowMs - 20 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(nowMs - 20 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const enquiries: InquiryRecord[] = [
    {
      id: 'enq-seed-001',
      referenceCode: 'PS-7291',
      plotId: 'plot-nandi-canopy-blr',
      plotUnitId: 'plot-nandi-canopy-blr-p-02',
      plotUnitNumber: '02',
      plotName: 'Nandi Canopy Enclave',
      plotLocation: 'Devanahalli, Bengaluru',
      buyerId: 'user-buyer-arjun',
      developerId: 'user-dev-aranya',
      type: 'site_visit',
      fullName: 'Arjun Krishnan',
      phone: '+91 98401 22190',
      email: 'arjun.krishnan@example.in',
      preferredDate: new Date(nowMs + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      requestLegalPack: true,
      notes: 'Interested in Plot #02 (30 × 50 ft) and checking BIAAPA final release order.',
      status: 'scheduled',
      developerReply: 'Site engineer confirmed for 10:30 AM pickup with original BIAAPA sanction copy.',
      submittedAt: new Date(nowMs - 14 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const shortlists = [
    {
      id: 'sl-seed-1',
      userId: 'user-buyer-arjun',
      projectId: 'plot-green-valley-cbe',
      plotUnitId: 'plot-green-valley-cbe-p-02',
      createdAt: new Date(nowMs - 18 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'sl-seed-2',
      userId: 'user-buyer-arjun',
      projectId: 'plot-nandi-canopy-blr',
      plotUnitId: 'plot-nandi-canopy-blr-p-02',
      createdAt: new Date(nowMs - 15 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const notifications: PlatformNotification[] = [
    {
      id: 'notif-seed-1',
      userId: 'ALL_BUYERS',
      category: 'launch',
      title: 'New Launch Offer Live: Green Valley Estates',
      message:
        'Phase 2 launch pricing at ₹21.5 Lakhs (save ₹2.5L) is now live for the first 5 DTCP-approved plots.',
      projectId: 'plot-green-valley-cbe',
      readByUserIds: [],
      channelsDispatched: ['in_app', 'email_sim'],
      createdAt: new Date(nowMs - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-seed-2',
      userId: 'user-buyer-arjun',
      category: 'booking',
      title: 'Booking Confirmed: Plot #04 at Green Valley Estates',
      message:
        'Your booking PS-BK-4821 is confirmed at the launch price of ₹21.5 Lakhs. Legal dossier is available in Activity.',
      projectId: 'plot-green-valley-cbe',
      plotUnitId: 'plot-green-valley-cbe-p-04',
      readByUserIds: [],
      channelsDispatched: ['in_app', 'email_sim', 'sms_sim'],
      createdAt: new Date(nowMs - 20 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-seed-3',
      userId: 'ALL_ADMINS',
      category: 'approval',
      title: 'Pending Moderation: Mokila Meadow Grids & 1 Launch Campaign',
      message:
        '1 developer project listing and 1 promotional launch campaign require Administrator verification.',
      projectId: 'plot-mokila-meadow-hyd',
      readByUserIds: [],
      channelsDispatched: ['in_app'],
      createdAt: new Date(nowMs - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-seed-1',
      actorId: 'user-admin-vijai',
      actorName: 'Vijai Admin',
      actorRole: 'admin',
      action: 'CAMPAIGN_MODERATED',
      targetType: 'campaign',
      targetId: 'camp-green-valley-launch',
      summary: 'Approved launch campaign "Phase 2 Founding Buyer Launch Offer" (₹24L → ₹21.5L).',
      beforeValue: 'pending',
      afterValue: 'approved',
      createdAt: new Date(nowMs - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'aud-seed-2',
      actorId: 'user-buyer-arjun',
      actorName: 'Arjun Krishnan',
      actorRole: 'buyer',
      action: 'PLOT_BOOKED',
      targetType: 'plot',
      targetId: 'plot-green-valley-cbe-p-04',
      summary: 'Confirmed booking PS-BK-4821 for Plot #04 at Green Valley Estates (₹21.5 Lakhs).',
      beforeValue: 'held',
      afterValue: 'sold',
      createdAt: new Date(nowMs - 20 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'aud-seed-3',
      actorId: 'user-dev-propshell',
      actorName: 'Karthik Subramanian',
      actorRole: 'developer',
      action: 'CAMPAIGN_CREATED',
      targetType: 'campaign',
      targetId: 'camp-sahyadri-pending',
      summary: 'Submitted "Monsoon Terrace Pre-Launch Pricing" for Administrator approval.',
      afterValue: 'pending',
      createdAt: new Date(nowMs - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];

  return {
    version: 1,
    serverTime: nowMs,
    users: makeInitialUsers(nowIso),
    projects,
    plotUnits,
    campaigns,
    bookings,
    enquiries,
    shortlists,
    notifications,
    auditLogs,
  };
}

// Persist singleton across Next.js hot reloads
const globalForStore = globalThis as unknown as {
  __plotscopeState?: PlatformSnapshot;
  __plotscopeLock?: Promise<void>;
};

function loadStateFromDisk(): PlatformSnapshot {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PlatformSnapshot;
      if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.plotUnits)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed
  }
  const initial = createInitialSnapshot();
  saveStateToDisk(initial);
  return initial;
}

function saveStateToDisk(state: PlatformSnapshot) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Ignore disk write failure on read-only environments; memory state still works
  }
}

function getState(): PlatformSnapshot {
  if (!globalForStore.__plotscopeState) {
    globalForStore.__plotscopeState = loadStateFromDisk();
  }
  return globalForStore.__plotscopeState;
}

function recalcProjectAvailability(state: PlatformSnapshot, projectId: string) {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return;
  const units = state.plotUnits.filter((u) => u.projectId === projectId);
  project.totalUnits = units.length;
  project.availableUnits = units.filter((u) => u.status === 'available').length;
  project.availabilityStatus =
    project.availableUnits === 0
      ? 'Sold Out'
      : project.availableUnits <= 3
      ? 'Limited'
      : 'Available';
}

function sweepExpirations(state: PlatformSnapshot): boolean {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let mutated = false;

  // 1. Auto-release expired temporary plot holds (REQ-022, REQ-023)
  for (const unit of state.plotUnits) {
    if (unit.status === 'held' && unit.holdExpiresAt !== null && unit.holdExpiresAt <= nowMs) {
      const prevHolder = unit.heldByUserName || 'Buyer';
      const prevHolderId = unit.heldByUserId;
      unit.status = 'available';
      unit.heldByUserId = null;
      unit.heldByUserName = null;
      unit.holdExpiresAt = null;
      unit.updatedAt = nowIso;
      recalcProjectAvailability(state, unit.projectId);
      state.auditLogs.unshift({
        id: `aud-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
        actorId: 'system',
        actorName: 'PlotScope Lock Timer',
        actorRole: 'system',
        action: 'HOLD_EXPIRED',
        targetType: 'plot',
        targetId: unit.id,
        summary: `Temporary 10-minute hold by ${prevHolder} on Plot #${unit.plotNumber} expired and auto-released.`,
        beforeValue: 'held',
        afterValue: 'available',
        createdAt: nowIso,
      });
      if (prevHolderId) {
        state.notifications.unshift({
          id: `notif-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
          userId: prevHolderId,
          category: 'hold_warning',
          title: `Plot #${unit.plotNumber} Hold Expired`,
          message: `Your 10-minute reservation expired and Plot #${unit.plotNumber} is now available to other buyers.`,
          projectId: unit.projectId,
          plotUnitId: unit.id,
          readByUserIds: [],
          channelsDispatched: ['in_app'],
          createdAt: nowIso,
        });
      }
      mutated = true;
    }
  }

  // 2. Auto-deactivate expired or quota-exhausted launch campaigns (REQ-034)
  for (const camp of state.campaigns) {
    const endMs = new Date(camp.endAt).getTime();
    const shouldBeActive =
      camp.approvalStatus === 'approved' &&
      endMs > nowMs &&
      camp.claimedCount < camp.eligiblePlotQuota;
    if (camp.isActive !== shouldBeActive) {
      camp.isActive = shouldBeActive;
      mutated = true;
    }
  }

  state.serverTime = nowMs;
  if (mutated) {
    state.version += 1;
    saveStateToDisk(state);
  }
  return mutated;
}

async function withMutex<T>(fn: () => T | Promise<T>): Promise<T> {
  const prev = globalForStore.__plotscopeLock ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((res) => {
    release = res;
  });
  globalForStore.__plotscopeLock = prev.then(() => next);
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function getPlatformSnapshot(): Promise<PlatformSnapshot> {
  return withMutex(() => {
    const state = getState();
    sweepExpirations(state);
    return {
      ...state,
      serverTime: Date.now(),
    };
  });
}

function getActiveCampaignForProject(
  state: PlatformSnapshot,
  projectId: string,
  nowMs: number
): LaunchCampaign | null {
  return (
    state.campaigns.find(
      (c) =>
        c.projectId === projectId &&
        c.approvalStatus === 'approved' &&
        c.isActive &&
        new Date(c.startAt).getTime() <= nowMs &&
        new Date(c.endAt).getTime() > nowMs &&
        c.claimedCount < c.eligiblePlotQuota
    ) ?? null
  );
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function pushNotification(
  state: PlatformSnapshot,
  notif: Omit<PlatformNotification, 'id' | 'readByUserIds' | 'createdAt'>
) {
  state.notifications.unshift({
    ...notif,
    id: makeId('notif'),
    readByUserIds: [],
    createdAt: new Date().toISOString(),
  });
  if (state.notifications.length > 150) {
    state.notifications.length = 150;
  }
}

function pushAudit(
  state: PlatformSnapshot,
  entry: Omit<AuditLogEntry, 'id' | 'createdAt'>
) {
  state.auditLogs.unshift({
    ...entry,
    id: makeId('aud'),
    createdAt: new Date().toISOString(),
  });
  if (state.auditLogs.length > 300) {
    state.auditLogs.length = 300;
  }
}

export interface ActionError {
  status: number;
  message: string;
}

export async function executePlatformAction(
  action: string,
  actorId: string,
  payload: Record<string, unknown>
): Promise<{ snapshot: PlatformSnapshot; result?: unknown }> {
  return withMutex(() => {
    const state = getState();
    sweepExpirations(state);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    function fail(status: number, message: string): never {
      throw { status, message } satisfies ActionError;
    }

    // Registration does not require existing actor
    if (action === 'REGISTER_USER') {
      const name = String(payload.name ?? '').trim();
      const email = String(payload.email ?? '').trim().toLowerCase();
      const phone = String(payload.phone ?? '').trim();
      const requestedRole = String(payload.role ?? 'buyer') as UserRole;
      const companyName = String(payload.companyName ?? '').trim();

      if (name.length < 2) fail(400, 'Please enter your full name.');
      if (!email && !phone) fail(400, 'Enter either an email address or mobile number.');
      // Never allow self-registration as admin
      const role: UserRole = requestedRole === 'developer' ? 'developer' : 'buyer';

      const existing = state.users.find(
        (u) => (email && u.email.toLowerCase() === email) || (phone && u.phone === phone)
      );
      if (existing) {
        if (existing.status === 'suspended') {
          fail(403, 'This account is suspended. Contact the administrator.');
        }
        return { snapshot: { ...state, serverTime: Date.now() }, result: { user: existing } };
      }

      const newUser: UserAccount = {
        id: makeId('user'),
        name,
        email: email || `${phone.replace(/\D/g, '')}@mobile.plotscope.in`,
        phone: phone || '+91 90000 00000',
        role,
        companyName: role === 'developer' ? companyName || `${name} Landmarks` : undefined,
        status: 'active',
        consentAcceptedAt: nowIso,
        dataRetentionAgreed: true,
        notificationPrefs: {
          inApp: true,
          browserPush: false,
          emailAlerts: true,
          smsAlerts: true,
        },
        createdAt: nowIso,
      };
      state.users.unshift(newUser);
      state.version += 1;
      saveStateToDisk(state);
      return { snapshot: { ...state, serverTime: Date.now() }, result: { user: newUser } };
    }

    const actor = state.users.find((u) => u.id === actorId);
    if (!actor) fail(401, 'Please sign in to perform this action.');
    if (actor.status === 'suspended') {
      fail(403, 'Your account is currently suspended.');
    }

    let result: unknown = undefined;

    switch (action) {
      case 'UPDATE_USER_PREFS': {
        const prefs = payload.notificationPrefs as Partial<NotificationPrefs> | undefined;
        if (prefs) {
          actor.notificationPrefs = {
            ...actor.notificationPrefs,
            ...prefs,
          };
        }
        if (typeof payload.phone === 'string' && payload.phone.trim()) {
          actor.phone = payload.phone.trim();
        }
        if (typeof payload.dataRetentionAgreed === 'boolean') {
          actor.dataRetentionAgreed = payload.dataRetentionAgreed;
        }
        result = { user: actor };
        break;
      }

      // ATOMIC 10-MINUTE PLOT LOCK (REQ-022, REQ-024, REQ-026, REQ-090)
      case 'HOLD_PLOT': {
        const plotUnitId = String(payload.plotUnitId ?? '');
        const unit = state.plotUnits.find((u) => u.id === plotUnitId);
        if (!unit) fail(404, 'Plot unit not found.');
        const project = state.projects.find((p) => p.id === unit!.projectId);
        if (!project || project.moderationStatus !== 'approved') {
          fail(403, 'This project is not yet approved for booking.');
        }

        if (unit!.status === 'sold') {
          fail(409, `Plot #${unit!.plotNumber} is already sold and cannot be selected.`);
        }
        if (unit!.status === 'blocked') {
          fail(409, `Plot #${unit!.plotNumber} is blocked by the developer.`);
        }
        if (unit!.status === 'held') {
          if (unit!.heldByUserId === actor.id && unit!.holdExpiresAt && unit!.holdExpiresAt > nowMs) {
            result = { unit };
            break;
          }
          fail(
            409,
            `Plot #${unit!.plotNumber} is currently locked by another buyer until ${new Date(
              unit!.holdExpiresAt ?? nowMs
            ).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`
          );
        }

        // Release any other active hold by this user in the same project so one buyer doesn't lock the entire layout
        for (const other of state.plotUnits) {
          if (
            other.projectId === unit!.projectId &&
            other.status === 'held' &&
            other.heldByUserId === actor.id &&
            other.id !== unit!.id
          ) {
            other.status = 'available';
            other.heldByUserId = null;
            other.heldByUserName = null;
            other.holdExpiresAt = null;
            other.updatedAt = nowIso;
          }
        }

        unit!.status = 'held';
        unit!.heldByUserId = actor.id;
        unit!.heldByUserName = actor.name;
        unit!.holdExpiresAt = nowMs + HOLD_DURATION_MS;
        unit!.updatedAt = nowIso;
        recalcProjectAvailability(state, unit!.projectId);

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'PLOT_HOLD',
          targetType: 'plot',
          targetId: unit!.id,
          summary: `${actor.name} locked Plot #${unit!.plotNumber} at ${project!.name} for 10 minutes.`,
          beforeValue: 'available',
          afterValue: 'held',
        });

        result = { unit };
        break;
      }

      case 'RELEASE_HOLD': {
        const plotUnitId = String(payload.plotUnitId ?? '');
        const unit = state.plotUnits.find((u) => u.id === plotUnitId);
        if (!unit) fail(404, 'Plot unit not found.');
        if (unit!.status !== 'held') fail(400, 'Plot is not currently held.');
        if (unit!.heldByUserId !== actor.id && actor.role !== 'admin') {
          fail(403, 'You can only release your own plot hold.');
        }

        const prevHolder = unit!.heldByUserName || 'Buyer';
        unit!.status = 'available';
        unit!.heldByUserId = null;
        unit!.heldByUserName = null;
        unit!.holdExpiresAt = null;
        unit!.updatedAt = nowIso;
        recalcProjectAvailability(state, unit!.projectId);

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: actor.role === 'admin' ? 'HOLD_FORCE_RELEASED' : 'HOLD_RELEASED',
          targetType: 'plot',
          targetId: unit!.id,
          summary: `${actor.name} released hold (held by ${prevHolder}) on Plot #${unit!.plotNumber}.`,
          beforeValue: 'held',
          afterValue: 'available',
        });

        result = { unit };
        break;
      }

      case 'TRIGGER_HOLD_WARNING': {
        const plotUnitId = String(payload.plotUnitId ?? '');
        const unit = state.plotUnits.find((u) => u.id === plotUnitId);
        if (!unit || unit.status !== 'held' || unit.heldByUserId !== actor.id) {
          break;
        }
        const alreadySent = state.notifications.some(
          (n) =>
            n.userId === actor.id &&
            n.category === 'hold_warning' &&
            n.plotUnitId === unit.id &&
            nowMs - new Date(n.createdAt).getTime() < 5 * 60 * 1000
        );
        if (!alreadySent) {
          pushNotification(state, {
            userId: actor.id,
            category: 'hold_warning',
            title: `2 Minutes Left on Plot #${unit.plotNumber} Hold`,
            message: `Confirm your booking for Plot #${unit.plotNumber} before the timer expires and releases the plot.`,
            projectId: unit.projectId,
            plotUnitId: unit.id,
            channelsDispatched: ['in_app', 'sms_sim'],
          });
        }
        break;
      }

      // ATOMIC SIMULATED BOOKING CONFIRMATION (REQ-025, REQ-026, REQ-027)
      case 'CONFIRM_BOOKING': {
        const plotUnitId = String(payload.plotUnitId ?? '');
        const loanAssistance = Boolean(payload.loanAssistance);
        const notes = String(payload.notes ?? '').trim().slice(0, 400);
        const buyerPhone = String(payload.buyerPhone ?? actor.phone).trim();
        const buyerEmail = String(payload.buyerEmail ?? actor.email).trim();

        const unit = state.plotUnits.find((u) => u.id === plotUnitId);
        if (!unit) fail(404, 'Plot unit not found.');
        const project = state.projects.find((p) => p.id === unit!.projectId);
        if (!project) fail(404, 'Project not found.');

        if (unit!.status !== 'held' || unit!.heldByUserId !== actor.id) {
          fail(409, 'Your temporary plot lock is no longer active. Please acquire a fresh lock.');
        }
        if (unit!.holdExpiresAt !== null && unit!.holdExpiresAt <= nowMs) {
          fail(409, 'Your 10-minute plot lock expired. Please re-select the plot if available.');
        }

        // Apply active approved launch campaign discount if eligible
        const activeCampaign = getActiveCampaignForProject(state, project!.id, nowMs);
        let bookedPriceLakhs = unit!.priceLakhs;
        let campaignId: string | null = null;
        let campaignTitle: string | null = null;

        if (activeCampaign) {
          const discountRatio =
            activeCampaign.originalPriceLakhs > 0
              ? activeCampaign.launchPriceLakhs / activeCampaign.originalPriceLakhs
              : 1;
          bookedPriceLakhs = Number((unit!.priceLakhs * discountRatio).toFixed(1));
          campaignId = activeCampaign.id;
          campaignTitle = activeCampaign.title;
          activeCampaign.claimedCount += 1;
          if (activeCampaign.claimedCount >= activeCampaign.eligiblePlotQuota) {
            activeCampaign.isActive = false;
          }
        }

        const confirmationCode = `PS-BK-${Math.floor(1000 + Math.random() * 9000)}`;
        const booking: BookingRecord = {
          id: makeId('bk'),
          confirmationCode,
          projectId: project!.id,
          projectName: project!.name,
          projectLocation: `${project!.locality}, ${project!.city}`,
          plotUnitId: unit!.id,
          plotNumber: unit!.plotNumber,
          dimensionsFt: `${unit!.widthFt} × ${unit!.depthFt} ft`,
          areaSqFt: unit!.areaSqFt,
          facing: unit!.facing,
          buyerId: actor.id,
          buyerName: actor.name,
          buyerEmail,
          buyerPhone,
          developerId: project!.developerId,
          bookedPriceLakhs,
          originalPriceLakhs: unit!.priceLakhs,
          campaignId,
          campaignTitle,
          loanAssistance,
          notes,
          status: 'confirmed',
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        unit!.status = 'sold';
        unit!.heldByUserId = null;
        unit!.heldByUserName = null;
        unit!.holdExpiresAt = null;
        unit!.bookedByUserId = actor.id;
        unit!.bookedByUserName = actor.name;
        unit!.bookingId = booking.id;
        unit!.updatedAt = nowIso;

        state.bookings.unshift(booking);
        recalcProjectAvailability(state, project!.id);

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'PLOT_BOOKED',
          targetType: 'booking',
          targetId: booking.id,
          summary: `${actor.name} confirmed booking ${confirmationCode} for Plot #${unit!.plotNumber} at ${project!.name} (₹${bookedPriceLakhs}L).`,
          beforeValue: 'held',
          afterValue: 'sold',
        });

        // Notify Buyer (REQ-082)
        pushNotification(state, {
          userId: actor.id,
          category: 'booking',
          title: `Booking Confirmed: Plot #${unit!.plotNumber} (${confirmationCode})`,
          message: `Your booking for Plot #${unit!.plotNumber} at ${project!.name} is confirmed at ₹${bookedPriceLakhs} Lakhs.`,
          projectId: project!.id,
          plotUnitId: unit!.id,
          channelsDispatched: ['in_app', 'email_sim', 'sms_sim'],
        });

        // Notify Developer (REQ-083)
        pushNotification(state, {
          userId: project!.developerId,
          category: 'booking',
          title: `New Plot Booking: Plot #${unit!.plotNumber} at ${project!.name}`,
          message: `${actor.name} (${buyerPhone}) confirmed Plot #${unit!.plotNumber} (${confirmationCode}) for ₹${bookedPriceLakhs} Lakhs.`,
          projectId: project!.id,
          plotUnitId: unit!.id,
          channelsDispatched: ['in_app', 'email_sim'],
        });

        // Notify other buyers who shortlisted this specific plot (REQ-084)
        const watchers = state.shortlists.filter(
          (s) => s.plotUnitId === unit!.id && s.userId !== actor.id
        );
        for (const watcher of watchers) {
          pushNotification(state, {
            userId: watcher.userId,
            category: 'shortlist_update',
            title: `Shortlisted Plot #${unit!.plotNumber} Marked Sold`,
            message: `Plot #${unit!.plotNumber} at ${project!.name} was just booked. Explore other available plots in this layout.`,
            projectId: project!.id,
            plotUnitId: unit!.id,
            channelsDispatched: ['in_app'],
          });
        }

        result = { booking, unit };
        break;
      }

      case 'TOGGLE_SHORTLIST': {
        const projectId = String(payload.projectId ?? '');
        const plotUnitId = payload.plotUnitId ? String(payload.plotUnitId) : null;
        if (!projectId) fail(400, 'Project ID is required.');

        const idx = state.shortlists.findIndex(
          (s) =>
            s.userId === actor.id &&
            s.projectId === projectId &&
            (s.plotUnitId ?? null) === plotUnitId
        );
        let saved = false;
        if (idx >= 0) {
          state.shortlists.splice(idx, 1);
          saved = false;
        } else {
          state.shortlists.unshift({
            id: makeId('sl'),
            userId: actor.id,
            projectId,
            plotUnitId,
            createdAt: nowIso,
          });
          saved = true;
        }
        result = { saved };
        break;
      }

      case 'SUBMIT_ENQUIRY': {
        const projectId = String(payload.projectId ?? '');
        const plotUnitId = payload.plotUnitId ? String(payload.plotUnitId) : null;
        const type = payload.type === 'enquiry' ? 'enquiry' : 'site_visit';
        const fullName = String(payload.fullName ?? actor.name).trim();
        const phone = String(payload.phone ?? actor.phone).trim();
        const email = String(payload.email ?? actor.email).trim();
        const preferredDate = String(payload.preferredDate ?? '').trim();
        const requestLegalPack = Boolean(payload.requestLegalPack);
        const notes = String(payload.notes ?? '').trim().slice(0, 500);

        const project = state.projects.find((p) => p.id === projectId);
        if (!project) fail(404, 'Selected project not found.');
        const unit = plotUnitId
          ? state.plotUnits.find((u) => u.id === plotUnitId)
          : undefined;

        const record: InquiryRecord = {
          id: makeId('enq'),
          referenceCode: `PS-${Math.floor(1000 + Math.random() * 9000)}`,
          plotId: project!.id,
          plotUnitId: unit?.id ?? null,
          plotUnitNumber: unit?.plotNumber ?? null,
          plotName: project!.name,
          plotLocation: `${project!.locality}, ${project!.city}`,
          buyerId: actor.id,
          developerId: project!.developerId,
          type,
          fullName,
          phone,
          email,
          preferredDate,
          requestLegalPack,
          notes,
          status: 'new',
          submittedAt: nowIso,
        };
        state.enquiries.unshift(record);

        pushNotification(state, {
          userId: project!.developerId,
          category: 'enquiry',
          title: `New ${type === 'site_visit' ? 'Site Visit' : 'Plot Enquiry'}: ${project!.name}`,
          message: `${fullName} (${phone}) inquired${
            unit ? ` about Plot #${unit.plotNumber}` : ''
          }${preferredDate ? ` for ${preferredDate}` : ''}.`,
          projectId: project!.id,
          plotUnitId: unit?.id,
          channelsDispatched: ['in_app', 'email_sim'],
        });

        result = { enquiry: record };
        break;
      }

      case 'MARK_NOTIFICATIONS_READ': {
        const notificationId = payload.notificationId ? String(payload.notificationId) : null;
        for (const n of state.notifications) {
          if (notificationId && n.id !== notificationId) continue;
          if (!n.readByUserIds.includes(actor.id)) {
            n.readByUserIds.push(actor.id);
          }
        }
        break;
      }

      // ================= DEVELOPER / PLOT OWNER ACTIONS (REQ-059 – REQ-069) =================
      case 'CREATE_PROJECT': {
        if (actor.role !== 'developer' && actor.role !== 'admin') {
          fail(403, 'Only Plot Owners / Developers or Admins can create projects.');
        }
        const name = String(payload.name ?? '').trim();
        const locality = String(payload.locality ?? '').trim();
        const city = String(payload.city ?? '').trim();
        const stateName = String(payload.state ?? 'Tamil Nadu').trim();
        const category = (payload.category as PlotCategory) || 'Gated Community';
        const areaSqFt = Math.max(400, Number(payload.areaSqFt ?? 1200));
        const widthFt = Math.max(20, Number(payload.widthFt ?? 30));
        const depthFt = Math.max(20, Number(payload.depthFt ?? 40));
        const priceLakhs = Math.max(5, Number(payload.priceLakhs ?? 28));
        const roadWidthFt = Math.max(24, Number(payload.roadWidthFt ?? 40));
        const primaryApproval = (payload.primaryApproval as ApprovalAuthority) || 'DTCP';
        const approvalNumber = String(payload.approvalNumber ?? 'DTCP/2026/PENDING').trim();
        const reraId = String(payload.reraId ?? 'RERA/2026/PENDING').trim();
        const surveyNumber = String(payload.surveyNumber ?? 'S.F. No. 101/2A').trim();
        const imageKey = String(payload.imageKey ?? 'gated-coimbatore');
        const lat = Number(payload.lat ?? 11.05);
        const lng = Number(payload.lng ?? 77.0);
        const initialPlotCount = Math.min(20, Math.max(4, Number(payload.initialPlotCount ?? 8)));

        if (name.length < 3 || !locality || !city) {
          fail(400, 'Project name, locality, and city are required.');
        }

        const projectId = makeId('proj');
        const pricePerSqFt = Math.round((priceLakhs * 100000) / areaSqFt);
        const moderationStatus: ProjectModerationStatus =
          actor.role === 'admin' ? 'approved' : 'pending_review';

        const newProject: PlotListing = {
          id: projectId,
          slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36),
          developerId: actor.id,
          name,
          developer: actor.companyName || actor.name,
          locality,
          city,
          state: stateName,
          category,
          coordinates: { lat, lng },
          imageKey,
          imageAlt: `Aerial view of ${name} in ${locality}, ${city}`,
          areaSqFt,
          dimensionsFt: `${widthFt} × ${depthFt} ft`,
          facing: 'East',
          roadWidthFt,
          priceLakhs,
          pricePerSqFt,
          primaryApproval,
          approvalNumber,
          reraId,
          verificationStatus: actor.role === 'admin' ? 'Verified' : 'Under Review',
          moderationStatus,
          availabilityStatus: 'Available',
          availableUnits: initialPlotCount,
          totalUnits: initialPlotCount,
          possessionTimeline: String(payload.possessionTimeline ?? 'Immediate Registration'),
          surveyNumber,
          pattaStatus: String(payload.pattaStatus ?? 'Individual Patta Ready'),
          approvedBanks: ['SBI', 'HDFC Bank'],
          landmarks: [
            `2.0 km to ${locality} Main Junction`,
            `6.5 km to ${city} Arterial Ring Road`,
          ],
          nearbyAmenities: [
            { name: `${locality} Arterial Road`, category: 'Road / Highway', distanceKm: 1.5 },
            { name: `${city} Business Corridor`, category: 'IT / Commercial', distanceKm: 6.5 },
          ],
          amenities: [
            `${roadWidthFt} ft Blacktop Roads`,
            'Underground Power & Water',
            'Compound Wall & Security Gate',
          ],
          legalDocuments: [
            {
              id: makeId('doc'),
              title: `${primaryApproval} Layout Sanction Plan`,
              status: actor.role === 'admin' ? 'Verified' : 'Pending',
              referenceCode: approvalNumber,
              verifiedDate: 'Submitted Today',
              summary: 'Uploaded by developer for Administrator verification.',
            },
            {
              id: makeId('doc'),
              title: 'RERA Project Registration',
              status: actor.role === 'admin' ? 'Verified' : 'Pending',
              referenceCode: reraId,
              verifiedDate: 'Submitted Today',
              summary: 'Submitted RERA certificate awaiting verification.',
            },
          ],
          historicalSatelliteYear: '2016',
          currentSatelliteYear: '2026',
          isIllustrative: false,
          createdAt: nowIso,
        };

        state.projects.unshift(newProject);

        // Generate starter plot units
        const northCount = Math.ceil(initialPlotCount / 2);
        const southCount = initialPlotCount - northCount;
        let num = 1;
        for (let c = 0; c < northCount; c++) {
          const isCorner = c === 0 || c === northCount - 1;
          const uArea = widthFt * depthFt;
          state.plotUnits.push({
            id: `${projectId}-p-${String(num).padStart(2, '0')}`,
            projectId,
            developerId: actor.id,
            plotNumber: String(num).padStart(2, '0'),
            row: 'north',
            colIndex: c,
            widthFt,
            depthFt,
            areaSqFt: uArea,
            facing: isCorner ? 'South-East Corner' : 'East',
            roadWidthFt,
            isCorner,
            status: 'available',
            priceLakhs,
            pricePerSqFt,
            subdivisionCode: `${surveyNumber} / P-${String(num).padStart(2, '0')}`,
            boundariesFt: { north: widthFt, south: widthFt, east: depthFt, west: depthFt },
            heldByUserId: null,
            heldByUserName: null,
            holdExpiresAt: null,
            bookedByUserId: null,
            bookedByUserName: null,
            bookingId: null,
            updatedAt: nowIso,
          });
          num++;
        }
        for (let c = 0; c < southCount; c++) {
          const isCorner = c === 0 || c === southCount - 1;
          const uArea = widthFt * depthFt;
          state.plotUnits.push({
            id: `${projectId}-p-${String(num).padStart(2, '0')}`,
            projectId,
            developerId: actor.id,
            plotNumber: String(num).padStart(2, '0'),
            row: 'south',
            colIndex: c,
            widthFt,
            depthFt,
            areaSqFt: uArea,
            facing: isCorner ? 'North-East Corner' : 'North',
            roadWidthFt,
            isCorner,
            status: 'available',
            priceLakhs,
            pricePerSqFt,
            subdivisionCode: `${surveyNumber} / P-${String(num).padStart(2, '0')}`,
            boundariesFt: { north: widthFt, south: widthFt, east: depthFt, west: depthFt },
            heldByUserId: null,
            heldByUserName: null,
            holdExpiresAt: null,
            bookedByUserId: null,
            bookedByUserName: null,
            bookingId: null,
            updatedAt: nowIso,
          });
          num++;
        }

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'PROJECT_CREATED',
          targetType: 'project',
          targetId: projectId,
          summary: `${actor.name} created project "${name}" (${city}) with ${initialPlotCount} plots (${moderationStatus}).`,
          afterValue: moderationStatus,
        });

        if (moderationStatus === 'pending_review') {
          pushNotification(state, {
            userId: 'ALL_ADMINS',
            category: 'approval',
            title: `New Project Submitted: ${name}`,
            message: `${actor.companyName || actor.name} submitted "${name}" in ${locality}, ${city} for approval.`,
            projectId,
            channelsDispatched: ['in_app'],
          });
        }

        result = { project: newProject };
        break;
      }

      case 'ADD_LEGAL_DOC': {
        if (actor.role !== 'developer' && actor.role !== 'admin') {
          fail(403, 'Only developers or admins can upload legal documents.');
        }
        const projectId = String(payload.projectId ?? '');
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) fail(404, 'Project not found.');
        if (actor.role === 'developer' && project!.developerId !== actor.id) {
          fail(403, 'You can only upload documents to your own projects.');
        }
        const title = String(payload.title ?? '').trim();
        const referenceCode = String(payload.referenceCode ?? '').trim();
        const summary = String(payload.summary ?? '').trim();
        if (!title || !referenceCode) fail(400, 'Document title and reference code are required.');

        const doc = {
          id: makeId('doc'),
          title,
          referenceCode,
          summary: summary || 'Submitted by developer for legal compliance verification.',
          status: (actor.role === 'admin' ? 'Verified' : 'Pending') as LegalDocStatus,
          verifiedDate: actor.role === 'admin' ? 'Verified Today' : 'Pending Review',
          documentUrl: payload.documentUrl ? String(payload.documentUrl) : undefined,
        };
        project!.legalDocuments.push(doc);

        pushNotification(state, {
          userId: 'ALL_ADMINS',
          category: 'approval',
          title: `Legal Document Submitted: ${project!.name}`,
          message: `"${title}" (${referenceCode}) uploaded for verification.`,
          projectId: project!.id,
          channelsDispatched: ['in_app'],
        });

        result = { document: doc };
        break;
      }

      case 'UPDATE_PLOT_UNIT': {
        if (actor.role !== 'developer' && actor.role !== 'admin') {
          fail(403, 'Only developers or admins can update plot pricing or status.');
        }
        const plotUnitId = String(payload.plotUnitId ?? '');
        const unit = state.plotUnits.find((u) => u.id === plotUnitId);
        if (!unit) fail(404, 'Plot unit not found.');
        if (actor.role === 'developer' && unit!.developerId !== actor.id) {
          fail(403, 'You can only manage plots inside your own projects.');
        }

        const prevStatus = unit!.status;
        const prevPrice = unit!.priceLakhs;

        if (typeof payload.priceLakhs === 'number' && payload.priceLakhs > 0) {
          unit!.priceLakhs = Number(payload.priceLakhs.toFixed(1));
          unit!.pricePerSqFt = Math.round((unit!.priceLakhs * 100000) / unit!.areaSqFt);
          if (unit!.priceLakhs !== prevPrice) {
            pushAudit(state, {
              actorId: actor.id,
              actorName: actor.name,
              actorRole: actor.role,
              action: 'PRICE_UPDATED',
              targetType: 'plot',
              targetId: unit!.id,
              summary: `Updated Plot #${unit!.plotNumber} price from ₹${prevPrice}L to ₹${unit!.priceLakhs}L.`,
              beforeValue: `₹${prevPrice}L`,
              afterValue: `₹${unit!.priceLakhs}L`,
            });
          }
        }

        if (payload.status && ['available', 'blocked', 'sold'].includes(String(payload.status))) {
          const nextStatus = String(payload.status) as ParcelStatus;
          if (nextStatus !== prevStatus) {
            unit!.status = nextStatus;
            if (nextStatus !== 'held') {
              unit!.heldByUserId = null;
              unit!.heldByUserName = null;
              unit!.holdExpiresAt = null;
            }
            recalcProjectAvailability(state, unit!.projectId);
            pushAudit(state, {
              actorId: actor.id,
              actorName: actor.name,
              actorRole: actor.role,
              action: 'PLOT_STATUS_UPDATED',
              targetType: 'plot',
              targetId: unit!.id,
              summary: `Changed Plot #${unit!.plotNumber} status from ${prevStatus} to ${nextStatus}.`,
              beforeValue: prevStatus,
              afterValue: nextStatus,
            });

            // Notify shortlisted buyers on status change (REQ-084)
            const watchers = state.shortlists.filter((s) => s.plotUnitId === unit!.id);
            const project = state.projects.find((p) => p.id === unit!.projectId);
            for (const watcher of watchers) {
              pushNotification(state, {
                userId: watcher.userId,
                category: 'shortlist_update',
                title: `Shortlisted Plot #${unit!.plotNumber} Status Changed`,
                message: `Plot #${unit!.plotNumber} at ${project?.name ?? 'project'} is now ${nextStatus.toUpperCase()}.`,
                projectId: unit!.projectId,
                plotUnitId: unit!.id,
                channelsDispatched: ['in_app'],
              });
            }
          }
        }

        unit!.updatedAt = nowIso;
        result = { unit };
        break;
      }

      case 'BULK_UPLOAD_PLOTS': {
        if (actor.role !== 'developer' && actor.role !== 'admin') {
          fail(403, 'Only developers or admins can upload plot inventory.');
        }
        const projectId = String(payload.projectId ?? '');
        const rows = Array.isArray(payload.rows)
          ? (payload.rows as Array<Record<string, unknown>>)
          : [];
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) fail(404, 'Project not found.');
        if (actor.role === 'developer' && project!.developerId !== actor.id) {
          fail(403, 'You can only upload inventory for your own projects.');
        }
        if (rows.length === 0 || rows.length > 50) {
          fail(400, 'Provide between 1 and 50 valid plot rows.');
        }

        const existingUnits = state.plotUnits.filter((u) => u.projectId === projectId);
        let added = 0;
        let updated = 0;

        for (const row of rows) {
          const plotNumber = String(row.plotNumber ?? '').trim().padStart(2, '0');
          const widthFt = Math.max(15, Math.min(200, Number(row.widthFt ?? 30)));
          const depthFt = Math.max(15, Math.min(200, Number(row.depthFt ?? 40)));
          const areaSqFt = widthFt * depthFt;
          const priceLakhs = Math.max(1, Number(row.priceLakhs ?? project!.priceLakhs));
          const facing = (String(row.facing ?? 'East') as FacingDirection) || 'East';
          const statusRaw = String(row.status ?? 'available').toLowerCase();
          const status: ParcelStatus =
            statusRaw === 'sold' || statusRaw === 'blocked' ? statusRaw : 'available';

          const existing = existingUnits.find((u) => u.plotNumber === plotNumber);
          if (existing) {
            existing.widthFt = widthFt;
            existing.depthFt = depthFt;
            existing.areaSqFt = areaSqFt;
            existing.priceLakhs = Number(priceLakhs.toFixed(1));
            existing.pricePerSqFt = Math.round((priceLakhs * 100000) / areaSqFt);
            existing.facing = facing;
            if (existing.status !== 'held') existing.status = status;
            existing.boundariesFt = { north: widthFt, south: widthFt, east: depthFt, west: depthFt };
            existing.updatedAt = nowIso;
            updated++;
          } else {
            const northUnits = state.plotUnits.filter(
              (u) => u.projectId === projectId && u.row === 'north'
            );
            const southUnits = state.plotUnits.filter(
              (u) => u.projectId === projectId && u.row === 'south'
            );
            const targetRow: 'north' | 'south' =
              northUnits.length <= southUnits.length ? 'north' : 'south';
            const colIndex = targetRow === 'north' ? northUnits.length : southUnits.length;

            const newUnit: PlotUnit = {
              id: `${projectId}-p-${plotNumber}-${Math.random().toString(36).slice(2, 5)}`,
              projectId,
              developerId: project!.developerId,
              plotNumber,
              row: targetRow,
              colIndex,
              widthFt,
              depthFt,
              areaSqFt,
              facing,
              roadWidthFt: project!.roadWidthFt,
              isCorner: facing.includes('Corner'),
              status,
              priceLakhs: Number(priceLakhs.toFixed(1)),
              pricePerSqFt: Math.round((priceLakhs * 100000) / areaSqFt),
              subdivisionCode: `${project!.surveyNumber.split('&')[0].trim()} / P-${plotNumber}`,
              boundariesFt: { north: widthFt, south: widthFt, east: depthFt, west: depthFt },
              heldByUserId: null,
              heldByUserName: null,
              holdExpiresAt: null,
              bookedByUserId: null,
              bookedByUserName: null,
              bookingId: null,
              updatedAt: nowIso,
            };
            state.plotUnits.push(newUnit);
            added++;
          }
        }

        recalcProjectAvailability(state, projectId);
        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'PLOTS_BULK_UPLOADED',
          targetType: 'project',
          targetId: projectId,
          summary: `Bulk uploaded ${rows.length} plot records for ${project!.name} (${added} added, ${updated} updated).`,
        });

        result = { added, updated };
        break;
      }

      case 'CREATE_CAMPAIGN': {
        if (actor.role !== 'developer' && actor.role !== 'admin') {
          fail(403, 'Only developers or admins can create promotional launch campaigns.');
        }
        const projectId = String(payload.projectId ?? '');
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) fail(404, 'Project not found.');
        if (actor.role === 'developer' && project!.developerId !== actor.id) {
          fail(403, 'You can only create campaigns for your own projects.');
        }

        const title = String(payload.title ?? '').trim();
        const tagline = String(payload.tagline ?? '').trim();
        const bannerHighlight = String(payload.bannerHighlight ?? 'Limited Launch Quota').trim();
        const originalPriceLakhs = Number(payload.originalPriceLakhs ?? project!.priceLakhs);
        const launchPriceLakhs = Number(payload.launchPriceLakhs ?? 0);
        const durationDays = Math.max(1, Math.min(60, Number(payload.durationDays ?? 7)));
        const eligiblePlotQuota = Math.max(1, Math.min(50, Number(payload.eligiblePlotQuota ?? 5)));

        if (!title || launchPriceLakhs <= 0 || launchPriceLakhs >= originalPriceLakhs) {
          fail(400, 'Campaign title and a launch price lower than the original price are required.');
        }

        const discountPercent = Number(
          (((originalPriceLakhs - launchPriceLakhs) / originalPriceLakhs) * 100).toFixed(1)
        );
        const approvalStatus: CampaignApprovalStatus =
          actor.role === 'admin' ? 'approved' : 'pending';

        const camp: LaunchCampaign = {
          id: makeId('camp'),
          projectId: project!.id,
          developerId: project!.developerId,
          title,
          tagline: tagline || `Special launch pricing on verified plots at ${project!.name}.`,
          bannerHighlight,
          originalPriceLakhs,
          launchPriceLakhs,
          discountPercent,
          startAt: nowIso,
          endAt: new Date(nowMs + durationDays * 24 * 60 * 60 * 1000).toISOString(),
          eligiblePlotQuota,
          claimedCount: 0,
          approvalStatus,
          isActive: approvalStatus === 'approved',
          createdAt: nowIso,
        };

        state.campaigns.unshift(camp);
        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'CAMPAIGN_CREATED',
          targetType: 'campaign',
          targetId: camp.id,
          summary: `${actor.name} created launch campaign "${title}" (₹${originalPriceLakhs}L → ₹${launchPriceLakhs}L) — ${approvalStatus}.`,
          afterValue: approvalStatus,
        });

        if (approvalStatus === 'pending') {
          pushNotification(state, {
            userId: 'ALL_ADMINS',
            category: 'approval',
            title: `Campaign Approval Needed: ${title}`,
            message: `${project!.developer} requested launch pricing (₹${launchPriceLakhs}L) on ${project!.name}.`,
            projectId: project!.id,
            channelsDispatched: ['in_app'],
          });
        }

        result = { campaign: camp };
        break;
      }

      case 'RESPOND_ENQUIRY': {
        if (actor.role !== 'developer' && actor.role !== 'admin') {
          fail(403, 'Only developers or admins can update enquiry status.');
        }
        const enquiryId = String(payload.enquiryId ?? '');
        const status = String(payload.status ?? 'contacted') as EnquiryStatus;
        const developerReply = String(payload.developerReply ?? '').trim();
        const enq = state.enquiries.find((e) => e.id === enquiryId);
        if (!enq) fail(404, 'Enquiry not found.');
        if (actor.role === 'developer' && enq!.developerId !== actor.id) {
          fail(403, 'You can only update enquiries for your projects.');
        }

        enq!.status = status;
        if (developerReply) enq!.developerReply = developerReply;

        pushNotification(state, {
          userId: enq!.buyerId,
          category: 'enquiry',
          title: `Update on ${enq!.plotName} (${enq!.referenceCode})`,
          message:
            developerReply ||
            `Your inquiry status has been updated to ${status.toUpperCase()}.`,
          projectId: enq!.plotId,
          channelsDispatched: ['in_app', 'email_sim'],
        });

        result = { enquiry: enq };
        break;
      }

      // ================= ADMINISTRATOR CONSOLE ACTIONS (REQ-070 – REQ-078) =================
      case 'MODERATE_PROJECT': {
        if (actor.role !== 'admin') fail(403, 'Administrator privileges required.');
        const projectId = String(payload.projectId ?? '');
        const decision = String(payload.decision ?? 'approved') as ProjectModerationStatus;
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) fail(404, 'Project not found.');
        const prev = project!.moderationStatus;
        project!.moderationStatus = decision;
        if (decision === 'approved') {
          const allVerified = project!.legalDocuments.every((d) => d.status === 'Verified');
          project!.verificationStatus = allVerified ? 'Verified' : 'Under Review';
        }

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: 'admin',
          action: 'PROJECT_MODERATED',
          targetType: 'project',
          targetId: project!.id,
          summary: `Administrator marked project "${project!.name}" as ${decision}.`,
          beforeValue: prev,
          afterValue: decision,
        });

        pushNotification(state, {
          userId: project!.developerId,
          category: 'approval',
          title: `Project ${decision === 'approved' ? 'Approved' : 'Updated'}: ${project!.name}`,
          message:
            decision === 'approved'
              ? `"${project!.name}" is now live on the PlotScope buyer marketplace.`
              : `"${project!.name}" requires updates before publication.`,
          projectId: project!.id,
          channelsDispatched: ['in_app', 'email_sim'],
        });

        if (decision === 'approved') {
          pushNotification(state, {
            userId: 'ALL_BUYERS',
            category: 'launch',
            title: `New Verified Project Live: ${project!.name}`,
            message: `Explore ${project!.availableUnits} land plots in ${project!.locality}, ${project!.city} starting at ₹${project!.priceLakhs} Lakhs.`,
            projectId: project!.id,
            channelsDispatched: ['in_app'],
          });
        }

        result = { project };
        break;
      }

      case 'VERIFY_LEGAL_DOC': {
        if (actor.role !== 'admin') fail(403, 'Administrator privileges required.');
        const projectId = String(payload.projectId ?? '');
        const docId = String(payload.docId ?? '');
        const nextStatus = String(payload.status ?? 'Verified') as LegalDocStatus;
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) fail(404, 'Project not found.');
        const doc = project!.legalDocuments.find((d) => d.id === docId);
        if (!doc) fail(404, 'Legal document not found.');

        const prev = doc!.status;
        doc!.status = nextStatus;
        doc!.verifiedDate = new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });

        const allVerified = project!.legalDocuments.every((d) => d.status === 'Verified');
        project!.verificationStatus = allVerified ? 'Verified' : 'Under Review';

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: 'admin',
          action: 'DOC_VERIFIED',
          targetType: 'document',
          targetId: `${project!.id}:${doc!.id}`,
          summary: `Marked "${doc!.title}" on ${project!.name} as ${nextStatus}.`,
          beforeValue: prev,
          afterValue: nextStatus,
        });

        result = { project };
        break;
      }

      case 'MODERATE_CAMPAIGN': {
        if (actor.role !== 'admin') fail(403, 'Administrator privileges required.');
        const campaignId = String(payload.campaignId ?? '');
        const decision = String(payload.decision ?? 'approved') as CampaignApprovalStatus;
        const camp = state.campaigns.find((c) => c.id === campaignId);
        if (!camp) fail(404, 'Campaign not found.');
        const project = state.projects.find((p) => p.id === camp!.projectId);

        const prev = camp!.approvalStatus;
        camp!.approvalStatus = decision;
        camp!.isActive =
          decision === 'approved' &&
          new Date(camp!.endAt).getTime() > nowMs &&
          camp!.claimedCount < camp!.eligiblePlotQuota;

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: 'admin',
          action: 'CAMPAIGN_MODERATED',
          targetType: 'campaign',
          targetId: camp!.id,
          summary: `Administrator ${decision} launch campaign "${camp!.title}" for ${project?.name ?? camp!.projectId}.`,
          beforeValue: prev,
          afterValue: decision,
        });

        if (decision === 'approved' && project) {
          pushNotification(state, {
            userId: 'ALL_BUYERS',
            category: 'offer',
            title: `Launch Price Alert: ${camp!.title}`,
            message: `${project.name} plots now start at ₹${camp!.launchPriceLakhs} Lakhs (was ₹${camp!.originalPriceLakhs}L) for ${camp!.eligiblePlotQuota} eligible plots.`,
            projectId: project.id,
            channelsDispatched: ['in_app', 'email_sim'],
          });
        }

        pushNotification(state, {
          userId: camp!.developerId,
          category: 'approval',
          title: `Campaign ${decision.toUpperCase()}: ${camp!.title}`,
          message: `Administrator marked your promotional campaign as ${decision}.`,
          projectId: camp!.projectId,
          channelsDispatched: ['in_app'],
        });

        result = { campaign: camp };
        break;
      }

      case 'ADMIN_CANCEL_BOOKING': {
        if (actor.role !== 'admin') fail(403, 'Administrator privileges required.');
        const bookingId = String(payload.bookingId ?? '');
        const reason = String(payload.reason ?? 'Resolved by Administrator').trim();
        const booking = state.bookings.find((b) => b.id === bookingId);
        if (!booking) fail(404, 'Booking not found.');

        booking!.status = 'cancelled';
        booking!.updatedAt = nowIso;
        booking!.notes = `${booking!.notes ? booking!.notes + ' | ' : ''}Admin: ${reason}`;

        const unit = state.plotUnits.find((u) => u.id === booking!.plotUnitId);
        if (unit) {
          unit.status = 'available';
          unit.bookedByUserId = null;
          unit.bookedByUserName = null;
          unit.bookingId = null;
          unit.updatedAt = nowIso;
          recalcProjectAvailability(state, unit.projectId);
        }

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: 'admin',
          action: 'BOOKING_CANCELLED',
          targetType: 'booking',
          targetId: booking!.id,
          summary: `Cancelled booking ${booking!.confirmationCode} for Plot #${booking!.plotNumber} (${reason}) and returned plot to Available.`,
          beforeValue: 'confirmed',
          afterValue: 'cancelled',
        });

        pushNotification(state, {
          userId: booking!.buyerId,
          category: 'booking',
          title: `Booking Cancelled: ${booking!.confirmationCode}`,
          message: `Your booking for Plot #${booking!.plotNumber} at ${booking!.projectName} was cancelled (${reason}).`,
          projectId: booking!.projectId,
          channelsDispatched: ['in_app', 'email_sim'],
        });

        result = { booking };
        break;
      }

      case 'ADMIN_UPDATE_USER': {
        if (actor.role !== 'admin') fail(403, 'Administrator privileges required.');
        const targetUserId = String(payload.userId ?? '');
        const target = state.users.find((u) => u.id === targetUserId);
        if (!target) fail(404, 'User not found.');
        if (target!.id === actor.id && payload.status === 'suspended') {
          fail(400, 'You cannot suspend your own administrator account.');
        }

        const prevSummary = `${target!.role}/${target!.status}`;
        if (payload.role && ['buyer', 'developer', 'admin'].includes(String(payload.role))) {
          target!.role = String(payload.role) as UserRole;
        }
        if (payload.status && ['active', 'suspended'].includes(String(payload.status))) {
          target!.status = String(payload.status) as 'active' | 'suspended';
        }

        pushAudit(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: 'admin',
          action: 'USER_ROLE_UPDATED',
          targetType: 'user',
          targetId: target!.id,
          summary: `Updated user ${target!.name} (${target!.email}) from ${prevSummary} to ${target!.role}/${target!.status}.`,
          beforeValue: prevSummary,
          afterValue: `${target!.role}/${target!.status}`,
        });

        result = { user: target };
        break;
      }

      default:
        fail(400, `Unsupported action: ${action}`);
    }

    state.version += 1;
    state.serverTime = Date.now();
    saveStateToDisk(state);

    return {
      snapshot: { ...state, serverTime: Date.now() },
      result,
    };
  });
}
