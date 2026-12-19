import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  KeyRound,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import {
  AdminShell,
  BottomSheet,
  ConfirmSheet,
  EmptyBlock,
  ErrorBlock,
  FieldLabel,
  LoadingBlock,
  PrimaryButton,
  getErrorMessage,
  inputClass,
} from "@/components/admin/AdminUi";
import { useAppContext } from "@/context/AppContext";
import { roleService } from "@/services/role/roleApi";
import type { RoleDto } from "@/services/role/roleType";
import { PERMISSIONS, usePermissions } from "@/shared/helper/permission";

export default function AdminRoleManagement() {
  const navigate = useNavigate();
  const { showToast } = useAppContext();
  const { can } = usePermissions();

  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form tạo / sửa: editing === null => tạo mới
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RoleDto | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<RoleDto | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await roleService.getAll();
      setRoles(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Role.getAll"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sorted = useMemo(
    () =>
      [...roles].sort((a, b) => {
        if (a.isSystemRole !== b.isSystemRole) return a.isSystemRole ? -1 : 1;
        return a.name.localeCompare(b.name);
      }),
    [roles],
  );

  const openCreate = () => {
    setEditing(null);
    setName("");
    setFormOpen(true);
  };

  const openEdit = (role: RoleDto) => {
    setEditing(role);
    setName(role.name);
    setFormOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast("Tên vai trò không được để trống", "warning");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await roleService.update(editing.id, { name: trimmed });
        showToast("Đã cập nhật vai trò", "success");
      } else {
        const res = await roleService.create({ name: trimmed });
        showToast("Đã tạo vai trò. Hãy gán quyền cho vai trò này.", "success");
        setFormOpen(false);
        await load();
        // Role mới chưa có quyền nào => chuyển luôn tới màn gán quyền.
        if (res?.data?.id && can(PERMISSIONS.RoleViewPermissions)) {
          navigate(`/admin/roles/${res.data.id}/permissions`);
        }
        return;
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, "Role.save"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await roleService.remove(deleting.id);
      showToast(`Đã xoá vai trò "${deleting.name}"`, "success");
      setDeleting(null);
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, "Role.remove"), "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <AdminShell
      title="Quản lý vai trò"
      subtitle={`${roles.length} vai trò trong hệ thống`}
      requiredPermissions={[PERMISSIONS.RoleView]}
      action={
        can(PERMISSIONS.RoleCreate) ? (
          <button
            onClick={openCreate}
            className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center active:scale-95 shrink-0"
            aria-label="Thêm vai trò"
          >
            <Plus size={18} />
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={load} />
      ) : sorted.length === 0 ? (
        <EmptyBlock label="Chưa có vai trò nào" />
      ) : (
        <div className="space-y-3">
          {sorted.map((role) => (
            <div
              key={role.id}
              className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-slate-900 text-sm truncate">
                      {role.name}
                    </h4>
                    <p className="text-[10px] font-semibold text-slate-400">
                      ID #{role.id}
                    </p>
                  </div>
                </div>
                {role.isSystemRole && (
                  <span className="bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-black uppercase px-2 py-1 rounded-lg flex items-center gap-1 shrink-0">
                    <Lock size={10} /> Hệ thống
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-50 rounded-2xl px-3 py-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase">
                    Người dùng
                  </p>
                  <p className="text-sm font-black text-slate-800 flex items-center gap-1">
                    <Users size={12} className="text-slate-400" />
                    {role.userCount}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-2xl px-3 py-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase">
                    Quyền
                  </p>
                  <p className="text-sm font-black text-slate-800 flex items-center gap-1">
                    <KeyRound size={12} className="text-slate-400" />
                    {role.permissions.length}
                  </p>
                </div>
              </div>

              {role.permissions.length === 0 && (
                <p className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                  Vai trò này chưa có quyền nào nên chưa dùng được chức năng gì.
                </p>
              )}

              <div className="flex gap-2 pt-1 border-t border-slate-50">
                {can(PERMISSIONS.RoleViewPermissions) && (
                  <button
                    onClick={() =>
                      navigate(`/admin/roles/${role.id}/permissions`)
                    }
                    className="flex-1 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-[10px] rounded-xl flex items-center justify-center gap-1 active:scale-95"
                  >
                    <KeyRound size={12} /> Phân quyền
                  </button>
                )}
                {can(PERMISSIONS.RoleUpdate) && !role.isSystemRole && (
                  <button
                    onClick={() => openEdit(role)}
                    className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-xl flex items-center justify-center gap-1 active:scale-95"
                  >
                    <Pencil size={12} /> Đổi tên
                  </button>
                )}
                {can(PERMISSIONS.RoleDelete) && !role.isSystemRole && (
                  <button
                    onClick={() => setDeleting(role)}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[10px] rounded-xl flex items-center justify-center active:scale-95"
                    aria-label="Xoá vai trò"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <BottomSheet
        open={formOpen}
        title={editing ? "Đổi tên vai trò" : "Thêm vai trò mới"}
        onClose={() => !saving && setFormOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel>Tên vai trò</FieldLabel>
            <input
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Biên tập viên"
              className={inputClass}
              autoFocus
            />
          </div>
          <PrimaryButton onClick={handleSave} loading={saving} className="w-full">
            {editing ? "Lưu thay đổi" : "Tạo vai trò"}
          </PrimaryButton>
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={!!deleting}
        title="Xoá vai trò"
        message={
          <>
            Bạn chắc chắn muốn xoá vai trò <b>{deleting?.name}</b>? Không thể
            xoá nếu vẫn còn người dùng đang giữ vai trò này.
          </>
        }
        confirmLabel="Xoá"
        danger
        loading={deleteBusy}
        onConfirm={handleDelete}
        onClose={() => !deleteBusy && setDeleting(null)}
      />
    </AdminShell>
  );
}
