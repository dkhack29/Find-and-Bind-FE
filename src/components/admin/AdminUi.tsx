import React from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ChevronLeft, Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { AxiosError } from "axios";
import { cn } from "@/App";
import { throwErr } from "@/shared/helper/callApi";
import { usePermissions } from "@/shared/helper/permission";

/** Lấy thông điệp lỗi thân thiện từ lỗi axios/BE (ưu tiên `message` của BE). */
export function getErrorMessage(err: unknown, context = ""): string {
  if (err && typeof err === "object" && "isAxiosError" in err) {
    return throwErr(err as AxiosError<any>, context).message;
  }
  if (err instanceof Error) return err.message;
  return "Đã có lỗi xảy ra, vui lòng thử lại.";
}

/* ------------------------------------------------------------------ */
/*  Khung trang quản trị: header + kiểm tra quyền truy cập             */
/* ------------------------------------------------------------------ */

interface AdminShellProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  /** Đường dẫn khi bấm nút quay lại. Mặc định /admin. */
  backTo?: string;
  /** Hiện trang nếu người dùng có ÍT NHẤT 1 trong các quyền này. */
  requiredPermissions?: readonly string[];
  /** Nút hành động góc phải header (vd. nút "Thêm"). */
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({
  title,
  subtitle,
  icon,
  backTo = "/admin",
  requiredPermissions = [],
  action,
  children,
}: AdminShellProps) {
  const navigate = useNavigate();
  const { canAny } = usePermissions();
  const allowed = canAny(requiredPermissions);

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="absolute inset-0 z-40 bg-slate-50 overflow-y-auto no-scrollbar pb-24"
    >
      <div className="pt-12 px-6 pb-4 bg-white border-b border-slate-100 flex items-center gap-4 sticky top-0 z-10">
        <button
          onClick={() => navigate(backTo)}
          className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-600 active:scale-95 transition-transform shrink-0"
          aria-label="Quay lại"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1 text-left min-w-0">
          <h2 className="text-lg font-black text-slate-900 leading-none truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[10px] text-slate-400 font-semibold mt-1 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {action ??
          (icon && (
            <div className="w-8 h-8 rounded-full bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
              {icon}
            </div>
          ))}
      </div>

      {allowed ? (
        <div className="p-6 space-y-5 text-left">{children}</div>
      ) : (
        <div className="p-6">
          <div className="bg-white p-8 rounded-[32px] shadow-soft border border-slate-100 text-center">
            <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-black text-slate-900 mb-2">
              Quyền truy cập bị từ chối
            </h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mb-6">
              Tài khoản của bạn chưa được cấp quyền để sử dụng chức năng này.
              Hãy liên hệ Admin để được gán quyền phù hợp.
            </p>
            <button
              onClick={() => navigate(backTo)}
              className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl text-xs active:scale-95 transition-all"
            >
              Quay lại
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Bottom sheet + hộp thoại xác nhận                                  */
/* ------------------------------------------------------------------ */

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 bg-slate-900/50 flex items-end"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[32px] p-6 max-h-[88%] overflow-y-auto no-scrollbar text-left"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-black text-slate-900">{title}</h3>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center active:scale-95"
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel = "Xác nhận",
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      <p className="text-xs text-slate-600 font-medium leading-relaxed mb-5">
        {message}
      </p>
      <div className="flex gap-2">
        <button
          onClick={onClose}
          disabled={loading}
          className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs active:scale-95"
        >
          Huỷ
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className={cn(
            "flex-1 py-3 text-white font-bold rounded-xl text-xs active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60",
            danger ? "bg-rose-600" : "bg-indigo-600",
          )}
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}

/* ------------------------------------------------------------------ */
/*  Thành phần nhỏ dùng chung                                          */
/* ------------------------------------------------------------------ */

export const inputClass =
  "w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60";

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
      {children}
    </label>
  );
}

export function LoadingBlock({ label = "Đang tải..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-slate-400 text-xs font-semibold">
      <Loader2 size={16} className="animate-spin" /> {label}
    </div>
  );
}

export function EmptyBlock({ label }: { label: string }) {
  return (
    <div className="bg-white border border-dashed border-slate-200 rounded-3xl py-10 text-center text-xs font-semibold text-slate-400">
      {label}
    </div>
  );
}

export function ErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-xs font-semibold text-rose-600 flex items-start gap-2">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        {message}
        {onRetry && (
          <button onClick={onRetry} className="block mt-2 underline font-black">
            Thử lại
          </button>
        )}
      </div>
    </div>
  );
}

export function PrimaryButton({
  loading,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cn(
        "py-3 px-4 bg-indigo-600 text-white font-bold rounded-xl text-xs active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60",
        className,
      )}
    >
      {loading && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}
