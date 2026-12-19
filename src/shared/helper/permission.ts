import { useMemo } from "react";
import { useAppContext } from "@/context/AppContext";
import { getAccessToken } from "@/shared/helper/callApi";
import { getPermissionsFromToken } from "@/shared/helper/jwt";

/** Khớp Find_And_Bind_BE.src.Shared.Helper.Permission.PermissionConstants. */
export const PERMISSIONS = {
  RoleView: "Permission:Role.View",
  RoleCreate: "Permission:Role.Create",
  RoleUpdate: "Permission:Role.Update",
  RoleDelete: "Permission:Role.Delete",
  RoleViewPermissions: "Permission:Role.ViewPermissions",
  RoleAssignPermissions: "Permission:Role.AssignPermissions",
  RoleViewUserRoles: "Permission:Role.ViewUserRoles",
  RoleAssignToUser: "Permission:Role.AssignToUser",
  CategoryCreate: "Permission:Category.Create",
  CategoryUpdate: "Permission:Category.Update",
  CategoryDelete: "Permission:Category.Delete",
  LocationCreate: "Permission:Location.Create",
  LocationUpdate: "Permission:Location.Update",
  LocationDelete: "Permission:Location.Delete",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Nhãn nhóm quyền (phần ngay sau "Permission:"). */
export const PERMISSION_GROUP_LABELS: Record<string, string> = {
  Role: "Vai trò & phân quyền",
  Auth: "Xác thực",
  User: "Hồ sơ người dùng",
  Category: "Danh mục",
  Location: "Địa điểm",
  Review: "Đánh giá",
  Itinerary: "Lịch trình",
};

const ACTION_LABELS: Record<string, string> = {
  View: "Xem",
  Create: "Tạo mới",
  Update: "Cập nhật",
  Delete: "Xoá",
  ViewPermissions: "Xem quyền của vai trò",
  AssignPermissions: "Gán quyền cho vai trò",
  ViewUserRoles: "Xem vai trò của người dùng",
  AssignToUser: "Gán vai trò cho người dùng",
  Logout: "Đăng xuất",
  ViewMyProfile: "Xem hồ sơ của tôi",
  UpdateMyProfile: "Sửa hồ sơ của tôi",
  ViewMy: "Xem của tôi",
  ViewById: "Xem chi tiết",
  GenerateAiPlan: "Tạo lịch trình bằng AI",
  ClonePublished: "Sao chép lịch trình công khai",
  ReorderActivities: "Sắp xếp hoạt động",
  SetPublished: "Công khai / ẩn lịch trình",
  "Favorite.ViewMy": "Xem địa điểm đã lưu",
  "Favorite.ViewStatus": "Xem trạng thái yêu thích",
  "Favorite.Add": "Thêm yêu thích",
  "Favorite.Remove": "Bỏ yêu thích",
  "Expense.View": "Xem chi phí",
  "Expense.Add": "Thêm chi phí",
  "Expense.Update": "Sửa chi phí",
  "Expense.Delete": "Xoá chi phí",
};

const PREFIX = "Permission:";

/** Tách "Permission:Location.Favorite.Add" -> { group: "Location", action: "Favorite.Add" }. */
export function parsePermission(code: string): { group: string; action: string } {
  const body = code.startsWith(PREFIX) ? code.slice(PREFIX.length) : code;
  const idx = body.indexOf(".");
  if (idx < 0) return { group: body, action: body };
  return { group: body.slice(0, idx), action: body.slice(idx + 1) };
}

export function getPermissionLabel(code: string): string {
  const { action } = parsePermission(code);
  return ACTION_LABELS[action] ?? action;
}

export function getPermissionGroupLabel(group: string): string {
  return PERMISSION_GROUP_LABELS[group] ?? group;
}

/**
 * Quyền của phiên hiện tại (đọc từ JWT). Chỉ để ẩn/hiện UI — BE mới là nơi kiểm tra thật.
 * Role "admin" luôn được coi là có đủ quyền (khớp seed của BE).
 */
export function usePermissions() {
  const { role, user } = useAppContext();
  const token = getAccessToken();

  const granted = useMemo(
    () => new Set(getPermissionsFromToken(token)),
    // token đổi khi login/refresh; user?.loggedIn đổi khi đăng nhập/đăng xuất
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token, user?.loggedIn],
  );

  const isAdmin = role === "admin";
  const can = (permission: string) => isAdmin || granted.has(permission);
  const canAny = (permissions: readonly string[]) =>
    permissions.length === 0 || permissions.some(can);

  return { can, canAny, isAdmin, granted };
}
