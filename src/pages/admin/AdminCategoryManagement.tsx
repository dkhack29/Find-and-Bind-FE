import React, { useCallback, useEffect, useState } from "react";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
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
import { categoryService } from "@/services/category/categoryApi";
import { CategoriesEnum } from "@/services/category/categoryType";
import type { CategoryDto } from "@/services/category/categoryType";
import { PERMISSIONS, usePermissions } from "@/shared/helper/permission";

const TYPE_LABEL: Record<number, string> = {
  [CategoriesEnum.Food]: "Ẩm thực",
  [CategoriesEnum.Travel]: "Du lịch",
};

export default function AdminCategoryManagement() {
  const { showToast, refreshCategories } = useAppContext();
  const { can } = usePermissions();

  const [items, setItems] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryDto | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoriesEnum>(CategoriesEnum.Food);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<CategoryDto | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await categoryService.getAll();
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Category.getAll"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setType(CategoriesEnum.Food);
    setFormOpen(true);
  };

  const openEdit = (c: CategoryDto) => {
    setEditing(c);
    setName(c.name);
    setType(c.type);
    setFormOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast("Tên danh mục không được để trống", "warning");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await categoryService.update(editing.id, { name: trimmed, type });
        showToast("Đã cập nhật danh mục", "success");
      } else {
        await categoryService.create({ name: trimmed, type });
        showToast("Đã tạo danh mục", "success");
      }
      setFormOpen(false);
      await load();
      refreshCategories();
    } catch (err) {
      showToast(getErrorMessage(err, "Category.save"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await categoryService.remove(deleting.id);
      showToast(`Đã xoá danh mục "${deleting.name}"`, "success");
      setDeleting(null);
      await load();
      refreshCategories();
    } catch (err) {
      showToast(getErrorMessage(err, "Category.remove"), "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <AdminShell
      title="Quản lý danh mục"
      subtitle={`${items.length} danh mục`}
      icon={<FolderTree size={16} />}
      requiredPermissions={[
        PERMISSIONS.CategoryCreate,
        PERMISSIONS.CategoryUpdate,
        PERMISSIONS.CategoryDelete,
      ]}
      action={
        can(PERMISSIONS.CategoryCreate) ? (
          <button
            onClick={openCreate}
            className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center active:scale-95 shrink-0"
            aria-label="Thêm danh mục"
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
      ) : items.length === 0 ? (
        <EmptyBlock label="Chưa có danh mục nào" />
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <FolderTree size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-black text-slate-900 text-sm truncate">
                  {c.name}
                </h4>
                <p className="text-[10px] font-semibold text-slate-400">
                  {TYPE_LABEL[c.type] ?? "Khác"} · {c.locationCount} địa điểm
                </p>
              </div>
              {can(PERMISSIONS.CategoryUpdate) && (
                <button
                  onClick={() => openEdit(c)}
                  className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center active:scale-95"
                  aria-label="Sửa danh mục"
                >
                  <Pencil size={14} />
                </button>
              )}
              {can(PERMISSIONS.CategoryDelete) && (
                <button
                  onClick={() => setDeleting(c)}
                  className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center active:scale-95"
                  aria-label="Xoá danh mục"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <BottomSheet
        open={formOpen}
        title={editing ? "Sửa danh mục" : "Thêm danh mục"}
        onClose={() => !saving && setFormOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel>Tên danh mục</FieldLabel>
            <input
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Quán cà phê"
              className={inputClass}
              autoFocus
            />
          </div>
          <div>
            <FieldLabel>Loại</FieldLabel>
            <select
              value={type}
              onChange={(e) => setType(Number(e.target.value) as CategoriesEnum)}
              className={inputClass}
            >
              <option value={CategoriesEnum.Food}>Ẩm thực</option>
              <option value={CategoriesEnum.Travel}>Du lịch</option>
            </select>
          </div>
          <PrimaryButton onClick={handleSave} loading={saving} className="w-full">
            {editing ? "Lưu thay đổi" : "Tạo danh mục"}
          </PrimaryButton>
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={!!deleting}
        title="Xoá danh mục"
        message={
          <>
            Xoá danh mục <b>{deleting?.name}</b>? Không thể xoá khi vẫn còn địa
            điểm đang dùng danh mục này.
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
