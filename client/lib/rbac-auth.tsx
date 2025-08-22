import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './auth';
import { RBACService, ModuleId, Permission } from '@shared/rbac';
import { UserRole } from '@shared/api';

interface RBACContextType {
  hasPermission: (moduleId: ModuleId, permission: Permission, isOwnData?: boolean) => boolean;
  canAccessModule: (moduleId: ModuleId) => boolean;
  canManageUsers: () => boolean;
  canManageRoles: () => boolean;
  canManageUser: (targetRole: UserRole) => boolean;
  getAccessibleModules: () => ModuleId[];
  isAdmin: () => boolean;
  userRole: UserRole | null;
  hierarchyLevel: number;
}

const RBACContext = createContext<RBACContextType | undefined>(undefined);

interface RBACProviderProps {
  children: ReactNode;
}

export const RBACProvider: React.FC<RBACProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [hierarchyLevel, setHierarchyLevel] = useState(0);

  useEffect(() => {
    if (user) {
      setUserRole(user.role);
      setHierarchyLevel(RBACService.getHierarchyLevel(user.role));
    } else {
      setUserRole(null);
      setHierarchyLevel(0);
    }
  }, [user]);

  const hasPermission = (moduleId: ModuleId, permission: Permission, isOwnData: boolean = false): boolean => {
    if (!userRole) return false;
    return RBACService.hasPermission(userRole, moduleId, permission, isOwnData);
  };

  const canAccessModule = (moduleId: ModuleId): boolean => {
    if (!userRole) return false;
    return RBACService.canAccessModule(userRole, moduleId);
  };

  const canManageUsers = (): boolean => {
    if (!userRole) return false;
    return RBACService.canManageUsers(userRole);
  };

  const canManageRoles = (): boolean => {
    if (!userRole) return false;
    return RBACService.canManageRoles(userRole);
  };

  const canManageUser = (targetRole: UserRole): boolean => {
    if (!userRole) return false;
    return RBACService.canManageUser(userRole, targetRole);
  };

  const getAccessibleModules = (): ModuleId[] => {
    if (!userRole) return [];
    return RBACService.getAccessibleModules(userRole);
  };

  const isAdmin = (): boolean => {
    return userRole === 'admin';
  };

  const value: RBACContextType = {
    hasPermission,
    canAccessModule,
    canManageUsers,
    canManageRoles,
    canManageUser,
    getAccessibleModules,
    isAdmin,
    userRole,
    hierarchyLevel,
  };

  return (
    <RBACContext.Provider value={value}>
      {children}
    </RBACContext.Provider>
  );
};

export const useRBAC = (): RBACContextType => {
  const context = useContext(RBACContext);
  if (context === undefined) {
    throw new Error('useRBAC must be used within an RBACProvider');
  }
  return context;
};

// Higher-order component for protecting routes with RBAC
export const withRBAC = <P extends object>(
  Component: React.ComponentType<P>,
  requiredModule: ModuleId,
  requiredPermission?: Permission
) => {
  return (props: P) => {
    const { canAccessModule, hasPermission } = useRBAC();
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 flex items-center justify-center">
          <div className="bg-white/95 backdrop-blur-sm rounded-lg p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-center mt-4 text-slate-600">Chargement...</p>
          </div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return <div>Please login to access this module</div>; // Will be handled by main auth
    }

    if (!canAccessModule(requiredModule)) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 flex items-center justify-center">
          <div className="bg-white/95 backdrop-blur-sm rounded-lg p-8 text-center max-w-md">
            <div className="bg-red-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <span className="text-red-600 text-2xl">🚫</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Accès Refusé</h2>
            <p className="text-slate-600 mb-4">
              Vous n'avez pas les permissions nécessaires pour accéder à ce module.
            </p>
            <p className="text-sm text-slate-500">
              Module requis: <span className="font-semibold">{requiredModule}</span>
            </p>
          </div>
        </div>
      );
    }

    if (requiredPermission && !hasPermission(requiredModule, requiredPermission)) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 flex items-center justify-center">
          <div className="bg-white/95 backdrop-blur-sm rounded-lg p-8 text-center max-w-md">
            <div className="bg-orange-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <span className="text-orange-600 text-2xl">⚠️</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Permission Insuffisante</h2>
            <p className="text-slate-600 mb-4">
              Vous n'avez pas la permission d'effectuer cette action.
            </p>
            <p className="text-sm text-slate-500">
              Permission requise: <span className="font-semibold">{requiredPermission}</span> sur {requiredModule}
            </p>
          </div>
        </div>
      );
    }

    return <Component {...props} />;
  };
};

// Component for conditionally rendering based on permissions
interface PermissionGuardProps {
  moduleId: ModuleId;
  permission?: Permission;
  isOwnData?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  moduleId,
  permission,
  isOwnData = false,
  fallback = null,
  children,
}) => {
  const { canAccessModule, hasPermission } = useRBAC();

  if (!canAccessModule(moduleId)) {
    return <>{fallback}</>;
  }

  if (permission && !hasPermission(moduleId, permission, isOwnData)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

// Hook for conditional actions based on permissions
export const usePermissions = (moduleId: ModuleId) => {
  const { hasPermission, canAccessModule } = useRBAC();

  return {
    canRead: canAccessModule(moduleId) && hasPermission(moduleId, 'read'),
    canCreate: hasPermission(moduleId, 'create'),
    canUpdate: hasPermission(moduleId, 'update'),
    canDelete: hasPermission(moduleId, 'delete'),
    canExport: hasPermission(moduleId, 'export'),
    canApprove: hasPermission(moduleId, 'approve'),
    canAssign: hasPermission(moduleId, 'assign'),
    hasAccess: canAccessModule(moduleId),
  };
};

export default RBACProvider;
