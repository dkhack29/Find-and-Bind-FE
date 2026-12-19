import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Database,
  FolderTree,
  KeyRound,
  MapPin,
  Shield,
  ShieldCheck,
  Users,
  LayoutDashboard,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminUi";
import { useAppContext } from "@/context/AppContext";
import { PERMISSIONS, usePermissions } from "@/shared/helper/permission";

interface HubItem {
  to: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  tone: string;
  /** Hiện mục nếu có ít nhất 1 quyền trong danh sách. */
  permissions: readonly string[];
  /** Trang cũ kiểm tra theo role (không theo permission) => chỉ hiện cho các role này. */
  roles?: readonly string[];
}

const ITEMS: HubItem[] = [
  {
    to: "/admin/roles",
    title: "Quản lý vai trò",
    description: "Tạo, đổi tên, xoá vai trò và xem quyền hiện có",
    icon: <ShieldCheck size={18} />,
    tone: "bg-indigo-50 text-indigo-600",
    permissions: [PERMISSIONS.RoleView],
  },
  {
    to: "/admin/users",
    title: "Gán vai trò cho người dùng",
    description: "Tra cứu người dùng theo ID và cập nhật vai trò",
    icon: <Users size={18} />,
    tone: "bg-emerald-50 text-emerald-600",
    permissions: [PERMISSIONS.RoleViewUserRoles, PERMISSIONS.RoleAssignToUser],
  },
  {
    to: "/admin/categories",
    title: "Quản lý danh mục",
    description: "Thêm, sửa, xoá danh mục địa điểm",
    icon: <FolderTree size={18} />,
    tone: "bg-amber-50 text-amber-600",
    permissions: [
      PERMISSIONS.CategoryCreate,
      PERMISSIONS.CategoryUpdate,
      PERMISSIONS.CategoryDelete,
    ],
  },
  {
    to: "/admin/locations",
    title: "Quản lý địa điểm",
    description: "Tìm kiếm, thêm, sửa, xoá địa điểm",
    icon: <MapPin size={18} />,
    tone: "bg-rose-50 text-rose-600",
    permissions: [
      PERMISSIONS.LocationCreate,
      PERMISSIONS.LocationUpdate,
      PERMISSIONS.LocationDelete,
    ],
  },
  {
    to: "/admin/poi",
    title: "Rà soát dữ liệu địa điểm",
    description: "Theo dõi địa điểm quá hạn cập nhật, phân loại POI",
    icon: <Database size={18} />,
    tone: "bg-purple-50 text-purple-600",
    permissions: [],
    roles: ["admin"],
  },
  {
    to: "/admin/dispatch",
    title: "Console điều phối",
    description: "Xử lý báo cáo, khiếu nại và địa điểm cứu hộ",
    icon: <Shield size={18} />,
    tone: "bg-sky-50 text-sky-600",
    permissions: [],
    roles: ["admin", "moderator"],
  },
];

export default function AdminHub() {
  const navigate = useNavigate();
  const { role } = useAppContext();
  const { canAny, isAdmin, granted } = usePermissions();
  const visible = ITEMS.filter((i) =>
    i.roles ? i.roles.includes(role) : canAny(i.permissions),
  );

  return (
    <AdminShell
      title="Trung tâm quản trị"
      subtitle="Chọn mô-đun cần quản lý"
      icon={<LayoutDashboard size={16} />}
      backTo="/profile"
    >
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <KeyRound size={18} />
        </div>
        <div>
          <p className="text-xs font-black text-slate-800">
            {isAdmin ? "Quản trị viên (toàn quyền)" : "Quyền được cấp"}
          </p>
          <p className="text-[10px] font-semibold text-slate-400">
            {isAdmin
              ? "Admin luôn có đầy đủ các quyền của hệ thống"
              : `${granted.size} quyền trong phiên đăng nhập hiện tại`}
          </p>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-3xl py-10 text-center text-xs font-semibold text-slate-400">
          Tài khoản của bạn chưa có quyền quản trị nào.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <div
              key={item.to}
              onClick={() => navigate(item.to)}
              className="bg-white px-5 py-4 rounded-[20px] flex justify-between items-center shadow-sm border border-slate-100 cursor-pointer hover:border-indigo-100 transition-colors active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.tone}`}
                >
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800">
                    {item.title}
                  </p>
                  <p className="text-[10px] font-medium text-slate-400 leading-snug">
                    {item.description}
                  </p>
                </div>
              </div>
              <div className="text-slate-300 font-black px-2">&rsaquo;</div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
