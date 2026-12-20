"use client";
import { Ban, Crown, KeyRound, MoreHorizontal, ShieldCheck, Trash2, UserCheck, UserPlus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { DataTable, type BulkAction, type Column, type FilterDef } from "@/components/ui/data-table";
import { Avatar, Button, ConfirmDialog, Drawer, MenuItem, PageHeader, Pill, Popover, StatusPill } from "@/components/ui/primitives";
import { useNow } from "@/lib/hooks";
import { useDeleteUsers, useUpdateUsers, useUsers } from "@/lib/queries";
import { toast } from "@/lib/toast";
import type { Role, User, UserStatus } from "@/lib/types";
import { cn, fmtCurrency, fmtDate, hueGradient, timeAgo } from "@/lib/utils";

const ROLES: Role[] = ["owner", "admin", "editor", "moderator", "viewer"];
const STATUSES: UserStatus[] = ["active", "away", "invited", "suspended"];

export function UsersView() {
  const { data, isLoading } = useUsers();
  const update = useUpdateUsers();
  const del = useDeleteUsers();
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("id");
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const now = useNow(30000);
  const open = useMemo(() => data?.find((u) => u.id === openId) ?? null, [data, openId]);
  const setOpen = useCallback((u: User | null) => router.replace(u ? `/users?id=${u.id}` : "/users", { scroll: false }), [router]);
  const patch = useCallback((ids: string[], p: Partial<User>) => update.mutate({ ids: ids.filter((id) => data?.find((u) => u.id === id)?.role !== "owner" || !p.role), patch: p }), [update, data]);

  const roleCounts = useMemo(() => {
    const m: Record<string, number> = {};
    data?.forEach((u) => (m[u.role] = (m[u.role] ?? 0) + 1));
    return m;
  }, [data]);

  const columns = useMemo<Column<User>[]>(
    () => [
      {
        id: "name",
        header: "User",
        sort: (u) => u.name,
        cell: (u) => (
          <div className="flex min-w-[220px] items-center gap-3">
            <div className="relative">
              <Avatar name={u.name} hue={u.hue} size={34} />
              {Date.now() - new Date(u.lastActiveAt).getTime() < 15 * 60_000 && <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-ok ring-2 ring-ink" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate font-medium">
                {u.name} {u.role === "owner" && <Crown className="size-3.5 text-warn" />}
              </div>
              <div className="truncate font-mono text-[10.5px] text-dim">@{u.handle}</div>
            </div>
          </div>
        ),
      },
      {
        id: "role",
        header: "Role",
        sort: (u) => ROLES.indexOf(u.role),
        cell: (u) =>
          u.role === "owner" ? (
            <StatusPill value="owner" />
          ) : (
            <select
              value={u.role}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => patch([u.id], { role: e.target.value as Role })}
              className="h-7 rounded-[3px] bg-white/[0.05] px-2 text-xs font-semibold capitalize text-web outline-none ring-1 ring-inset ring-white/10 hover:ring-accent/50"
              aria-label={`Role for ${u.name}`}
            >
              {ROLES.filter((r) => r !== "owner").map((r) => (
                <option key={r} value={r} className="bg-panel capitalize">
                  {r}
                </option>
              ))}
            </select>
          ),
      },
      { id: "status", header: "Status", sort: (u) => u.status, cell: (u) => <StatusPill value={u.status} /> },
      { id: "universe", header: "Universe", sort: (u) => u.universe, hideBelow: "xl", cell: (u) => <span className="font-mono text-[11.5px] text-muted">{u.universe}</span> },
      { id: "spent", header: "Spent", align: "right", sort: (u) => u.spent, hideBelow: "lg", cell: (u) => <span className="font-mono text-[13px]">{fmtCurrency(u.spent)}</span> },
      { id: "active", header: "Last active", sort: (u) => u.lastActiveAt, hideBelow: "lg", cell: (u) => <span className="whitespace-nowrap font-mono text-[11.5px] text-muted">{timeAgo(u.lastActiveAt, now)}</span> },
    ],
    [now, patch],
  );

  const filters = useMemo<FilterDef<User>[]>(
    () => [
      { id: "role", label: "Role", get: (u) => u.role, options: ROLES.map((s) => ({ value: s, label: s })) },
      { id: "status", label: "Status", get: (u) => u.status, options: STATUSES.map((s) => ({ value: s, label: s })) },
      { id: "2fa", label: "2FA", get: (u) => (u.twoFactor ? "on" : "off"), options: [{ value: "on", label: "Enabled" }, { value: "off", label: "Disabled" }] },
    ],
    [],
  );

  const bulk = useMemo<BulkAction[]>(
    () => [
      { id: "act", label: "Activate", icon: UserCheck, run: (ids) => patch(ids, { status: "active" }) },
      { id: "sus", label: "Suspend", icon: Ban, run: (ids) => patch(ids.filter((id) => data?.find((u) => u.id === id)?.role !== "owner"), { status: "suspended" }) },
      { id: "del", label: "Remove", icon: Trash2, tone: "danger", run: (ids) => setConfirm(ids) },
    ],
    [patch, data],
  );

  const searchText = useCallback((u: User) => `${u.name} ${u.handle} ${u.email} ${u.universe} ${u.role}`, []);
  const exportMap = useCallback((u: User) => ({ id: u.id, name: u.name, handle: u.handle, email: u.email, role: u.role, status: u.status, universe: u.universe, country: u.country, twoFactor: u.twoFactor, spent: u.spent, joined: u.joinedAt, lastActive: u.lastActiveAt }), []);

  return (
    <>
      <PageHeader
        issue="Issue #05 · Users"
        title="Hero Registry"
        description="Every hero across the Mythoria multiverse. Assign roles inline, suspend rogue agents, and inspect anyone's trading card."
        actions={
          <Button variant="primary" onClick={() => toast.success("Invite link copied", "Share it with your next recruit 🕷️")}>
            <UserPlus className="size-4" /> Invite hero
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ROLES.map((r) => (
          <div key={r} className="panel cut flex items-center justify-between p-3.5">
            <StatusPill value={r} />
            <span className="font-display text-2xl tabular-nums">{roleCounts[r] ?? "—"}</span>
          </div>
        ))}
      </div>

      <DataTable
        rows={data}
        loading={isLoading}
        columns={columns}
        filters={filters}
        searchText={searchText}
        searchPlaceholder="Search name, handle, email, universe…"
        bulkActions={bulk}
        onRowClick={setOpen}
        exportName="users"
        exportMap={exportMap}
        initialSort={{ id: "active", dir: "desc" }}
        rowActions={(u) => (
          <Popover
            align="right"
            trigger={({ toggle }) => (
              <Button size="icon" variant="ghost" onClick={toggle} aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            )}
          >
            {(close) => (
              <>
                <MenuItem icon={<UserCheck className="size-4" />} onClick={() => (setOpen(u), close())}>
                  View profile
                </MenuItem>
                {u.role !== "owner" &&
                  (u.status === "suspended" ? (
                    <MenuItem icon={<UserCheck className="size-4 text-ok" />} onClick={() => (patch([u.id], { status: "active" }), close())}>
                      Reactivate
                    </MenuItem>
                  ) : (
                    <MenuItem icon={<Ban className="size-4 text-warn" />} onClick={() => (patch([u.id], { status: "suspended" }), close())}>
                      Suspend
                    </MenuItem>
                  ))}
                <MenuItem icon={<KeyRound className="size-4" />} onClick={() => (toast.success("Password reset sent", u.email), close())}>
                  Reset password
                </MenuItem>
                {u.role !== "owner" && (
                  <MenuItem danger icon={<Trash2 className="size-4" />} onClick={() => (setConfirm([u.id]), close())}>
                    Remove
                  </MenuItem>
                )}
              </>
            )}
          </Popover>
        )}
        mobileCard={(u) => (
          <div className="flex items-center gap-3">
            <Avatar name={u.name} hue={u.hue} size={36} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{u.name}</div>
              <div className="truncate font-mono text-[10.5px] text-dim">
                @{u.handle} · {u.role} · {timeAgo(u.lastActiveAt, now)}
              </div>
            </div>
            <StatusPill value={u.status} />
          </div>
        )}
      />

      <Drawer open={Boolean(open)} onClose={() => setOpen(null)} kicker="Hero trading card" title={open?.name} width="max-w-md">
        {open && (
          <div className="space-y-5">
            {/* trading card */}
            <div className="relative overflow-hidden rounded-[6px] p-[2px]" style={{ background: hueGradient(open.hue) }}>
              <div className="halftone relative overflow-hidden rounded-[5px] bg-ink-2 p-5">
                <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(circle at 80% 0%, hsl(${open.hue} 90% 50% / .6), transparent 60%)` }} />
                <div className="relative flex items-start justify-between">
                  <Avatar name={open.name} hue={open.hue} size={72} />
                  <div className="text-right">
                    <div className="font-mono text-[10px] text-muted">{open.universe}</div>
                    <div className="sfx mt-1 rotate-6 text-xl">{open.role.toUpperCase()}!</div>
                  </div>
                </div>
                <div className="relative mt-4 font-display text-3xl tracking-wide">{open.name}</div>
                <div className="relative font-mono text-xs text-muted">@{open.handle}</div>
                <div className="relative mt-4 grid grid-cols-3 gap-2 text-center">
                  {[
                    ["Entries", open.entriesCount],
                    ["Orders", open.ordersCount],
                    ["Spent", fmtCurrency(open.spent, true)],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="rounded-[3px] bg-black/40 py-2 ring-1 ring-white/10">
                      <div className="font-display text-xl">{v}</div>
                      <div className="kicker text-[8.5px]">{k}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusPill value={open.status} />
              <Pill tone={open.twoFactor ? "green" : "amber"}>
                <ShieldCheck className="size-3" /> 2FA {open.twoFactor ? "on" : "off"}
              </Pill>
              <Pill>{open.country}</Pill>
            </div>

            {open.role !== "owner" && (
              <div>
                <div className="kicker mb-2">Role</div>
                <div className="flex flex-wrap gap-1.5">
                  {ROLES.filter((r) => r !== "owner").map((r) => (
                    <button key={r} onClick={() => patch([open.id], { role: r })} className={cn("rounded-[3px] px-2.5 py-1.5 text-xs font-semibold capitalize ring-1 ring-inset transition-colors", open.role === r ? "bg-accent text-white ring-accent" : "text-muted ring-white/10 hover:text-web")}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Email</dt>
                <dd className="truncate">{open.email}</dd>
              </div>
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Joined</dt>
                <dd className="font-mono text-[13px]">{fmtDate(open.joinedAt)}</dd>
              </div>
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Last active</dt>
                <dd className="font-mono text-[13px]">{timeAgo(open.lastActiveAt, now)}</dd>
              </div>
              <div>
                <dt className="kicker mb-1 text-[9.5px]">User ID</dt>
                <dd className="truncate font-mono text-[13px]">{open.id}</dd>
              </div>
            </dl>

            {open.role !== "owner" && (
              <div className="flex gap-2">
                {open.status === "suspended" ? (
                  <Button size="sm" variant="primary" onClick={() => patch([open.id], { status: "active" })}>
                    <UserCheck className="size-3.5" /> Reactivate
                  </Button>
                ) : (
                  <Button size="sm" variant="subtle" onClick={() => patch([open.id], { status: "suspended" })}>
                    <Ban className="size-3.5" /> Suspend
                  </Button>
                )}
                <Button size="sm" variant="danger" className="ml-auto" onClick={() => setConfirm([open.id])}>
                  <Trash2 className="size-3.5" /> Remove
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) del.mutate(confirm);
          if (confirm?.includes(openId ?? "")) setOpen(null);
        }}
        title={`Remove ${confirm?.length === 1 ? "this hero" : `${confirm?.length} heroes`}?`}
        body="They'll lose access to Mythoria immediately. Owners are protected and will be skipped."
        confirmLabel="Remove"
      />
    </>
  );
}
