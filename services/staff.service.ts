import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import {
  ADMIN_PERMISSION_KEYS,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  resolveEffectivePermissions,
} from "@/lib/permissions";
import { assertUserPermission } from "@/lib/server-permission";
import {
  CreateStaffInput,
  UpdateRolePermissionInput,
  UpdateStaffInput,
} from "@/validations/staff.schema";

const SAFE_STAFF_SELECT = {
  id: true,
  name: true,
  email: true,
  phoneNumber: true,
  address: true,
  role: true,
  isActive: true,
  permissions: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class StaffService {
  /** Lấy danh sách tài khoản nhân viên (ADMIN & SUPPORT) kèm quyền hiệu lực. */
  async getStaffList(actorId: string, search?: string) {
    await assertUserPermission(actorId, "STAFF");
    return this.fetchStaffRecords(search);
  }

  private async fetchStaffRecords(search?: string) {
    const where: Prisma.UserWhereInput = {
      role: { in: ["ADMIN", "SUPPORT"] },
      ...(search?.trim()
        ? {
            OR: [
              { name: { contains: search.trim(), mode: "insensitive" } },
              { email: { contains: search.trim(), mode: "insensitive" } },
              { phoneNumber: { contains: search.trim(), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [users, rolePerms] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ role: "asc" }, { createdAt: "desc" }],
        select: SAFE_STAFF_SELECT,
      }),
      prisma.rolePermission.findMany({
        select: { role: true, permissions: true },
      }),
    ]);

    const rolePermMap = new Map(rolePerms.map((r) => [r.role, r.permissions]));

    return users.map((u) => ({
      ...u,
      effectivePermissions: resolveEffectivePermissions(
        u.role,
        u.permissions,
        rolePermMap.get(u.role)
      ),
    }));
  }

  /** Tạo tài khoản nhân viên mới (SUPPORT hoặc ADMIN). */
  async createStaff(input: CreateStaffInput) {
    await assertUserPermission(input.adminId, "STAFF");

    const normalizedEmail = input.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      throw new Error("EMAIL_EXISTS");
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);
    const created = await prisma.user.create({
      data: {
        name: input.name,
        email: normalizedEmail,
        password: hashedPassword,
        phoneNumber: input.phoneNumber || null,
        address: input.address || null,
        role: input.role,
        isActive: input.isActive,
        permissions: input.role === "ADMIN" ? [...ADMIN_PERMISSION_KEYS] : input.permissions,
      },
      select: SAFE_STAFF_SELECT,
    });

    const rolePerm = await prisma.rolePermission.findUnique({
      where: { role: created.role },
      select: { permissions: true },
    });

    return {
      ...created,
      effectivePermissions: resolveEffectivePermissions(
        created.role,
        created.permissions,
        rolePerm?.permissions
      ),
    };
  }

  /** Cập nhật thông tin, trạng thái khóa, mật khẩu hoặc phân quyền riêng của nhân viên. */
  async updateStaff(staffId: string, input: UpdateStaffInput) {
    const isPermissionOnlyUpdate =
      input.permissions !== undefined &&
      input.name === undefined &&
      input.phoneNumber === undefined &&
      input.address === undefined &&
      input.role === undefined &&
      input.isActive === undefined &&
      !input.newPassword;

    if (isPermissionOnlyUpdate) {
      try {
        await assertUserPermission(input.adminId, "PERMISSIONS");
      } catch {
        await assertUserPermission(input.adminId, "STAFF");
      }
    } else {
      await assertUserPermission(input.adminId, "STAFF");
    }

    const target = await prisma.user.findUnique({
      where: { id: staffId },
      select: { id: true, role: true },
    });
    if (!target || (target.role !== "ADMIN" && target.role !== "SUPPORT")) {
      throw new Error("STAFF_NOT_FOUND");
    }

    if (staffId === input.adminId && (input.isActive === false || input.role === "SUPPORT")) {
      throw new Error("CANNOT_MODIFY_SELF_ACCESS");
    }

    const data: Prisma.UserUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.phoneNumber !== undefined) data.phoneNumber = input.phoneNumber || null;
    if (input.address !== undefined) data.address = input.address || null;
    if (input.role !== undefined) data.role = input.role;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.permissions !== undefined) {
      const nextRole = input.role ?? target.role;
      data.permissions =
        nextRole === "ADMIN" ? [...ADMIN_PERMISSION_KEYS] : input.permissions;
    }
    if (input.newPassword && input.newPassword.trim()) {
      data.password = await bcrypt.hash(input.newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: staffId },
      data,
      select: SAFE_STAFF_SELECT,
    });

    const rolePerm = await prisma.rolePermission.findUnique({
      where: { role: updated.role },
      select: { permissions: true },
    });

    return {
      ...updated,
      effectivePermissions: resolveEffectivePermissions(
        updated.role,
        updated.permissions,
        rolePerm?.permissions
      ),
    };
  }

  /** Lấy cấu hình quyền truy cập theo vai trò + danh sách nhân viên để phân quyền. */
  async getPermissionsOverview(actorId: string) {
    await assertUserPermission(actorId, "PERMISSIONS");

    const [roleRows, staff] = await Promise.all([
      prisma.rolePermission.findMany(),
      this.fetchStaffRecords(),
    ]);

    const rowMap = new Map(roleRows.map((r) => [r.role, r]));

    const roleConfigs = (["SUPPORT", "ADMIN"] as const).map((role) => {
      const existing = rowMap.get(role);
      return {
        role,
        permissions:
          existing && existing.permissions.length > 0
            ? existing.permissions
            : DEFAULT_ROLE_PERMISSIONS[role],
        description:
          existing?.description ||
          (role === "ADMIN"
            ? "Quản trị viên cao nhất, toàn quyền hệ thống"
            : "Nhân viên hỗ trợ & vận hành theo quyền được cấp"),
        updatedAt: existing?.updatedAt || null,
      };
    });

    return {
      definitions: PERMISSION_DEFINITIONS,
      roleConfigs,
      staff,
    };
  }

  /** Lưu bộ quyền mặc định cho vai trò SUPPORT hoặc ADMIN. */
  async updateRolePermission(input: UpdateRolePermissionInput) {
    await assertUserPermission(input.adminId, "PERMISSIONS");

    const finalPermissions =
      input.role === "ADMIN"
        ? Array.from(new Set([...input.permissions, "STAFF", "PERMISSIONS"]))
        : input.permissions;

    const saved = await prisma.rolePermission.upsert({
      where: { role: input.role },
      update: {
        permissions: finalPermissions,
        description: input.description,
      },
      create: {
        role: input.role,
        permissions: finalPermissions,
        description:
          input.description ||
          (input.role === "ADMIN"
            ? "Quản trị viên cao nhất, toàn quyền hệ thống"
            : "Nhân viên hỗ trợ & vận hành theo quyền được cấp"),
      },
    });

    return saved;
  }
}

export const staffService = new StaffService();
