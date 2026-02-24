import { useAuthStore } from '../store/authStore';
import type { MenuModule } from '../types';

type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'export';

export function usePermission(module: MenuModule, action: PermissionAction = 'view'): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user) return false;
  // Superuser / Central Admin gets everything
  if (user.portal === 'central_admin') return true;
  const perms = user.menu_permissions?.[module];
  return perms?.[action] ?? false;
}

export function useHasAnyPermission(module: MenuModule): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user) return false;
  if (user.portal === 'central_admin') return true;
  const perms = user.menu_permissions?.[module];
  return perms ? Object.values(perms).some(Boolean) : false;
}
