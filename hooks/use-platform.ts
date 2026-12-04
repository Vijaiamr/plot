'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type {
  LaunchCampaign,
  PlatformNotification,
  PlatformSnapshot,
  PlotUnit,
  UserAccount,
} from '@/lib/types';

const ACTIVE_USER_KEY = 'plotscope_active_user_id_v2';
const ACTIVE_USER_EVENT = 'plotscope_active_user_change';
const DEFAULT_USER_ID = 'user-buyer-arjun';
const SYNC_CHANNEL = 'plotscope_realtime_sync_v2';

function subscribeActiveUser(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(ACTIVE_USER_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(ACTIVE_USER_EVENT, cb);
  };
}

function getActiveUserSnapshot(): string {
  try {
    return window.localStorage.getItem(ACTIVE_USER_KEY) || DEFAULT_USER_ID;
  } catch {
    return DEFAULT_USER_ID;
  }
}

export interface ActionResponse {
  ok: boolean;
  result?: Record<string, unknown>;
  error?: string;
}

export function usePlatform() {
  const [snapshot, setSnapshot] = useState<PlatformSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const activeUserId = useSyncExternalStore(
    subscribeActiveUser,
    getActiveUserSnapshot,
    () => DEFAULT_USER_ID
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const warnedHoldIdsRef = useRef<Set<string>>(new Set());

  const switchUser = useCallback((userId: string) => {
    try {
      window.localStorage.setItem(ACTIVE_USER_KEY, userId);
      window.dispatchEvent(new Event(ACTIVE_USER_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await fetch('/api/platform', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as PlatformSnapshot;
      setSnapshot(data);
    } catch {
      // Keep last known snapshot when offline
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch + 3-second real-time sync polling + cross-tab BroadcastChannel
  useEffect(() => {
    let active = true;
    const loadLatest = async () => {
      try {
        const res = await fetch('/api/platform', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as PlatformSnapshot;
        if (active) {
          setSnapshot(data);
        }
      } catch {
        // Keep last known snapshot when offline
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadLatest();
    const interval = window.setInterval(() => {
      void loadLatest();
    }, 3000);

    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      channel = new BroadcastChannel(SYNC_CHANNEL);
      channel.onmessage = () => {
        void loadLatest();
      };
    }

    return () => {
      active = false;
      window.clearInterval(interval);
      channel?.close();
    };
  }, []);

  // 1-second clock tick for smooth hold & launch countdowns
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const dispatchAction = useCallback(
    async (
      action: string,
      payload: Record<string, unknown> = {},
      overrideActorId?: string
    ): Promise<ActionResponse> => {
      setBusyAction(action);
      try {
        const res = await fetch('/api/platform', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            actorId: overrideActorId ?? activeUserId,
            payload,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          snapshot?: PlatformSnapshot;
          result?: Record<string, unknown>;
          error?: string;
        };
        if (data.snapshot) {
          setSnapshot(data.snapshot);
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            const ch = new BroadcastChannel(SYNC_CHANNEL);
            ch.postMessage({ version: data.snapshot.version });
            ch.close();
          }
        }
        return {
          ok: Boolean(data.ok),
          result: data.result,
          error: data.error,
        };
      } catch {
        return {
          ok: false,
          error: 'Network error. Please check your connection and retry.',
        };
      } finally {
        setBusyAction(null);
      }
    },
    [activeUserId]
  );

  const currentUser: UserAccount | null = useMemo(() => {
    if (!snapshot) return null;
    return (
      snapshot.users.find((u) => u.id === activeUserId) ??
      snapshot.users[0] ??
      null
    );
  }, [snapshot, activeUserId]);

  const activeUserHolds: PlotUnit[] = useMemo(() => {
    if (!snapshot || !currentUser) return [];
    return snapshot.plotUnits.filter(
      (u) =>
        u.status === 'held' &&
        u.heldByUserId === currentUser.id &&
        u.holdExpiresAt !== null &&
        u.holdExpiresAt > nowMs
    );
  }, [snapshot, currentUser, nowMs]);

  // Trigger 2-minute hold expiry warning notification (REQ-081)
  useEffect(() => {
    if (!currentUser || activeUserHolds.length === 0) return;
    for (const hold of activeUserHolds) {
      if (hold.holdExpiresAt === null) continue;
      const remaining = hold.holdExpiresAt - nowMs;
      if (remaining > 0 && remaining <= 2 * 60 * 1000 && !warnedHoldIdsRef.current.has(hold.id)) {
        warnedHoldIdsRef.current.add(hold.id);
        void dispatchAction('TRIGGER_HOLD_WARNING', { plotUnitId: hold.id });
      }
    }
  }, [activeUserHolds, currentUser, nowMs, dispatchAction]);

  // When a hold expires locally, trigger immediate server refresh so plot flips to Available cleanly
  useEffect(() => {
    if (!snapshot) return;
    const hasJustExpired = snapshot.plotUnits.some(
      (u) => u.status === 'held' && u.holdExpiresAt !== null && u.holdExpiresAt <= nowMs
    );
    if (!hasJustExpired) return;
    const timer = window.setTimeout(() => {
      void fetchSnapshot();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [snapshot, nowMs, fetchSnapshot]);

  const activeCampaignsByProject = useMemo(() => {
    const map = new Map<string, LaunchCampaign>();
    if (!snapshot) return map;
    for (const camp of snapshot.campaigns) {
      const endMs = new Date(camp.endAt).getTime();
      if (
        camp.approvalStatus === 'approved' &&
        camp.isActive &&
        endMs > nowMs &&
        camp.claimedCount < camp.eligiblePlotQuota
      ) {
        if (!map.has(camp.projectId)) {
          map.set(camp.projectId, camp);
        }
      }
    }
    return map;
  }, [snapshot, nowMs]);

  const userNotifications: PlatformNotification[] = useMemo(() => {
    if (!snapshot || !currentUser) return [];
    return snapshot.notifications.filter((n) => {
      if (n.userId === currentUser.id) return true;
      if (n.userId === 'ALL_BUYERS' && currentUser.role === 'buyer') return true;
      if (n.userId === 'ALL_ADMINS' && currentUser.role === 'admin') return true;
      return false;
    });
  }, [snapshot, currentUser]);

  const unreadNotificationsCount = useMemo(() => {
    if (!currentUser) return 0;
    return userNotifications.filter((n) => !n.readByUserIds.includes(currentUser.id)).length;
  }, [userNotifications, currentUser]);

  return {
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
    refresh: fetchSnapshot,
  };
}
