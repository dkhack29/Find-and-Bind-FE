import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Info, Lock, Save } from "lucide-react";
import {
  AdminShell,
  ErrorBlock,
  LoadingBlock,
  PrimaryButton,
  getErrorMessage,
} from "@/components/admin/AdminUi";
import { useAppContext } from "@/context/AppContext";
import { roleService } from "@/services/role/roleApi";
import type { RoleDto } from "@/services/role/roleType";
import {
  PERMISSIONS,
  getPermissionGroupLabel,
  getPermissionLabel,
  parsePermission,
  usePermissions,
} from "@/shared/helper/permission";
import { cn } from "@/App";

export default function AdminRolePermissions() {
  const { id } = useParams<{ id: string }>();
  const roleId = Number(id);
  const { showToast } = useAppContext();
  const { can } = usePermissions();

  const [role, setRole] = useState<RoleDto | null>(null);
  const [available, setAvailable] = useState<string[]>([]);
  const [original, setOriginal] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(roleId)) {
      setError("Mã vai trò không hợp lệ.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [roleRes, availRes, permRes] = await Promise.all([
        roleService.getById(roleId),
        roleService.getAvailablePermissions(),
        roleService.getPermissions(roleId),
      ]);
      const current = new Set(permRes?.data ?? []);
      setRole(roleRes?.data ?? null);
      setAvailable(availRes?.data ?? []);
      setOriginal(current);
      setSelected(new Set(current));
    } catch (err) {
      setError(getErrorMessage(err, "Role.permissions"));
    } finally {
      setLoading(false);
    }
  }, [roleId]);

  useEffect(() => {
    load();
  }, [load]);

  // Nhóm theo module (Role, Category, Location, ...), giữ thứ tự BE trả về.
  const groups = useMemo(() => {
    const map = new Map<string, string[]>();
    available.forEach((code) => {
      const { group } = parsePermission(code);
      if (!map.has(group)) map.set(group, []);
      map.get(group)!.push(code);
    });
    return Array.from(map.entries());
  }, [available]);

  // Admin luôn có toàn bộ quyền và BE không cho sửa.
  const isAdminRole = role?.name.toLowerCase() === "admin";
  const editable = can(PERMISSIONS.RoleAssignPermissions) && !isAdminRole;

  const dirty =
    selected.size !== original.size ||
    Array.from(selected).some((p) => !original.has(p));

  const toggle = (code: string) => {
    if (!editable) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const toggleGroup = (codes: string[]) => {
    if (!editable) return;
    setSelected((prev) => {
      const next = new Set(prev);
      const allOn = codes.every((c) => next.has(c));
      codes.forEach((c) => (allOn ? next.delete(c) : next.add(c)));
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const permissions = available.filter((p) => selected.has(p));
      const res = await roleService.assignPermissions(roleId, { permissions });
      const saved = new Set(res?.data ?? permissions);
      setOriginal(saved);
      setSelected(new Set(saved));
      showToast(
        "Đã lưu quyền. Người dùng nhận quyền mới sau khi token được làm mới.",
        "success",
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Role.assignPermissions"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={role ? `Phân quyền: ${role.name}` : "Phân quyền vai trò"}
      subtitle={`${selected.size}/${available.length} quyền được cấp`}
      backTo="/admin/roles"
      requiredPermissions={[PERMISSIONS.RoleViewPermissions]}
    >
      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={load} />
      ) : (
        <>
          {isAdminRole && (
            <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 text-[11px] font-semibold text-slate-600 flex items-start gap-2">
              <Lock size={14} className="mt-0.5 shrink-0" />
              Vai trò Admin luôn có toàn bộ quyền và không thể chỉnh sửa.
            </div>
          )}
          {!isAdminRole && !editable && (
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-[11px] font-semibold text-amber-700 flex items-start gap-2">
              <Info size={14} className="mt-0.5 shrink-0" />
              Bạn chỉ có quyền xem. Cần quyền &quot;Gán quyền cho vai trò&quot;
              để chỉnh sửa.
            </div>
          )}

          {groups.map(([group, codes]) => {
            const onCount = codes.filter((c) => selected.has(c)).length;
            const allOn = onCount === codes.length;
            return (
              <div
                key={group}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden"
              >
                <div className="px-5 py-3 bg-slate-50 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black text-slate-800">
                      {getPermissionGroupLabel(group)}
                    </h4>
                    <p className="text-[10px] font-semibold text-slate-400">
                      {onCount}/{codes.length} quyền
                    </p>
                  </div>
                  {editable && (
                    <button
                      onClick={() => toggleGroup(codes)}
                      className="text-[10px] font-black text-indigo-600 px-3 py-1.5 bg-indigo-50 rounded-lg active:scale-95"
                    >
                      {allOn ? "Bỏ chọn hết" : "Chọn hết"}
                    </button>
                  )}
                </div>
                <div className="divide-y divide-slate-50">
                  {codes.map((code) => {
                    const checked = selected.has(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={!editable}
                        onClick={() => toggle(code)}
                        className="w-full px-5 py-3 flex items-center gap-3 text-left disabled:cursor-default"
                      >
                        <span
                          className={cn(
                            "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                            checked
                              ? "bg-indigo-600 border-indigo-600 text-white"
                              : "bg-white border-slate-300",
                          )}
                        >
                          {checked && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-slate-800">
                            {getPermissionLabel(code)}
                          </span>
                          <span className="block text-[10px] font-medium text-slate-400 truncate">
                            {code}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {editable && (
            <div className="sticky bottom-4">
              <PrimaryButton
                onClick={handleSave}
                loading={saving}
                disabled={!dirty}
                className="w-full shadow-lg py-3.5"
              >
                <Save size={14} /> {dirty ? "Lưu thay đổi" : "Chưa có thay đổi"}
              </PrimaryButton>
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
