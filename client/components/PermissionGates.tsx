import React from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { ModuleId, Permission } from '@shared/rbac';

/**
 * Component wrapper for conditional rendering based on permissions
 */
interface PermissionGateProps {
  moduleId: ModuleId;
  permission: Permission;
  isOwnData?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  moduleId,
  permission,
  isOwnData = false,
  fallback = null,
  children
}) => {
  const permissions = usePermissions();
  
  if (permissions.hasPermission(moduleId, permission, isOwnData)) {
    return <>{children}</>;
  }
  
  return <>{fallback}</>;
};

/**
 * Component wrapper for role-based rendering
 */
interface RoleGateProps {
  allowedRoles: string[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const RoleGate: React.FC<RoleGateProps> = ({
  allowedRoles,
  fallback = null,
  children
}) => {
  const permissions = usePermissions();
  
  if (permissions.userRole && allowedRoles.includes(permissions.userRole)) {
    return <>{children}</>;
  }
  
  return <>{fallback}</>;
};

/**
 * Component wrapper for admin-only content
 */
interface AdminGateProps {
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminGate: React.FC<AdminGateProps> = ({
  fallback = null,
  children
}) => {
  const permissions = usePermissions();
  
  if (permissions.isAdmin()) {
    return <>{children}</>;
  }
  
  return <>{fallback}</>;
};

/**
 * Component that shows user role badge
 */
interface RoleBadgeProps {
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ className = '' }) => {
  const permissions = usePermissions();
  
  if (!permissions.userRole) return null;
  
  const roleColors = {
    admin: 'bg-red-100 text-red-800',
    doctor: 'bg-blue-100 text-blue-800',
    commercial: 'bg-green-100 text-green-800',
    receptionist: 'bg-purple-100 text-purple-800',
    cashier: 'bg-yellow-100 text-yellow-800',
    technician: 'bg-orange-100 text-orange-800',
    insurance_manager: 'bg-indigo-100 text-indigo-800',
    accountant: 'bg-gray-100 text-gray-800',
  };
  
  const roleNames = {
    admin: 'Administrateur',
    doctor: 'Médecin',
    commercial: 'Commercial',
    receptionist: 'Réceptionniste',
    cashier: 'Caissier',
    technician: 'Technicien',
    insurance_manager: 'Gestionnaire Assurance',
    accountant: 'Comptable',
  };
  
  const colorClass = roleColors[permissions.userRole] || 'bg-gray-100 text-gray-800';
  const roleName = roleNames[permissions.userRole] || permissions.userRole;
  
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${colorClass} ${className}`}>
      {roleName}
    </span>
  );
};
