/**
 * Khớp Find_And_Bind_BE.src.Module.Role.RoleDtos.
 * Permission là chuỗi dạng "Permission:Role.View".
 */
export interface RoleDto {
  id: number;
  name: string;
  /** true nếu là 1 trong 4 role hệ thống (User/Merchant/Moderator/Admin) — không đổi tên/xoá được. */
  isSystemRole: boolean;
  userCount: number;
  permissions: string[];
}

/** Body cho POST /api/Role */
export interface CreateRoleDto {
  name: string; // max 100
}

/** Body cho PUT /api/Role/{id} */
export type UpdateRoleDto = CreateRoleDto;

/** Vai trò hiện tại của 1 người dùng — GET /api/Role/user/{userId} */
export interface UserRolesDto {
  userId: number;
  email: string;
  roles: string[];
}

/** Body cho PUT /api/Role/user/{userId} (ghi đè toàn bộ, tối thiểu 1 role) */
export interface AssignUserRolesDto {
  roleIds: number[];
}

/** Body cho PUT /api/Role/{id}/permissions (ghi đè toàn bộ) */
export interface AssignPermissionsDto {
  permissions: string[];
}
