'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, CalendarCheck2 } from 'lucide-react';
import { formatInrPrice } from '@/lib/plots-data';
import type { InquiryRecord, PlotListing, UserAccount } from '@/lib/types';

interface InquiryModalProps {
  isOpen: boolean;
  plots: PlotListing[];
  currentUser: UserAccount | null;
  initialPlot: PlotListing | null;
  initialPlotUnitId?: string | null;
  initialNotes?: string;
  onClose: () => void;
  onSubmitInquiry: (payload: {
    projectId: string;
    plotUnitId: string | null;
    type: 'enquiry' | 'site_visit';
    fullName: string;
    phone: string;
    email: string;
    preferredDate: string;
    requestLegalPack: boolean;
    notes: string;
  }) => Promise<InquiryRecord | null>;
}

export function InquiryModal({
  isOpen,
  plots,
  currentUser,
  initialPlot,
  initialPlotUnitId = null,
  initialNotes = '',
  onClose,
  onSubmitInquiry,
}: InquiryModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <InquiryModalContent
          key={`${initialPlot?.id ?? 'general'}-${initialPlotUnitId ?? 'none'}-${initialNotes}`}
          plots={plots}
          currentUser={currentUser}
          initialPlot={initialPlot}
          initialPlotUnitId={initialPlotUnitId}
          initialNotes={initialNotes}
          onClose={onClose}
          onSubmitInquiry={onSubmitInquiry}
        />
      )}
    </AnimatePresence>
  );
}

interface InquiryModalContentProps {
  plots: PlotListing[];
  currentUser: UserAccount | null;
  initialPlot: PlotListing | null;
  initialPlotUnitId: string | null;
  initialNotes: string;
  onClose: () => void;
  onSubmitInquiry: InquiryModalProps['onSubmitInquiry'];
}

function InquiryModalContent({
  plots,
  currentUser,
  initialPlot,
  initialPlotUnitId,
  initialNotes,
  onClose,
  onSubmitInquiry,
}: InquiryModalContentProps) {
  const [plotId, setPlotId] = useState<string>(initialPlot?.id ?? plots[0]?.id ?? '');
  const [type, setType] = useState<'site_visit' | 'enquiry'>('site_visit');
  const [fullName, setFullName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [preferredDate, setPreferredDate] = useState(() =>
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [requestLegalPack, setRequestLegalPack] = useState(true);
  const [notes, setNotes] = useState(initialNotes);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<InquiryRecord | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const digits = phone.replace(/\D/g, '');
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!trimmedEmail.includes('@')) {
      setError('Please enter a valid email address for the legal dossier.');
      return;
    }

    setSubmitting(true);
    setError(null);
    const created = await onSubmitInquiry({
      projectId: plotId,
      plotUnitId: initialPlotUnitId,
      type,
      fullName: trimmedName,
      phone: phone.trim(),
      email: trimmedEmail,
      preferredDate,
      requestLegalPack,
      notes: notes.trim(),
    });
    setSubmitting(false);

    if (created) {
      setConfirmedRecord(created);
    } else {
      setError('Could not submit inquiry. Please retry.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="inquiry-modal-title" className="text-lg font-bold text-slate-950">
            {confirmedRecord ? 'Request Sent to Developer' : 'Schedule Site Visit or Send Enquiry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmedRecord ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-950">
                  Reference {confirmedRecord.referenceCode} sent to developer
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Your request for{' '}
                  <span className="font-semibold text-slate-900">
                    {confirmedRecord.plotName}
                  </span>{' '}
                  ({confirmedRecord.plotLocation}) is now tracked in your Activity tab and visible in the Developer Portal.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType('site_visit')}
                className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  type === 'site_visit'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Schedule Site Visit
              </button>
              <button
                type="button"
                onClick={() => setType('enquiry')}
                className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  type === 'enquiry'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Direct Developer Enquiry
              </button>
            </div>

            <div>
              <label htmlFor="inquiry-plot" className="block text-xs font-medium text-slate-700 mb-1.5">
                Selected Plot Project
              </label>
              <select
                id="inquiry-plot"
                value={plotId}
                onChange={(e) => setPlotId(e.target.value)}
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              >
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.city} ({formatInrPrice(p.priceLakhs)} · {p.primaryApproval})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="inquiry-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  id="inquiry-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="inquiry-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mobile Number
                </label>
                <input
                  id="inquiry-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="inquiry-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="inquiry-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="inquiry-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Preferred Date
                </label>
                <input
                  id="inquiry-date"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={requestLegalPack}
                onChange={(e) => setRequestLegalPack(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 accent-emerald-700 cursor-pointer"
              />
              <span>Include digital legal verification pack (DTCP/RERA copy, 30-Year EC, Patta & FMB)</span>
            </label>

            <div>
              <label htmlFor="inquiry-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                Message / Plot Preference
              </label>
              <textarea
                id="inquiry-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CalendarCheck2 className="w-4 h-4" aria-hidden="true" />
                {submitting ? 'Sending...' : 'Confirm Request'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
