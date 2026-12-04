'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  History,
  Lock,
  Shield,
  Sparkles,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import { formatInrPrice } from '@/lib/plots-data';
import { formatCountdownMmSs } from '@/lib/site-layout';
import type {
  AuditLogEntry,
  BookingRecord,
  InquiryRecord,
  LaunchCampaign,
  PlotListing,
  PlotUnit,
  UserAccount,
  UserRole,
} from '@/lib/types';
import type { ActionResponse } from '@/hooks/use-platform';

interface AdminConsoleViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  projects: PlotListing[];
  plotUnits: PlotUnit[];
  campaigns: LaunchCampaign[];
  bookings: BookingRecord[];
  enquiries: InquiryRecord[];
  auditLogs: AuditLogEntry[];
  nowMs: number;
  busyAction: string | null;
  onDispatch: (action: string, payload: Record<string, unknown>) => Promise<ActionResponse>;
  onToast: (msg: string) => void;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };
  const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminConsoleView({
  currentUser,
  users,
  projects,
  plotUnits,
  campaigns,
  bookings,
  enquiries,
  auditLogs,
  nowMs,
  busyAction,
  onDispatch,
  onToast,
}: AdminConsoleViewProps) {
  const [tab, setTab] = useState<'approvals' | 'campaigns' | 'conflicts' | 'users' | 'audit'>(
    'approvals'
  );
  const [auditFilter, setAuditFilter] = useState<string>('ALL');

  const pendingProjects = useMemo(
    () => projects.filter((p) => p.moderationStatus === 'pending_review'),
    [projects]
  );
  const pendingCampaigns = useMemo(
    () => campaigns.filter((c) => c.approvalStatus === 'pending'),
    [campaigns]
  );
  const activeHolds = useMemo(
    () =>
      plotUnits.filter(
        (u) => u.status === 'held' && u.holdExpiresAt !== null && u.holdExpiresAt > nowMs
      ),
    [plotUnits, nowMs]
  );

  const filteredLogs = useMemo(() => {
    if (auditFilter === 'ALL') return auditLogs;
    return auditLogs.filter((l) => l.targetType === auditFilter);
  }, [auditLogs, auditFilter]);

  // CSV Report Exports (REQ-078)
  const handleExportProjects = () => {
    downloadCsv(
      'plotscope-projects-report.csv',
      ['ID', 'Project', 'Developer', 'City', 'Category', 'Approval', 'Moderation', 'Verification', 'BasePriceLakhs', 'AvailableUnits', 'TotalUnits'],
      projects.map((p) => [
        p.id,
        p.name,
        p.developer,
        p.city,
        p.category,
        p.primaryApproval,
        p.moderationStatus,
        p.verificationStatus,
        p.priceLakhs,
        p.availableUnits,
        p.totalUnits,
      ])
    );
    onToast('Exported projects CSV report.');
  };

  const handleExportInventory = () => {
    downloadCsv(
      'plotscope-inventory-report.csv',
      ['UnitID', 'ProjectID', 'PlotNumber', 'WidthFt', 'DepthFt', 'AreaSqFt', 'Facing', 'PriceLakhs', 'Status', 'HeldBy', 'BookedBy'],
      plotUnits.map((u) => [
        u.id,
        u.projectId,
        u.plotNumber,
        u.widthFt,
        u.depthFt,
        u.areaSqFt,
        u.facing,
        u.priceLakhs,
        u.status,
        u.heldByUserName ?? '',
        u.bookedByUserName ?? '',
      ])
    );
    onToast('Exported plot inventory CSV report.');
  };

  const handleExportBookings = () => {
    downloadCsv(
      'plotscope-bookings-report.csv',
      ['Code', 'Project', 'PlotNumber', 'Buyer', 'Phone', 'PriceLakhs', 'Campaign', 'Status', 'CreatedAt'],
      bookings.map((b) => [
        b.confirmationCode,
        b.projectName,
        b.plotNumber,
        b.buyerName,
        b.buyerPhone,
        b.bookedPriceLakhs,
        b.campaignTitle ?? '',
        b.status,
        b.createdAt,
      ])
    );
    onToast('Exported bookings CSV report.');
  };

  const handleExportEnquiries = () => {
    downloadCsv(
      'plotscope-enquiries-report.csv',
      ['Ref', 'Project', 'PlotUnit', 'Buyer', 'Phone', 'PreferredDate', 'Status', 'SubmittedAt'],
      enquiries.map((e) => [
        e.referenceCode,
        e.plotName,
        e.plotUnitNumber ?? '',
        e.fullName,
        e.phone,
        e.preferredDate,
        e.status,
        e.submittedAt,
      ])
    );
    onToast('Exported enquiries CSV report.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Admin Header + Report Exports */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            Administrator Governance Console
          </p>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight mt-0.5">
            PlotScope Platform Operations
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Moderate projects, verify legal approval documents, approve launch campaigns, resolve live plot holds, and export audit reports.
          </p>
        </div>

        {/* One-Click CSV Reports (REQ-078) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportProjects}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Projects CSV
          </button>
          <button
            type="button"
            onClick={handleExportInventory}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Inventory CSV
          </button>
          <button
            type="button"
            onClick={handleExportBookings}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Bookings CSV
          </button>
          <button
            type="button"
            onClick={handleExportEnquiries}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Enquiries CSV
          </button>
        </div>
      </div>

      {/* KPI Strip (REQ-070) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Pending Projects', value: pendingProjects.length, tone: 'text-amber-700' },
          { label: 'Pending Campaigns', value: pendingCampaigns.length, tone: 'text-amber-700' },
          { label: 'Live 10m Locks', value: activeHolds.length, tone: 'text-emerald-800' },
          { label: 'Total Bookings', value: bookings.length, tone: 'text-slate-950' },
          { label: 'Registered Accounts', value: users.length, tone: 'text-slate-950' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500 font-medium">{kpi.label}</p>
            <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Console Sub-Nav */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'approvals', label: `Projects & Legal Docs (${pendingProjects.length} pending)`, icon: FileCheck2 },
          { id: 'campaigns', label: `Campaign Approvals (${pendingCampaigns.length} pending)`, icon: Sparkles },
          { id: 'conflicts', label: `Live Holds & Disputes (${activeHolds.length})`, icon: Lock },
          { id: 'users', label: `Users & Roles (${users.length})`, icon: Users },
          { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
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

      {/* TAB 1: PROJECT & LEGAL DOCUMENT VERIFICATION (REQ-072, REQ-073) */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          {projects
            .slice()
            .sort((a, b) =>
              a.moderationStatus === 'pending_review' && b.moderationStatus !== 'pending_review'
                ? -1
                : 1
            )
            .map((proj) => (
              <div
                key={proj.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-950">{proj.name}</h2>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          proj.moderationStatus === 'approved'
                            ? 'text-emerald-700'
                            : proj.moderationStatus === 'pending_review'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        ({proj.moderationStatus.replace('_', ' ')})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {proj.developer} · {proj.locality}, {proj.city} · {proj.primaryApproval}{' '}
                      {proj.approvalNumber} · {proj.totalUnits} plots
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {proj.moderationStatus !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyAction === 'MODERATE_PROJECT'}
                        onClick={async () => {
                          const res = await onDispatch('MODERATE_PROJECT', {
                            projectId: proj.id,
                            decision: 'approved',
                          });
                          onToast(
                            res.ok ? `Approved ${proj.name} for storefront.` : res.error ?? 'Error'
                          );
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Listing
                      </button>
                    )}
                    {proj.moderationStatus !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busyAction === 'MODERATE_PROJECT'}
                        onClick={async () => {
                          const res = await onDispatch('MODERATE_PROJECT', {
                            projectId: proj.id,
                            decision: 'rejected',
                          });
                          onToast(res.ok ? `Rejected ${proj.name}.` : res.error ?? 'Error');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>

                {/* Individual Legal Documents Verification */}
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Legal Approval Documents ({proj.legalDocuments.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {proj.legalDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {doc.title}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 truncate">
                            {doc.referenceCode} · {doc.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {doc.status !== 'Verified' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await onDispatch('VERIFY_LEGAL_DOC', {
                                  projectId: proj.id,
                                  docId: doc.id,
                                  status: 'Verified',
                                });
                                onToast(
                                  res.ok ? `Verified ${doc.title}.` : res.error ?? 'Error'
                                );
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md cursor-pointer"
                            >
                              Verify
                            </button>
                          )}
                          {doc.status !== 'Rejected' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await onDispatch('VERIFY_LEGAL_DOC', {
                                  projectId: proj.id,
                                  docId: doc.id,
                                  status: 'Rejected',
                                });
                                onToast(
                                  res.ok ? `Flagged ${doc.title} as Rejected.` : res.error ?? 'Error'
                                );
                              }}
                              className="px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            >
                              Flag
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 2: CAMPAIGN APPROVALS (REQ-074) */}
      {tab === 'campaigns' && (
        <div className="space-y-4">
          {campaigns.map((camp) => {
            const proj = projects.find((p) => p.id === camp.projectId);
            return (
              <div
                key={camp.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-950">{camp.title}</h2>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        camp.approvalStatus === 'approved'
                          ? 'text-emerald-700'
                          : camp.approvalStatus === 'pending'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      ({camp.approvalStatus})
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {proj?.name ?? camp.projectId} · Launch Price:{' '}
                    <strong>{formatInrPrice(camp.launchPriceLakhs)}</strong> (was{' '}
                    {formatInrPrice(camp.originalPriceLakhs)}, {camp.discountPercent}% off) · Quota:{' '}
                    {camp.claimedCount}/{camp.eligiblePlotQuota}
                  </p>
                  <p className="text-xs text-slate-500">{camp.tagline}</p>
                </div>

                <div className="flex items-center gap-2">
                  {camp.approvalStatus !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyAction === 'MODERATE_CAMPAIGN'}
                      onClick={async () => {
                        const res = await onDispatch('MODERATE_CAMPAIGN', {
                          campaignId: camp.id,
                          decision: 'approved',
                        });
                        onToast(
                          res.ok
                            ? 'Campaign approved & broadcast to buyers!'
                            : res.error ?? 'Error'
                        );
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                    >
                      Approve & Publish
                    </button>
                  )}
                  {camp.approvalStatus !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyAction === 'MODERATE_CAMPAIGN'}
                      onClick={async () => {
                        const res = await onDispatch('MODERATE_CAMPAIGN', {
                          campaignId: camp.id,
                          decision: 'rejected',
                        });
                        onToast(res.ok ? 'Campaign rejected.' : res.error ?? 'Error');
                      }}
                      className="px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: LIVE HOLDS & CONFLICT RESOLUTION (REQ-075, REQ-076, REQ-077) */}
      {tab === 'conflicts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              Active 10-Minute Plot Locks ({activeHolds.length})
            </h2>
            {activeHolds.length === 0 ? (
              <p className="text-xs text-slate-500">No active temporary holds right now.</p>
            ) : (
              <div className="space-y-3">
                {activeHolds.map((u) => {
                  const proj = projects.find((p) => p.id === u.projectId);
                  return (
                    <div
                      key={u.id}
                      className="border border-amber-200 bg-amber-50/50 rounded-xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-950">
                          {proj?.name} — Plot #{u.plotNumber}
                        </p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          Held by {u.heldByUserName} ·{' '}
                          <strong className="font-mono text-amber-800">
                            {u.holdExpiresAt
                              ? formatCountdownMmSs(u.holdExpiresAt - nowMs)
                              : '00:00'}{' '}
                            left
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await onDispatch('RELEASE_HOLD', { plotUnitId: u.id });
                          onToast(
                            res.ok
                              ? `Force-released hold on Plot #${u.plotNumber}.`
                              : res.error ?? 'Error'
                          );
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        Force Release
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              Booking Disputes & Overrides ({bookings.length})
            </h2>
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-950">
                      {b.confirmationCode} · {b.projectName} #{b.plotNumber}
                    </p>
                    <p className="text-xs text-slate-600">
                      Buyer: {b.buyerName} · {formatInrPrice(b.bookedPriceLakhs)} ·{' '}
                      <span className="capitalize font-semibold">{b.status}</span>
                    </p>
                  </div>
                  {b.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onDispatch('ADMIN_CANCEL_BOOKING', {
                          bookingId: b.id,
                          reason: 'Dispute resolved — plot returned to Available pool',
                        });
                        onToast(
                          res.ok
                            ? `Cancelled ${b.confirmationCode} and restored Plot #${b.plotNumber}.`
                            : res.error ?? 'Error'
                        );
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      Cancel & Restore Plot
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: USERS & ROLE MANAGEMENT (REQ-071) */}
      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Account Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-950">{u.name}</p>
                      {u.companyName && (
                        <p className="text-xs text-slate-500">{u.companyName}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p>{u.email}</p>
                      <p className="font-mono">{u.phone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        disabled={u.id === currentUser.id}
                        onChange={async (e) => {
                          const res = await onDispatch('ADMIN_UPDATE_USER', {
                            userId: u.id,
                            role: e.target.value as UserRole,
                          });
                          onToast(res.ok ? `Updated ${u.name}'s role.` : res.error ?? 'Error');
                        }}
                        className="h-8 px-2 text-xs border border-slate-300 rounded-md bg-white cursor-pointer disabled:opacity-60"
                      >
                        <option value="buyer">Buyer</option>
                        <option value="developer">Developer / Owner</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={u.id === currentUser.id}
                        onClick={async () => {
                          const nextStatus = u.status === 'active' ? 'suspended' : 'active';
                          const res = await onDispatch('ADMIN_UPDATE_USER', {
                            userId: u.id,
                            status: nextStatus,
                          });
                          onToast(
                            res.ok
                              ? `${u.name} marked ${nextStatus}.`
                              : res.error ?? 'Error'
                          );
                        }}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50 ${
                          u.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {u.status === 'active' ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: IMMUTABLE AUDIT LOGS (REQ-075, REQ-091) */}
      {tab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-950">
              Immutable Plot, Booking & Moderation Audit Trail
            </h2>
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              className="h-8 px-2.5 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Events</option>
              <option value="plot">Plot Status & Pricing</option>
              <option value="booking">Bookings</option>
              <option value="campaign">Campaigns</option>
              <option value="project">Projects</option>
              <option value="document">Legal Docs</option>
              <option value="user">Users</option>
            </select>
          </div>
          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {filteredLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 flex flex-wrap items-start justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-emerald-800">{log.action}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-800">
                      {log.actorName} ({log.actorRole})
                    </span>
                  </div>
                  <p className="text-slate-700">{log.summary}</p>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {new Date(log.createdAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
