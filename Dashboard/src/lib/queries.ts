"use client";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api } from "./api";
import { qk, useSync } from "./sync";
import { toast } from "./toast";
import type { AppNotification, DateRange, Entry, Order, User } from "./types";

export function useOverview() {
  const { refetchInterval } = useSync();
  return useQuery({ queryKey: qk.overview, queryFn: api.getOverview, refetchInterval });
}
export function useEntries() {
  const { refetchInterval } = useSync();
  return useQuery({ queryKey: qk.entries, queryFn: api.listEntries, refetchInterval });
}
export function useOrders() {
  const { refetchInterval } = useSync();
  return useQuery({ queryKey: qk.orders, queryFn: api.listOrders, refetchInterval });
}
export function useUsers() {
  const { refetchInterval } = useSync();
  return useQuery({ queryKey: qk.users, queryFn: api.listUsers, refetchInterval });
}
export function useActivity() {
  const { refetchInterval } = useSync();
  return useQuery({ queryKey: qk.activity, queryFn: api.listActivity, refetchInterval });
}
export function useNotifications() {
  const { refetchInterval } = useSync();
  return useQuery({ queryKey: qk.notifications, queryFn: api.listNotifications, refetchInterval });
}
export function useAnalytics(range: DateRange) {
  const { refetchInterval } = useSync();
  return useQuery({
    queryKey: [...qk.analytics, range.from, range.to],
    queryFn: () => api.getAnalytics(range),
    refetchInterval,
    placeholderData: (prev) => prev,
  });
}
export function useHealth() {
  const { mode } = useSync();
  return useQuery({ queryKey: qk.health, queryFn: api.getHealth, refetchInterval: mode === "demo" ? 8000 : 15000, staleTime: 0 });
}

/** Generic optimistic list mutation: apply locally → call API → rollback on error → reconcile. */
function useOptimisticList<T extends { id: string }, V>(opts: {
  key: QueryKey;
  fn: (vars: V) => Promise<unknown>;
  apply: (list: T[], vars: V) => T[];
  success?: (vars: V) => string;
  invalidate?: QueryKey[];
}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: opts.fn,
    onMutate: async (vars: V) => {
      await qc.cancelQueries({ queryKey: opts.key });
      const prev = qc.getQueryData<T[]>(opts.key);
      if (prev) qc.setQueryData<T[]>(opts.key, opts.apply(prev, vars));
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(opts.key, ctx.prev);
      toast.error("Action failed — changes rolled back", (err as Error).message);
    },
    onSuccess: (_d, vars) => {
      if (opts.success) toast.success(opts.success(vars));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: opts.key });
      qc.invalidateQueries({ queryKey: qk.overview });
      opts.invalidate?.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    },
  });
}

type Patch<T> = { ids: string[]; patch: Partial<T> };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export const useUpdateEntries = () =>
  useOptimisticList<Entry, Patch<Entry>>({
    key: qk.entries,
    fn: ({ ids, patch }) => api.updateEntries(ids, patch),
    apply: (list, { ids, patch }) => list.map((e) => (ids.includes(e.id) ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e)),
    success: ({ ids, patch }) => `${plural(ids.length, "entry").replace("entrys", "entries")} ${patch.status ? `→ ${patch.status}` : "updated"}`,
  });

export const useDeleteEntries = () =>
  useOptimisticList<Entry, string[]>({
    key: qk.entries,
    fn: (ids) => api.deleteEntries(ids),
    apply: (list, ids) => list.filter((e) => !ids.includes(e.id)),
    success: (ids) => `Deleted ${ids.length === 1 ? "1 entry" : `${ids.length} entries`}`,
  });

export const useUpdateOrders = () =>
  useOptimisticList<Order, Patch<Order>>({
    key: qk.orders,
    fn: ({ ids, patch }) => api.updateOrders(ids, patch),
    apply: (list, { ids, patch }) => list.map((o) => (ids.includes(o.id) ? { ...o, ...patch } : o)),
    success: ({ ids, patch }) => `${plural(ids.length, "order")} ${patch.status ? `→ ${patch.status}` : "updated"}`,
  });

export const useUpdateUsers = () =>
  useOptimisticList<User, Patch<User>>({
    key: qk.users,
    fn: ({ ids, patch }) => api.updateUsers(ids, patch),
    apply: (list, { ids, patch }) => list.map((u) => (ids.includes(u.id) ? { ...u, ...patch } : u)),
    success: ({ ids, patch }) => `${plural(ids.length, "user")} ${patch.role ? `→ ${patch.role}` : patch.status ? `→ ${patch.status}` : "updated"}`,
  });

export const useDeleteUsers = () =>
  useOptimisticList<User, string[]>({
    key: qk.users,
    fn: (ids) => api.deleteUsers(ids),
    apply: (list, ids) => list.filter((u) => !ids.includes(u.id) || u.role === "owner"),
    success: (ids) => `Removed ${plural(ids.length, "user")}`,
  });

export const useMarkNotifications = () =>
  useOptimisticList<AppNotification, { ids: string[] | "all"; read?: boolean }>({
    key: qk.notifications,
    fn: ({ ids, read }) => api.markNotifications(ids, read ?? true),
    apply: (list, { ids, read = true }) => list.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, read } : n)),
  });

export const useClearNotifications = () =>
  useOptimisticList<AppNotification, void>({
    key: qk.notifications,
    fn: () => api.clearNotifications(),
    apply: (list) => list.filter((n) => !n.read),
    success: () => "Cleared read notifications",
  });
