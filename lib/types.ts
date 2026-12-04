import type { StaticImageData } from 'next/image';

export type UserRole = 'buyer' | 'developer' | 'admin';

export type PlotCategory = 'Gated Community' | 'Residential' | 'Commercial';

export type ApprovalAuthority = 'DTCP' | 'RERA' | 'CMDA' | 'BMRDA' | 'HMDA';

export type AvailabilityStatus = 'Available' | 'Limited' | 'Sold Out';

export type VerificationStatus = 'Verified' | 'Under Review';

export type LegalDocStatus = 'Verified' | 'In Progress' | 'Pending' | 'Rejected';

export type ProjectModerationStatus = 'approved' | 'pending_review' | 'rejected';

export type ParcelStatus = 'available' | 'held' | 'sold' | 'blocked';

export type FacingDirection =
  | 'East'
  | 'North'
  | 'West'
  | 'South'
  | 'North-East Corner'
  | 'South-East Corner';

export interface NotificationPrefs {
  inApp: boolean;
  browserPush: boolean;
  emailAlerts: boolean;
  smsAlerts: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  companyName?: string;
  status: 'active' | 'suspended';
  consentAcceptedAt: string;
  dataRetentionAgreed: boolean;
  notificationPrefs: NotificationPrefs;
  createdAt: string;
}

export interface LegalDocument {
  id: string;
  title: string;
  status: LegalDocStatus;
  referenceCode: string;
  verifiedDate: string;
  summary: string;
  documentUrl?: string;
}

export interface NearbyAmenity {
  name: string;
  category: 'Road / Highway' | 'Transit' | 'IT / Commercial' | 'School / Hospital' | 'Landmark';
  distanceKm: number;
}

export interface PlotListing {
  id: string;
  slug: string;
  developerId: string;
  name: string;
  developer: string;
  locality: string;
  city: string;
  state: string;
  category: PlotCategory;
  coordinates: {
    lat: number;
    lng: number;
  };
  image?: StaticImageData;
  imageUrl?: string;
  imageKey: string;
  imageAlt: string;
  areaSqFt: number;
  dimensionsFt: string;
  facing: FacingDirection;
  roadWidthFt: number;
  priceLakhs: number;
  pricePerSqFt: number;
  primaryApproval: ApprovalAuthority;
  approvalNumber: string;
  reraId: string;
  verificationStatus: VerificationStatus;
  moderationStatus: ProjectModerationStatus;
  availabilityStatus: AvailabilityStatus;
  availableUnits: number;
  totalUnits: number;
  possessionTimeline: string;
  surveyNumber: string;
  pattaStatus: string;
  approvedBanks: string[];
  landmarks: string[];
  nearbyAmenities: NearbyAmenity[];
  amenities: string[];
  legalDocuments: LegalDocument[];
  historicalSatelliteYear: string;
  currentSatelliteYear: string;
  isIllustrative: boolean;
  createdAt: string;
}

export interface PlotUnit {
  id: string;
  projectId: string;
  developerId: string;
  plotNumber: string;
  row: 'north' | 'south';
  colIndex: number;
  widthFt: number;
  depthFt: number;
  areaSqFt: number;
  facing: FacingDirection;
  roadWidthFt: number;
  isCorner: boolean;
  status: ParcelStatus;
  priceLakhs: number;
  pricePerSqFt: number;
  subdivisionCode: string;
  boundariesFt: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  heldByUserId: string | null;
  heldByUserName: string | null;
  holdExpiresAt: number | null; // epoch ms
  bookedByUserId: string | null;
  bookedByUserName: string | null;
  bookingId: string | null;
  updatedAt: string;
}

