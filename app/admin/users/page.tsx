"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import {
  formatDate,
  USER_ROLE_LABEL,
  USER_ROLE_STYLE,
} from "@/lib/format";
import type { AdminUser, AdminUserDetail, Pagination, UserRole } from "@/types/api";
import { Badge, Input } from "@/components/ui/FormFields";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

function AdminUsersContent() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["admin-user-detail", selectedUserId],
    enabled: Boolean(selectedUserId),
    queryFn: () =>
      apiFetch<AdminUserDetail>(
        `/api/admin/users/${encodeURIComponent(selectedUserId!)}`,
        { auth: "required" },
      ),
  });

  const query = useQuery({
    queryKey: ["admin-users", q, roleFilter, page],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: "20" });
      if (q.trim()) sp.set("q", q.trim());
      if (roleFilter) sp.set("role", roleFilter);
      return apiFetch<{ users: AdminUser[]; pagination: Pagination }>(
        `/api/admin/users?${sp.toString()}`,
        { auth: "required" },
      );
    },
  });

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setUpdatingId(userId);
    try {
      await apiFetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        auth: "required",
        body: { role },
      });
      toast.success("تم تحديث صلاحية المستخدم");
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const users = query.data?.users ?? [];
  const pagination = query.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          المستخدمين والصلاحيات
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          تحكم في صلاحيات العملاء ومديري المنتجات والمديرين
        </p>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-sand-deep/75 bg-surface p-3.5">
        <div className="relative min-w-52 flex-1">
          <Input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث بالاسم أو البريد..."
            className="h-10 ps-9"
          />
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-xs font-bold text-charcoal"
        >
          <option value="">كل الصلاحيات</option>
          <option value="user">عميل</option>
          <option value="manager">مدير منتجات</option>
          <option value="admin">مدير المتجر</option>
        </select>
      </div>

      {query.isLoading && <Spinner />}
      {query.isError && (
        <ErrorState
          message={getArabicErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.data && users.length === 0 && (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="لا يوجد مستخدمين مطابقين"
        />
      )}

      {users.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-sand-deep/75 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-sm">
              <thead className="border-b border-sand bg-sand-light/60 text-xs text-charcoal-soft">
                <tr>
                  <th className="px-4 py-3 text-start font-bold">المستخدم</th>
                  <th className="px-4 py-3 text-start font-bold">البريد</th>
                  <th className="px-4 py-3 text-start font-bold">الصلاحية الحالية</th>
                  <th className="px-4 py-3 text-start font-bold">تاريخ التسجيل</th>
                  <th className="px-4 py-3 text-end font-bold">تغيير الصلاحية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-cream/60">
                      <td className="px-4 py-3 font-bold text-charcoal">
                        {u.name}
                        {isSelf && (
                          <span className="ms-1.5 text-[11px] font-semibold text-clay-dark">
                            (أنت)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-charcoal-muted" dir="ltr">
                        {u.email}
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={USER_ROLE_STYLE[u.role]}>
                          {USER_ROLE_LABEL[u.role]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-muted">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            value={u.role}
                            disabled={isSelf || updatingId === u.id}
                            onChange={(e) =>
                              void handleRoleChange(u.id, e.target.value as UserRole)
                            }
                            className="h-9 rounded-xl border border-sand-deep bg-cream px-2.5 text-xs font-bold text-charcoal disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label={`تغيير صلاحية ${u.name}`}
                          >
                            <option value="user">عميل</option>
                            <option value="manager">مدير منتجات</option>
                            <option value="admin">مدير المتجر</option>
                          </select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedUserId(u.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>تفاصيل</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            السابق
          </Button>
          <span className="px-3 text-sm font-bold">
            صفحة {pagination.page} من {pagination.pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            التالي
          </Button>
        </div>
      )}

      {/* User Detail Modal */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-sand-deep bg-cream p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-sand-deep pb-3">
              <h2 className="text-lg font-extrabold text-charcoal">
                تفاصيل المستخدم
              </h2>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl hover:bg-sand"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailQuery.isLoading && <Spinner />}
            {detailQuery.isError && (
              <ErrorState
                message={getArabicErrorMessage(detailQuery.error)}
                onRetry={() => void detailQuery.refetch()}
              />
            )}

            {detailQuery.data && (
              <div className="space-y-4 text-sm">
                <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                  <p className="text-base font-extrabold text-charcoal">
                    {detailQuery.data.user.name}
                  </p>
                  <p className="font-mono text-xs text-charcoal-muted" dir="ltr">
                    {detailQuery.data.user.email}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge className={USER_ROLE_STYLE[detailQuery.data.user.role]}>
                      {USER_ROLE_LABEL[detailQuery.data.user.role]}
                    </Badge>
                    {detailQuery.data.profile?.phone && (
                      <span className="font-mono text-xs text-charcoal-muted" dir="ltr">
                        {detailQuery.data.profile.phone}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-sand-deep bg-surface p-4 text-center">
                    <p className="text-xs font-bold text-charcoal-soft">الطلبات</p>
                    <p className="mt-1 text-2xl font-extrabold text-clay-dark">
                      {detailQuery.data.stats.orderCount}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-sand-deep bg-surface p-4 text-center">
                    <p className="text-xs font-bold text-charcoal-soft">التعليقات</p>
                    <p className="mt-1 text-2xl font-extrabold text-charcoal">
                      {detailQuery.data.stats.reviewCount}
                    </p>
                  </div>
                </div>

                {detailQuery.data.profile?.addresses &&
                  detailQuery.data.profile.addresses.length > 0 && (
                    <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                      <p className="mb-2 text-xs font-bold text-charcoal-soft">
                        العناوين المحفوظة ({detailQuery.data.profile.addresses.length})
                      </p>
                      <ul className="space-y-2 text-xs text-charcoal-muted">
                        {detailQuery.data.profile.addresses.map((a, i) => (
                          <li key={a._id ?? i} className="rounded-xl bg-sand-light p-2.5">
                            <p className="font-bold text-charcoal">
                              {a.label} — {a.governorate} / {a.city}
                            </p>
                            <p>{a.address}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <AdminUsersContent />
    </AuthGuard>
  );
}
