'use client';

import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  CheckCheck,
  Clock,
  FileCheck2,
  MessageSquare,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { PlatformNotification, UserAccount } from '@/lib/types';

interface NotificationsDrawerProps {
  isOpen: boolean;
  notifications: PlatformNotification[];
  currentUser: UserAccount | null;
  onClose: () => void;
  onMarkAllRead: () => void;
  onOpenProject: (projectId: string, plotUnitId?: string) => void;
}

export function NotificationsDrawer({
  isOpen,
  notifications,
  currentUser,
  onClose,
  onMarkAllRead,
  onOpenProject,
}: NotificationsDrawerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Notification Center"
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
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-700" />
                <h2 className="text-base font-bold text-slate-950">Notifications</h2>
              </div>

              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close notifications"
                  className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900">All Caught Up</p>
                  <p className="text-xs text-slate-500">
                    Launch alerts, hold warnings, bookings, and shortlist updates appear here in real time.
                  </p>
                </div>
              ) : (
                notifications.map((n) => {
                  const isRead = currentUser
                    ? n.readByUserIds.includes(currentUser.id)
                    : true;
                  const Icon =
                    n.category === 'launch'
                      ? Sparkles
                      : n.category === 'offer'
                      ? Tag
                      : n.category === 'hold_warning'
                      ? Clock
                      : n.category === 'enquiry'
                      ? MessageSquare
                      : FileCheck2;

                  return (
                    <div
                      key={n.id}
                      className={`p-4 space-y-1.5 transition-colors ${
                        isRead ? 'bg-white' : 'bg-emerald-50/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <Icon
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              n.category === 'hold_warning'
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                            }`}
                          />
                          <div>
                            <p className="text-sm font-semibold text-slate-950 leading-snug">
                              {n.title}
                            </p>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {n.message}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="pl-6 flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                        <span className="tabular-nums">
                          {new Date(n.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {n.channelsDispatched.map((c) => c.replace('_sim', '')).join(', ')}
                        </span>
                        {n.projectId && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenProject(n.projectId!, n.plotUnitId);
                              onClose();
                            }}
                            className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
