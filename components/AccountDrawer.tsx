'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  Download,
  Shield,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { PWAInstallCard } from './PWAHelper';
import type { NotificationPrefs, UserAccount, UserRole } from '@/lib/types';

interface AccountDrawerProps {
  isOpen: boolean;
  currentUser: UserAccount | null;
  users: UserAccount[];
  canInstallPWA: boolean;
  installedPWA: boolean;
  onInstallPWA: () => void;
  onClose: () => void;
  onSwitchUser: (userId: string) => void;
  onRegisterUser: (payload: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    companyName?: string;
  }) => Promise<boolean>;
  onUpdatePrefs: (payload: {
    notificationPrefs: NotificationPrefs;
    dataRetentionAgreed: boolean;
  }) => Promise<void>;
}

export function AccountDrawer({
  isOpen,
  currentUser,
  users,
  canInstallPWA,
  installedPWA,
  onInstallPWA,
  onClose,
  onSwitchUser,
  onRegisterUser,
  onUpdatePrefs,
}: AccountDrawerProps) {
  const [tab, setTab] = useState<'profiles' | 'register' | 'privacy'>('profiles');

  // Registration form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [companyName, setCompanyName] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) return;
    setSubmitting(true);
    const ok = await onRegisterUser({
      name,
      email,
      phone,
      role,
      companyName: role === 'developer' ? companyName : undefined,
    });
    setSubmitting(false);
    if (ok) {
      setName('');
      setEmail('');
      setPhone('');
      setCompanyName('');
      setTab('profiles');
    }
  };

  const handleExportPersonalData = () => {
    if (!currentUser) return;
    const blob = new Blob([JSON.stringify(currentUser, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plotscope-account-${currentUser.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Account, Role Access and Privacy Settings"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200"
          >
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  Account & Role Access
                </h2>
                <p className="text-xs text-slate-500">
                  Buyer · Plot Owner / Developer · Administrator
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account panel"
                className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="px-5 pt-3 border-b border-slate-100 flex items-center gap-4 shrink-0">
              {[
                { id: 'profiles', label: 'Switch Role / Sign In' },
                { id: 'register', label: 'Register' },
                { id: 'privacy', label: 'Privacy & Alerts' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as 'profiles' | 'register' | 'privacy')}
                  className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    tab === item.id
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {tab === 'profiles' && (
                <>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Select an active PlotScope role account to test end-to-end real-time plot locking, developer inventory & campaigns, or administrator approvals.
                  </p>

                  <div className="space-y-2.5">
                    {users.map((u) => {
                      const active = currentUser?.id === u.id;
                      const RoleIcon =
                        u.role === 'admin'
                          ? Shield
                          : u.role === 'developer'
                          ? Building2
                          : User;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          disabled={u.status === 'suspended'}
                          onClick={() => {
                            onSwitchUser(u.id);
                            onClose();
                          }}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700/20'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                u.role === 'admin'
                                  ? 'bg-slate-900 text-white'
                                  : u.role === 'developer'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              <RoleIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-950 truncate">
                                {u.name}
                              </p>
                              <p className="text-xs text-slate-600 truncate">
                                {u.companyName ? `${u.companyName} · ` : ''}
                                {u.email}
                              </p>
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 mt-1">
                                {u.role === 'developer'
                                  ? 'Plot Owner / Developer'
                                  : u.role === 'admin'
                                  ? 'Administrator'
                                  : 'Buyer'}
                                {u.status === 'suspended' ? ' (Suspended)' : ''}
                              </p>
                            </div>
                          </div>

                          {active && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <PWAInstallCard
                    canInstall={canInstallPWA}
                    installed={installedPWA}
                    onInstall={onInstallPWA}
                  />
                </>
              )}

              {tab === 'register' && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <p className="text-xs text-slate-600">
                    Register a new Buyer or Plot Owner / Developer account using mobile number or email (REQ-050, REQ-059).
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['buyer', 'developer'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`py-2.5 px-3 text-xs font-semibold rounded-lg border cursor-pointer ${
                            role === r
                              ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {r === 'buyer' ? 'Buyer Account' : 'Plot Owner / Developer'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Kavya Natarajan"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                    />
                  </div>

                  {role === 'developer' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Company / Layout Promoter Name
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Greenline Plotted Ventures"
                        className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98400 12345"
                        className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.in"
                        className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      required
                      className="mt-0.5 w-4 h-4 accent-emerald-700 rounded-sm"
                    />
                    <span>
                      I consent to PlotScope data privacy, booking audit logging, and real-time reservation terms (REQ-094).
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting || !consent}
                    className="w-full h-10 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus className="w-4 h-4" />
                    {submitting ? 'Creating Account…' : 'Create Account & Sign In'}
                  </button>
                </form>
              )}

              {tab === 'privacy' && currentUser && (
                <div className="space-y-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-950">
                      Notification Channels (REQ-085)
                    </h3>
                    {(
                      [
                        ['inApp', 'In-App Real-Time Alerts', 'Plot lock warnings, launches, and booking updates'],
                        ['emailAlerts', 'Email Notification Receipts', 'Booking confirmations & enquiry responses'],
                        ['smsAlerts', 'SMS Hold Expiry Alerts', '2-minute countdown warnings before plot auto-release'],
                      ] as const
                    ).map(([key, label, desc]) => (
                      <label
                        key={key}
                        className="flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{label}</p>
                          <p className="text-[11px] text-slate-500">{desc}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={currentUser.notificationPrefs[key]}
                          onChange={(e) =>
                            void onUpdatePrefs({
                              notificationPrefs: {
                                ...currentUser.notificationPrefs,
                                [key]: e.target.checked,
                              },
                              dataRetentionAgreed: currentUser.dataRetentionAgreed,
                            })
                          }
                          className="w-4 h-4 accent-emerald-700 mt-0.5 cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <h3 className="text-sm font-bold text-slate-950">
                        Data Privacy & Consent (REQ-094)
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Consent recorded on{' '}
                      <span className="font-mono text-slate-800">
                        {new Date(currentUser.consentAcceptedAt).toLocaleDateString('en-IN')}
                      </span>
                      . All plot transactions and approval changes are stored with immutable audit trails.
                    </p>
                    <button
                      type="button"
                      onClick={handleExportPersonalData}
                      className="px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download My Account Data (JSON)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
