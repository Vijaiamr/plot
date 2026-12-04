'use client';

import { Bell, UserCircle2 } from 'lucide-react';
import type { ActiveView, UserAccount } from '@/lib/types';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  currentUser: UserAccount | null;
  shortlistCount: number;
  activeLaunchesCount: number;
  activityCount: number;
  unreadNotifications: number;
  pendingAdminCount: number;
  onOpenNotifications: () => void;
  onOpenAccount: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  currentUser,
  shortlistCount,
  activeLaunchesCount,
  activityCount,
  unreadNotifications,
  pendingAdminCount,
  onOpenNotifications,
  onOpenAccount,
}: TopBarProps) {
  const role = currentUser?.role ?? 'buyer';

  const navItems: { id: ActiveView; label: string }[] =
    role === 'developer'
      ? [
          { id: 'explore', label: 'Explore' },
          {
            id: 'launches',
            label: activeLaunchesCount > 0 ? `Launches (${activeLaunchesCount})` : 'Launches',
          },
          { id: 'developer', label: 'Developer Portal' },
          { id: 'approvals', label: 'Approvals' },
        ]
      : role === 'admin'
      ? [
          { id: 'explore', label: 'Explore' },
          {
            id: 'launches',
            label: activeLaunchesCount > 0 ? `Launches (${activeLaunchesCount})` : 'Launches',
          },
          {
            id: 'admin',
            label: pendingAdminCount > 0 ? `Admin Console (${pendingAdminCount})` : 'Admin Console',
          },
          { id: 'approvals', label: 'Approvals' },
        ]
      : [
          { id: 'explore', label: 'Explore' },
          {
            id: 'launches',
            label: activeLaunchesCount > 0 ? `Launches (${activeLaunchesCount})` : 'Launches',
          },
          {
            id: 'shortlist',
            label: shortlistCount > 0 ? `Shortlist (${shortlistCount})` : 'Shortlist',
          },
          {
            id: 'activity',
            label: activityCount > 0 ? `Activity (${activityCount})` : 'Activity',
          },
          { id: 'approvals', label: 'Approvals' },
        ];

  const roleShort =
    role === 'admin' ? 'Admin' : role === 'developer' ? 'Developer' : 'Buyer';

  return (
    <header className="sticky top-0 z-40 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-6 shrink-0">
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectView('explore')}
        className="text-xl font-bold tracking-tight text-slate-900 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-sm cursor-pointer"
        style={{ fontFamily: 'var(--font-plus-jakarta), sans-serif' }}
      >
        PlotScope
      </button>

      {/* Zone 2: Clean Single-Line Navigation Links */}
      <nav
        aria-label="Primary navigation"
        className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-sm ${
                isActive
                  ? 'text-slate-950'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-emerald-700" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Notification Bell + Account / Role Action */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ''}`}
          className="relative w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadNotifications > 9 ? '9+' : unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          className="h-10 px-3 sm:px-3.5 text-xs sm:text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
        >
          <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {currentUser ? `${currentUser.name.split(' ')[0]} · ${roleShort}` : 'Sign In'}
          </span>
          <span className="sm:hidden">{roleShort}</span>
        </button>
      </div>
    </header>
  );
}
