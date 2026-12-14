import * as api from "@/shared/helper/callApi";
import controllerName from "@/shared/helper/controllerName";
import * as DTO from "@/services/role/roleType";

// Route BE: RoleController -> "api/Role" ([Authorize] + policy theo từng action)
export const roleService = {
  /** GET /api/Role */
  getAll: () =>
    api.getApi<DTO.RoleDto[]>(controllerName.Role, {
      requiresAuth: true,
    }) as Promise<api.ApiResult<DTO.RoleDto[]>>,

  /** GET /api/Role/permissions — toàn bộ permission hệ thống hỗ trợ */
  getAvailablePermissions: () =>
    api.getApi<string[]>(`${controllerName.Role}/permissions`, {
      requiresAuth: true,
    }) as Promise<api.ApiResult<string[]>>,

  /** GET /api/Role/{id} */
  getById: (id: number) =>
    api.getApi<DTO.RoleDto>(`${controllerName.Role}/${id}`, {
      requiresAuth: true,
    }) as Promise<api.ApiResult<DTO.RoleDto>>,

  /** POST /api/Role */
  create: (data: DTO.CreateRoleDto) =>
    api.postApi<DTO.RoleDto>(controllerName.Role, { data, requiresAuth: true }),

  /** PUT /api/Role/{id} (403 với role hệ thống) */
  update: (id: number, data: DTO.UpdateRoleDto) =>
    api.putApi<DTO.RoleDto>(`${controllerName.Role}/${id}`, {
      data,
      requiresAuth: true,
    }),

  /** DELETE /api/Role/{id} (403 role hệ thống, 409 nếu còn user giữ role) */
  remove: (id: number) =>
    api.deleteApi<boolean>(`${controllerName.Role}/${id}`, {
      requiresAuth: true,
    }),

  /** GET /api/Role/{id}/permissions */
  getPermissions: (id: number) =>
    api.getApi<string[]>(`${controllerName.Role}/${id}/permissions`, {
      requiresAuth: true,
    }) as Promise<api.ApiResult<string[]>>,

  /** PUT /api/Role/{id}/permissions (ghi đè; 403 với role Admin) */
  assignPermissions: (id: number, data: DTO.AssignPermissionsDto) =>
    api.putApi<string[]>(`${controllerName.Role}/${id}/permissions`, {
      data,
      requiresAuth: true,
    }),

  /** GET /api/Role/user/{userId} */
  getUserRoles: (userId: number) =>
    api.getApi<DTO.UserRolesDto>(`${controllerName.Role}/user/${userId}`, {
      requiresAuth: true,
    }) as Promise<api.ApiResult<DTO.UserRolesDto>>,

  /** PUT /api/Role/user/{userId} (ghi đè; 409 nếu gỡ Admin cuối cùng) */
  assignRolesToUser: (userId: number, data: DTO.AssignUserRolesDto) =>
    api.putApi<DTO.UserRolesDto>(`${controllerName.Role}/user/${userId}`, {
      data,
      requiresAuth: true,
    }),
};
