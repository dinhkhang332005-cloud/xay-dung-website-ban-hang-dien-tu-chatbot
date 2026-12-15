import prisma from "@/lib/prisma";
import { AdminPermissionKey, resolveEffectivePermissions } from "@/lib/permissions";

/** Kiểm tra tài khoản tồn tại, đang hoạt động và có quyền thực hiện chức năng quản trị. */
export async function assertUserPermission(userId: string, required: AdminPermissionKey) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, isActive: true, permissions: true },
  });

  if (!user) {
    throw new Error("FORBIDDEN");
  }
  if (!user.isActive) {
    throw new Error("ACCOUNT_DISABLED");
  }
  if (user.role === "ADMIN") {
    return user;
  }
  if (user.role !== "SUPPORT") {
    throw new Error("FORBIDDEN");
  }

  const roleRow = await prisma.rolePermission.findUnique({
    where: { role: user.role },
    select: { permissions: true },
  });

  const effective = resolveEffectivePermissions(
    user.role,
    user.permissions,
    roleRow?.permissions
  );

  if (!effective.includes(required)) {
    throw new Error("FORBIDDEN");
  }

  return user;
}
