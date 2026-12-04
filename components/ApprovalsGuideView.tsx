'use client';

import { ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { APPROVAL_GUIDE_ITEMS } from '@/lib/plots-data';

interface ApprovalsGuideViewProps {
  onBackToExplore: () => void;
}

const PRE_REGISTRATION_STEPS = [
  'Cross-verify the DTCP, CMDA, BMRDA, or HMDA sanction number directly against the stamped master layout drawing and OSR gift deed.',
  'Confirm active state RERA registration (TNRERA, KRERA, TSRERA, MahaRERA) and check whether 100% plot release has been granted.',
  'Inspect a continuous 30-year Encumbrance Certificate (EC) up to the current month to verify zero prior mortgages, disputes, or court attachments.',
  'Match the survey/gat number and linear measurements in the Patta, A-Khata, or 7/12 extract against the Taluk FMB sketch and on-site boundary stones.',
  'Review Approved Project Finance (APF) bank loan eligibility from major banks such as SBI, HDFC, or ICICI for an independent secondary legal audit.',
];

export function ApprovalsGuideView({
  onBackToExplore,
}: ApprovalsGuideViewProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Indian Plot Approvals & Legal Documentation Guide
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every listing on PlotScope surfaces statutory planning permits,
            revenue records, and title verification status so buyers can assess
            legal clarity before visiting a site.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToExplore}
          className="text-sm font-medium text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Map Explorer
        </button>
      </div>

      {/* Approvals Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {APPROVAL_GUIDE_ITEMS.map((item) => (
          <article
            key={item.code}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base font-bold text-slate-950">
                {item.code}
              </h2>
              <span className="text-xs text-slate-500 text-right">
                {item.jurisdiction}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-800">{item.title}</p>
            <p className="text-sm text-slate-600 leading-relaxed">
              {item.summary}
            </p>
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span className="font-semibold text-emerald-800">
                What to check:{' '}
              </span>
              {item.verifyWhat}
            </div>
          </article>
        ))}
      </div>

      {/* Buyer Verification Checklist */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-950">
            5-Point Legal Checklist Before Plot Registration
          </h2>
        </div>

        <ol className="space-y-3 pt-1">
          {PRE_REGISTRATION_STEPS.map((step, idx) => (
            <li
              key={step}
              className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
            >
              <CheckCircle2
                className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <span className="font-semibold text-slate-900 tabular-nums mr-1.5">
                  0{idx + 1}.
                </span>
                {step}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
