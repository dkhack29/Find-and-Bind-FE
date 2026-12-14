import React, { useState } from "react";
import { Check, Search, Save, UserRound } from "lucide-react";
import {
  AdminShell,
  EmptyBlock,
  FieldLabel,
  PrimaryButton,
  getErrorMessage,
  inputClass,
} from "@/components/admin/AdminUi";
import { useAppContext } from "@/context/AppContext";
import { roleService } from "@/services/role/roleApi";
import { userService } from "@/services/user/userApi";
import type { RoleDto, UserRolesDto } from "@/services/role/roleType";
import type { UserProfileDto } from "@/services/user/userType";
import { PERMISSIONS, usePermissions } from "@/shared/helper/permission";
import { cn } from "@/App";

export default function AdminUserRoles() {
  const { showToast } = useAppContext();
  const { can } = usePermissions();

  const [idInput, setIdInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [userRoles, setUserRoles] = useState<UserRolesDto | null>(null);
  const [allRoles, setAllRoles] = useState<RoleDto[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const canAssign =
    can(PERMISSIONS.RoleAssignToUser) && can(PERMISSIONS.RoleView);

  const applyUserRoles = (data: UserRolesDto, roles: RoleDto[]) => {
    setUserRoles(data);
    const names = new Set(data.roles.map((r) => r.toLowerCase()));
    setSelected(
      new Set(
        roles.filter((r) => names.has(r.name.toLowerCase())).map((r) => r.id),
      ),
    );
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const userId = Number(idInput.trim());
    if (!Number.isInteger(userId) || userId <= 0) {
      showToast(
        "Vui lòng nhập ID người dùng hợp lệ (số nguyên dương)",
        "warning",
      );
      return;
    }
    setSearching(true);
    setProfile(null);
    setUserRoles(null);
    try {
      const [rolesRes, userRolesRes] = await Promise.all([
        can(PERMISSIONS.RoleView)
          ? roleService.getAll()
          : Promise.resolve({ data: [] as RoleDto[] }),
        roleService.getUserRoles(userId),
      ]);
      const roles = Array.isArray(rolesRes?.data) ? rolesRes.data : [];
      setAllRoles(roles);
      applyUserRoles(userRolesRes.data, roles);

      // Hồ sơ công khai chỉ để hiển thị tên/ảnh, lỗi thì bỏ qua.
      userService
        .getPublicProfile(userId)
        .then((p) => setProfile(p?.data ?? null))
        .catch(() => setProfile(null));
    } catch (err) {
      showToast(getErrorMessage(err, "UserRoles.search"), "error");
    } finally {
      setSearching(false);
    }
  };

  const toggle = (roleId: number) => {
    if (!canAssign) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(roleId)) next.delete(roleId);
      else next.add(roleId);
      return next;
    });
  };

  const currentIds = new Set(
    allRoles
      .filter((r) =>
        userRoles?.roles.some((n) => n.toLowerCase() === r.name.toLowerCase()),
      )
      .map((r) => r.id),
  );
  const dirty =
    selected.size !== currentIds.size ||
    Array.from(selected).some((id) => !currentIds.has(id));

  const handleSave = async () => {
    if (!userRoles) return;
    if (selected.size === 0) {
      showToast("Người dùng phải có ít nhất 1 vai trò", "warning");
      return;
    }
    setSaving(true);
    try {
      const res = await roleService.assignRolesToUser(userRoles.userId, {
        roleIds: Array.from(selected),
      });
      if (res?.data) applyUserRoles(res.data, allRoles);
      showToast(
        "Đã cập nhật vai trò. Quyền mới có hiệu lực khi người dùng đăng nhập lại hoặc token được làm mới.",
        "success",
      );
      // Số lượng user của role đã đổi => nạp lại danh sách role.
      roleService
        .getAll()
        .then((r) => Array.isArray(r?.data) && setAllRoles(r.data))
        .catch(() => undefined);
    } catch (err) {
      showToast(getErrorMessage(err, "UserRoles.save"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Vai trò người dùng"
      subtitle="Tra cứu theo ID và gán vai trò"
      requiredPermissions={[
        PERMISSIONS.RoleViewUserRoles,
        PERMISSIONS.RoleAssignToUser,
      ]}
      icon={<UserRound size={16} />}
    >
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3"
      >
        <div>
          <FieldLabel>ID người dùng</FieldLabel>
          <input
            value={idInput}
            onChange={(e) => setIdInput(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            placeholder="VD: 12"
            className={inputClass}
          />
        </div>
        <PrimaryButton type="submit" loading={searching} className="w-full">
          <Search size={14} /> Tra cứu
        </PrimaryButton>
        <p className="text-[10px] font-medium text-slate-400 leading-snug">
          Hệ thống chưa có API liệt kê toàn bộ người dùng nên cần nhập ID cụ
          thể.
        </p>
      </form>

      {!userRoles ? (
        <EmptyBlock label="Nhập ID người dùng để xem và chỉnh vai trò" />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-3">
            {profile?.avatar ? (
              <img
                src={profile.avatar}
                alt=""
                className="w-12 h-12 rounded-full object-cover bg-slate-100"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <UserRound size={20} />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-black text-slate-900 truncate">
                {profile?.fullName || "(Chưa có tên)"}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 truncate">
                {userRoles.email}
              </p>
              <p className="text-[10px] font-semibold text-slate-400">
                ID #{userRoles.userId}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {userRoles.roles.map((r) => (
              <span
                key={r}
                className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] font-black px-2 py-1 rounded-lg"
              >
                {r}
              </span>
            ))}
          </div>

          {allRoles.length === 0 ? (
            <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
              Cần quyền &quot;Xem vai trò&quot; để tải danh sách vai trò có thể
              gán.
            </p>
          ) : (
            <div>
              <FieldLabel>Vai trò (ghi đè toàn bộ)</FieldLabel>
              <div className="border border-slate-100 rounded-2xl divide-y divide-slate-50 overflow-hidden">
                {allRoles.map((role) => {
                  const checked = selected.has(role.id);
                  return (
                    <button
                      key={role.id}
                      type="button"
                      disabled={!canAssign}
                      onClick={() => toggle(role.id)}
                      className="w-full px-4 py-3 flex items-center gap-3 text-left disabled:cursor-default"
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
                      <span className="text-xs font-bold text-slate-800 flex-1">
                        {role.name}
                      </span>
                      {role.isSystemRole && (
                        <span className="text-[9px] font-black uppercase text-slate-400">
                          Hệ thống
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {canAssign && allRoles.length > 0 && (
            <PrimaryButton
              onClick={handleSave}
              loading={saving}
              disabled={!dirty}
              className="w-full"
            >
              <Save size={14} /> {dirty ? "Lưu vai trò" : "Chưa có thay đổi"}
            </PrimaryButton>
          )}
        </div>
      )}
    </AdminShell>
  );
}
