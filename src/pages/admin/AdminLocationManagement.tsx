import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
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
import { categoryService } from "@/services/category/categoryApi";
import type { CategoryDto } from "@/services/category/categoryType";
import { locationService } from "@/services/location/locationApi";
import type { LocationListDto } from "@/services/location/locationType";
import { PERMISSIONS, usePermissions } from "@/shared/helper/permission";

const PAGE_SIZE = 10;

interface FormState {
  name: string;
  description: string;
  address: string;
  categoryId: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  description: "",
  address: "",
  categoryId: "",
};

export default function AdminLocationManagement() {
  const { showToast, refreshPlaces } = useAppContext();
  const { can } = usePermissions();

  const [items, setItems] = useState<LocationListDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [categories, setCategories] = useState<CategoryDto[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<LocationListDto | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    categoryService
      .getAll()
      .then((res) => setCategories(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setCategories([]));
  }, []);

  // Debounce ô tìm kiếm
  useEffect(() => {
    const t = setTimeout(() => {
      setKeyword(keywordInput.trim());
      setPageIndex(1);
    }, 400);
    return () => clearTimeout(t);
  }, [keywordInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await locationService.getAll({
        pageIndex,
        pageSize: PAGE_SIZE,
        keyword: keyword || undefined,
        categoryId: categoryFilter ? Number(categoryFilter) : undefined,
        sortBy: "newest",
      });
      setItems(Array.isArray(res?.data) ? res.data : []);
      setTotalCount(res?.totalCount ?? 0);
      setTotalPages(res?.totalPages ?? 0);
    } catch (err) {
      setError(getErrorMessage(err, "Location.getAll"));
    } finally {
      setLoading(false);
    }
  }, [pageIndex, keyword, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (key: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0] ? String(categories[0].id) : "" });
    setFormOpen(true);
  };

  const openEdit = async (loc: LocationListDto) => {
    setEditingId(loc.id);
    // Danh sách không có mô tả => nạp chi tiết để sửa đầy đủ.
    setForm({
      name: loc.name,
      description: "",
      address: loc.address,
      categoryId: String(loc.categoryId),
    });
    setFormOpen(true);
    setFormLoading(true);
    try {
      const res = await locationService.getById(loc.id);
      const d = res?.data;
      if (d) {
        setForm({
          name: d.name,
          description: d.description ?? "",
          address: d.address,
          categoryId: String(d.categoryId),
        });
      }
    } catch (err) {
      showToast(getErrorMessage(err, "Location.getById"), "error");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSave = async () => {
    const name = form.name.trim();
    const address = form.address.trim();
    if (!name || !address || !form.categoryId) {
      showToast("Vui lòng nhập tên, địa chỉ và chọn danh mục", "warning");
      return;
    }
    const payload = {
      name,
      address,
      description: form.description.trim(),
      categoryId: Number(form.categoryId),
    };
    setSaving(true);
    try {
      if (editingId !== null) {
        await locationService.update(editingId, payload);
        showToast("Đã cập nhật địa điểm", "success");
      } else {
        await locationService.create(payload);
        showToast("Đã tạo địa điểm", "success");
      }
      setFormOpen(false);
      await load();
      refreshPlaces();
    } catch (err) {
      showToast(getErrorMessage(err, "Location.save"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await locationService.remove(deleting.id);
      showToast(`Đã xoá địa điểm "${deleting.name}"`, "success");
      setDeleting(null);
      // Xoá phần tử cuối của trang => lùi 1 trang.
      if (items.length === 1 && pageIndex > 1) setPageIndex(pageIndex - 1);
      else await load();
      refreshPlaces();
    } catch (err) {
      showToast(getErrorMessage(err, "Location.remove"), "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <AdminShell
      title="Quản lý địa điểm"
      subtitle={`${totalCount} địa điểm`}
      icon={<MapPin size={16} />}
      requiredPermissions={[
        PERMISSIONS.LocationCreate,
        PERMISSIONS.LocationUpdate,
        PERMISSIONS.LocationDelete,
      ]}
      action={
        can(PERMISSIONS.LocationCreate) ? (
          <button
            onClick={openCreate}
            className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center active:scale-95 shrink-0"
            aria-label="Thêm địa điểm"
          >
            <Plus size={18} />
          </button>
        ) : undefined
      }
    >
      <div className="space-y-2">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo tên hoặc địa chỉ..."
            className={`${inputClass} pl-10`}
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPageIndex(1);
          }}
          className={inputClass}
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyBlock label="Không tìm thấy địa điểm nào" />
      ) : (
        <div className="space-y-3">
          {items.map((loc) => (
            <div
              key={loc.id}
              className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-black text-slate-900 text-sm leading-snug">
                    {loc.name}
                  </h4>
                  <p className="text-xs text-slate-500 font-medium leading-snug">
                    {loc.address}
                  </p>
                </div>
                <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-[9px] font-black uppercase px-2 py-1 rounded-lg shrink-0">
                  {loc.categoryName}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400">
                <span className="flex items-center gap-1 text-amber-500">
                  <Star size={11} fill="currentColor" />
                  {loc.averageRating?.toFixed(1) ?? "0.0"}
                </span>
                <span>{loc.reviewCount ?? 0} đánh giá</span>
                <span>ID #{loc.id}</span>
              </div>
              {(can(PERMISSIONS.LocationUpdate) ||
                can(PERMISSIONS.LocationDelete)) && (
                <div className="flex gap-2 pt-2 border-t border-slate-50">
                  {can(PERMISSIONS.LocationUpdate) && (
                    <button
                      onClick={() => openEdit(loc)}
                      className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-xl flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Pencil size={12} /> Sửa
                    </button>
                  )}
                  {can(PERMISSIONS.LocationDelete) && (
                    <button
                      onClick={() => setDeleting(loc)}
                      className="flex-1 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[10px] rounded-xl flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Trash2 size={12} /> Xoá
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                disabled={pageIndex <= 1}
                onClick={() => setPageIndex((p) => p - 1)}
                className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center disabled:opacity-40 active:scale-95"
                aria-label="Trang trước"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-bold text-slate-500">
                Trang {pageIndex}/{totalPages}
              </span>
              <button
                disabled={pageIndex >= totalPages}
                onClick={() => setPageIndex((p) => p + 1)}
                className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center disabled:opacity-40 active:scale-95"
                aria-label="Trang sau"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      <BottomSheet
        open={formOpen}
        title={editingId !== null ? "Sửa địa điểm" : "Thêm địa điểm"}
        onClose={() => !saving && setFormOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel>Tên địa điểm</FieldLabel>
            <input
              value={form.name}
              maxLength={200}
              onChange={(e) => setField("name", e.target.value)}
              className={inputClass}
              disabled={formLoading}
            />
          </div>
          <div>
            <FieldLabel>Địa chỉ</FieldLabel>
            <input
              value={form.address}
              maxLength={500}
              onChange={(e) => setField("address", e.target.value)}
              className={inputClass}
              disabled={formLoading}
            />
          </div>
          <div>
            <FieldLabel>Danh mục</FieldLabel>
            <select
              value={form.categoryId}
              onChange={(e) => setField("categoryId", e.target.value)}
              className={inputClass}
              disabled={formLoading}
            >
              <option value="" disabled>
                Chọn danh mục
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Mô tả</FieldLabel>
            <textarea
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              rows={4}
              className={inputClass}
              disabled={formLoading}
            />
          </div>
          <PrimaryButton
            onClick={handleSave}
            loading={saving}
            disabled={formLoading}
            className="w-full"
          >
            {editingId !== null ? "Lưu thay đổi" : "Tạo địa điểm"}
          </PrimaryButton>
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={!!deleting}
        title="Xoá địa điểm"
        message={
          <>
            Bạn chắc chắn muốn xoá địa điểm <b>{deleting?.name}</b>?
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
