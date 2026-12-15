export const ADMIN_PERMISSION_KEYS = [
  "REVENUE",
  "PRODUCTS",
  "CATEGORIES",
  "SUPPLIERS",
  "IMPORTS",
  "ORDERS",
  "PAYMENTS",
  "CUSTOMERS",
  "REVIEWS",
  "CHAT",
  "STAFF",
  "PERMISSIONS",
] as const;

export type AdminPermissionKey = (typeof ADMIN_PERMISSION_KEYS)[number];

export interface PermissionDefinition {
  key: AdminPermissionKey;
  label: string;
  description: string;
  href: string;
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  {
    key: "REVENUE",
    label: "Thống kê Doanh thu",
    description: "Xem báo cáo doanh thu ngày, tuần, tháng, năm, tổng và xuất Excel",
    href: "/admin/revenue",
  },
  {
    key: "PRODUCTS",
    label: "Kho & Sản phẩm",
    description: "Thêm, sửa sản phẩm, nhập kho, import Excel sản phẩm",
    href: "/admin/products",
  },
  {
    key: "CATEGORIES",
    label: "Quản lý Loại hàng",
    description: "Thêm, sửa, xóa các danh mục loại hàng điện tử",
    href: "/admin/categories",
  },
  {
    key: "SUPPLIERS",
    label: "Nhà cung cấp",
    description: "Quản lý danh sách nhà cung cấp và liên kết nguồn hàng",
    href: "/admin/suppliers",
  },
  {
    key: "IMPORTS",
    label: "Phiếu Nhập Kho",
    description: "Tạo phiếu nhập kho, cập nhật chi tiết và xác nhận nhập hàng",
    href: "/admin/imports",
  },
  {
    key: "ORDERS",
    label: "Quản lý Đơn hàng",
    description: "Xem tất cả đơn và cập nhật trạng thái đóng gói, giao vận",
    href: "/admin/orders",
  },
  {
    key: "PAYMENTS",
    label: "Duyệt Thanh toán QR",
    description: "Đối chiếu và phê duyệt ảnh biên lai chuyển khoản VietQR",
    href: "/admin/payments",
  },
  {
    key: "CUSTOMERS",
    label: "Quản lý Khách hàng",
    description: "Xem danh sách khách hàng, lịch sử mua và khóa/mở tài khoản",
    href: "/admin/customers",
  },
  {
    key: "REVIEWS",
    label: "Quản lý Đánh giá",
    description: "Theo dõi đánh giá sao sản phẩm và xóa đánh giá vi phạm",
    href: "/admin/reviews",
  },
  {
    key: "CHAT",
    label: "CSKH Chat trực tuyến",
    description: "Tiếp nhận yêu cầu gặp nhân viên và nhắn tin hỗ trợ khách hàng",
    href: "/admin/chat",
  },
  {
    key: "STAFF",
    label: "Tài khoản Nhân viên",
    description: "Tạo, sửa, khóa/mở khóa tài khoản nhân viên hệ thống",
    href: "/admin/staff",
  },
  {
    key: "PERMISSIONS",
    label: "Quyền truy cập",
    description: "Cấu hình quyền mặc định theo vai trò và phân quyền nhân viên",
    href: "/admin/permissions",
  },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<"USER" | "ADMIN" | "SUPPORT", AdminPermissionKey[]> = {
  USER: [],
  ADMIN: [...ADMIN_PERMISSION_KEYS],
  SUPPORT: ["ORDERS", "PAYMENTS", "CHAT", "IMPORTS"],
};

export function resolveEffectivePermissions(
  role: "USER" | "ADMIN" | "SUPPORT",
  customPermissions?: string[] | null,
  roleDefaultPermissions?: string[] | null
): AdminPermissionKey[] {
  if (role === "ADMIN") {
    return [...ADMIN_PERMISSION_KEYS];
  }
  if (role === "USER") {
    return [];
  }
  const source =
    customPermissions && customPermissions.length > 0
      ? customPermissions
      : roleDefaultPermissions && roleDefaultPermissions.length > 0
      ? roleDefaultPermissions
      : DEFAULT_ROLE_PERMISSIONS.SUPPORT;

  return source.filter((perm): perm is AdminPermissionKey =>
    (ADMIN_PERMISSION_KEYS as readonly string[]).includes(perm)
  );
}

export function hasAdminPermission(
  user: { role: string; permissions?: string[] } | null | undefined,
  permission: AdminPermissionKey
): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.role !== "SUPPORT") return false;
  const effective =
    user.permissions && user.permissions.length > 0
      ? user.permissions
      : DEFAULT_ROLE_PERMISSIONS.SUPPORT;
  return effective.includes(permission);
}