export type CampaignApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface LaunchCampaign {
  id: string;
  projectId: string;
  developerId: string;
  title: string;
  tagline: string;
  bannerHighlight: string;
  originalPriceLakhs: number;
  launchPriceLakhs: number;
  discountPercent: number;
  startAt: string;
  endAt: string;
  eligiblePlotQuota: number;
  claimedCount: number;
  approvalStatus: CampaignApprovalStatus;
  isActive: boolean;
  createdAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled' | 'disputed';

export interface BookingRecord {
  id: string;
  confirmationCode: string;
  projectId: string;
  projectName: string;
  projectLocation: string;
  plotUnitId: string;
  plotNumber: string;
  dimensionsFt: string;
  areaSqFt: number;
  facing: FacingDirection;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  developerId: string;
  bookedPriceLakhs: number;
  originalPriceLakhs: number;
  campaignId: string | null;
  campaignTitle: string | null;
  loanAssistance: boolean;
  notes: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export type EnquiryStatus = 'new' | 'contacted' | 'scheduled' | 'closed';

export interface InquiryRecord {
  id: string;
  referenceCode: string;
  plotId: string; // projectId
  plotUnitId?: string | null;
  plotUnitNumber?: string | null;
  plotName: string;
  plotLocation: string;
  buyerId: string;
  developerId: string;
  type: 'enquiry' | 'site_visit';
  fullName: string;
  phone: string;
  email: string;
  preferredDate: string;
  requestLegalPack: boolean;
  notes: string;
  status: EnquiryStatus;
  developerReply?: string;
  submittedAt: string;
}

export interface ShortlistEntry {
  id: string;
  userId: string;
  projectId: string;
  plotUnitId: string | null; // null = project shortlist, non-null = individual plot shortlist
  createdAt: string;
}

export type NotificationCategory =
  | 'launch'
  | 'offer'
  | 'hold_warning'
  | 'booking'
  | 'enquiry'
  | 'shortlist_update'
  | 'approval';

export interface PlatformNotification {
  id: string;
  userId: string; // specific user id or 'ALL_BUYERS' | 'ALL_ADMINS'
  category: NotificationCategory;
  title: string;
  message: string;
  projectId?: string;
  plotUnitId?: string;
  readByUserIds: string[];
  channelsDispatched: ('in_app' | 'email_sim' | 'sms_sim')[];
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action:
    | 'PLOT_HOLD'
    | 'HOLD_RELEASED'
    | 'HOLD_EXPIRED'
    | 'PLOT_BOOKED'
    | 'BOOKING_CANCELLED'
    | 'HOLD_FORCE_RELEASED'
    | 'PLOT_REASSIGNED'
    | 'PRICE_UPDATED'
    | 'PLOT_STATUS_UPDATED'
    | 'PLOTS_BULK_UPLOADED'
    | 'PROJECT_CREATED'
    | 'PROJECT_MODERATED'
    | 'DOC_VERIFIED'
    | 'CAMPAIGN_CREATED'
    | 'CAMPAIGN_MODERATED'
    | 'USER_ROLE_UPDATED';
  targetType: 'project' | 'plot' | 'booking' | 'campaign' | 'user' | 'document';
  targetId: string;
  summary: string;
  beforeValue?: string;
  afterValue?: string;
  createdAt: string;
}

export interface PlatformSnapshot {
  version: number;
  serverTime: number;
  users: UserAccount[];
  projects: PlotListing[];
  plotUnits: PlotUnit[];
  campaigns: LaunchCampaign[];
  bookings: BookingRecord[];
  enquiries: InquiryRecord[];
  shortlists: ShortlistEntry[];
  notifications: PlatformNotification[];
  auditLogs: AuditLogEntry[];
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'area-desc';

export interface FilterState {
  searchQuery: string;
  city: string;
  category: 'All' | PlotCategory;
  minPriceLakhs: number;
  maxPriceLakhs: number;
  minAreaSqFt: number;
  maxAreaSqFt: number;
  dimensionPreset: string;
  facing: 'All' | FacingDirection;
  approval: 'All' | ApprovalAuthority;
  availability: 'All' | AvailabilityStatus;
  sortBy: SortOption;
}

export type ActiveView =
  | 'explore'
  | 'launches'
  | 'shortlist'
  | 'activity'
  | 'approvals'
  | 'developer'
  | 'admin';
