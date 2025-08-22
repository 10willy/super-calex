/**
 * Role-Based Access Control (RBAC) System for CALEX'OPTIC
 * Comprehensive permission management and module access control
 */

import { UserRole } from './api';

// Module identifiers for the application
export type ModuleId =
  | 'dashboard'
  | 'patients'
  | 'prospects'
  | 'consultations'
  | 'insurance'
  | 'workshop'
  | 'payments'
  | 'reports'
  | 'user_management'
  | 'role_management'
  | 'system_settings'
  | 'financial'
  | 'commercials'
  | 'admin'
  | 'users';

// Specific actions within modules
export type Permission = 
  | 'read'
  | 'create'
  | 'update'
  | 'delete'
  | 'export'
  | 'import'
  | 'approve'
  | 'reject'
  | 'assign'
  | 'manage_permissions';

// Module access level
export type AccessLevel = 'none' | 'read' | 'write' | 'full';

// Permission structure for a specific module
export interface ModulePermission {
  moduleId: ModuleId;
  accessLevel: AccessLevel;
  permissions: Permission[];
  restrictions?: {
    ownDataOnly?: boolean; // Can only access their own created data
    departmentOnly?: boolean; // Can only access data from their department
    readOnlyAfterHours?: boolean; // Restricted outside business hours
    requiresApproval?: boolean; // Actions require supervisor approval
  };
}

// Role definition with comprehensive permissions
export interface RoleDefinition {
  role: UserRole;
  name: string;
  description: string;
  modulePermissions: ModulePermission[];
  systemPermissions: {
    canModifyOwnProfile: boolean;
    canViewSystemLogs: boolean;
    canManageUsers: boolean;
    canManageRoles: boolean;
    canAccessAfterHours: boolean;
    canExportData: boolean;
    canImportData: boolean;
    maxSessionDuration?: number; // in minutes
  };
  hierarchyLevel: number; // Higher number = more authority
}

// Pre-defined role configurations
export const DEFAULT_ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  admin: {
    role: 'admin',
    name: 'Administrateur',
    description: 'Accès complet au système et gestion des permissions',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export']
      },
      {
        moduleId: 'patients',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'import']
      },
      {
        moduleId: 'prospects',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'assign']
      },
      {
        moduleId: 'consultations',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'approve']
      },
      {
        moduleId: 'insurance',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'approve']
      },
      {
        moduleId: 'workshop',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'assign']
      },
      {
        moduleId: 'payments',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'approve']
      },
      {
        moduleId: 'reports',
        accessLevel: 'full',
        permissions: ['read', 'create', 'export']
      },
      {
        moduleId: 'user_management',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'manage_permissions']
      },
      {
        moduleId: 'role_management',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'manage_permissions']
      },
      {
        moduleId: 'system_settings',
        accessLevel: 'full',
        permissions: ['read', 'update']
      },
      {
        moduleId: 'financial',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'export']
      },
      {
        moduleId: 'commercials',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'assign']
      },
      {
        moduleId: 'admin',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'manage_permissions']
      },
      {
        moduleId: 'users',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'delete', 'export', 'manage_permissions']
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: true,
      canManageUsers: true,
      canManageRoles: true,
      canAccessAfterHours: true,
      canExportData: true,
      canImportData: true
    },
    hierarchyLevel: 100
  },

  commercial: {
    role: 'commercial',
    name: 'Commercial',
    description: 'Gestion des prospects et ventes',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'patients',
        accessLevel: 'read',
        permissions: ['read'],
        restrictions: { ownDataOnly: true }
      },
      {
        moduleId: 'prospects',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'export'],
        restrictions: { ownDataOnly: true }
      },
      {
        moduleId: 'consultations',
        accessLevel: 'read',
        permissions: ['read'],
        restrictions: { ownDataOnly: true }
      },
      {
        moduleId: 'payments',
        accessLevel: 'read',
        permissions: ['read'],
        restrictions: { ownDataOnly: true }
      },
      {
        moduleId: 'reports',
        accessLevel: 'read',
        permissions: ['read'],
        restrictions: { ownDataOnly: true }
      },
      {
        moduleId: 'commercials',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'export'],
        restrictions: { ownDataOnly: true }
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: false,
      canExportData: true,
      canImportData: false,
      maxSessionDuration: 480 // 8 hours
    },
    hierarchyLevel: 30
  },

  receptionist: {
    role: 'receptionist',
    name: 'Réceptionniste',
    description: 'Accueil patients et gestion des rendez-vous',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'patients',
        accessLevel: 'write',
        permissions: ['read', 'create', 'update']
      },
      {
        moduleId: 'prospects',
        accessLevel: 'write',
        permissions: ['read', 'create', 'update']
      },
      {
        moduleId: 'consultations',
        accessLevel: 'write',
        permissions: ['read', 'create', 'update']
      },
      {
        moduleId: 'payments',
        accessLevel: 'read',
        permissions: ['read']
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: false,
      canExportData: false,
      canImportData: false,
      maxSessionDuration: 480 // 8 hours
    },
    hierarchyLevel: 20
  },

  doctor: {
    role: 'doctor',
    name: 'Médecin',
    description: 'Consultations médicales et prescriptions',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'patients',
        accessLevel: 'write',
        permissions: ['read', 'create', 'update']
      },
      {
        moduleId: 'consultations',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'approve']
      },
      {
        moduleId: 'insurance',
        accessLevel: 'write',
        permissions: ['read', 'create', 'update']
      },
      {
        moduleId: 'workshop',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'reports',
        accessLevel: 'read',
        permissions: ['read', 'export'],
        restrictions: { ownDataOnly: true }
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: true,
      canExportData: true,
      canImportData: false,
      maxSessionDuration: 720 // 12 hours
    },
    hierarchyLevel: 70
  },

  cashier: {
    role: 'cashier',
    name: 'Caissier',
    description: 'Gestion des paiements et transactions',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'patients',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'payments',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'export']
      },
      {
        moduleId: 'reports',
        accessLevel: 'read',
        permissions: ['read', 'export'],
        restrictions: { departmentOnly: true }
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: false,
      canExportData: true,
      canImportData: false,
      maxSessionDuration: 480 // 8 hours
    },
    hierarchyLevel: 40
  },

  technician: {
    role: 'technician',
    name: 'Technicien',
    description: 'Atelier et montage des verres',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'workshop',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'assign']
      },
      {
        moduleId: 'consultations',
        accessLevel: 'read',
        permissions: ['read'],
        restrictions: { departmentOnly: true }
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: false,
      canExportData: false,
      canImportData: false,
      maxSessionDuration: 480 // 8 hours
    },
    hierarchyLevel: 50
  },

  insurance_manager: {
    role: 'insurance_manager',
    name: 'Gestionnaire Assurance',
    description: 'Gestion des dossiers d\'assurance',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'patients',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'consultations',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'insurance',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'approve', 'reject', 'export']
      },
      {
        moduleId: 'reports',
        accessLevel: 'read',
        permissions: ['read', 'export'],
        restrictions: { departmentOnly: true }
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: false,
      canExportData: true,
      canImportData: false,
      maxSessionDuration: 480 // 8 hours
    },
    hierarchyLevel: 60
  },

  accountant: {
    role: 'accountant',
    name: 'Comptable',
    description: 'Gestion financière et comptable',
    modulePermissions: [
      {
        moduleId: 'dashboard',
        accessLevel: 'read',
        permissions: ['read']
      },
      {
        moduleId: 'payments',
        accessLevel: 'full',
        permissions: ['read', 'create', 'update', 'export', 'approve']
      },
      {
        moduleId: 'reports',
        accessLevel: 'full',
        permissions: ['read', 'create', 'export']
      },
      {
        moduleId: 'insurance',
        accessLevel: 'read',
        permissions: ['read', 'export']
      },
      {
        moduleId: 'financial',
        accessLevel: 'full',
        permissions: ['read', 'create', 'export']
      }
    ],
    systemPermissions: {
      canModifyOwnProfile: true,
      canViewSystemLogs: false,
      canManageUsers: false,
      canManageRoles: false,
      canAccessAfterHours: true,
      canExportData: true,
      canImportData: false,
      maxSessionDuration: 720 // 12 hours
    },
    hierarchyLevel: 80
  }
};

// Utility functions for RBAC
export class RBACService {
  
  /**
   * Check if user has permission for specific module and action
   */
  static hasPermission(
    userRole: UserRole, 
    moduleId: ModuleId, 
    permission: Permission,
    isOwnData: boolean = false
  ): boolean {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    if (!roleDefinition) return false;

    const modulePermission = roleDefinition.modulePermissions.find(
      mp => mp.moduleId === moduleId
    );
    
    if (!modulePermission) return false;
    if (modulePermission.accessLevel === 'none') return false;
    
    // Check if permission is allowed
    if (!modulePermission.permissions.includes(permission)) return false;
    
    // Check restrictions
    if (modulePermission.restrictions?.ownDataOnly && !isOwnData) {
      return false;
    }
    
    return true;
  }

  /**
   * Check if user can access a module
   */
  static canAccessModule(userRole: UserRole, moduleId: ModuleId): boolean {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    if (!roleDefinition) return false;

    const modulePermission = roleDefinition.modulePermissions.find(
      mp => mp.moduleId === moduleId
    );
    
    return modulePermission ? modulePermission.accessLevel !== 'none' : false;
  }

  /**
   * Get user's access level for a module
   */
  static getAccessLevel(userRole: UserRole, moduleId: ModuleId): AccessLevel {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    if (!roleDefinition) return 'none';

    const modulePermission = roleDefinition.modulePermissions.find(
      mp => mp.moduleId === moduleId
    );
    
    return modulePermission?.accessLevel || 'none';
  }

  /**
   * Get all accessible modules for a user role
   */
  static getAccessibleModules(userRole: UserRole): ModuleId[] {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    if (!roleDefinition) return [];

    return roleDefinition.modulePermissions
      .filter(mp => mp.accessLevel !== 'none')
      .map(mp => mp.moduleId);
  }

  /**
   * Check if user can manage other users
   */
  static canManageUsers(userRole: UserRole): boolean {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    return roleDefinition?.systemPermissions.canManageUsers || false;
  }

  /**
   * Check if user can manage roles and permissions
   */
  static canManageRoles(userRole: UserRole): boolean {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    return roleDefinition?.systemPermissions.canManageRoles || false;
  }

  /**
   * Check hierarchy - can userA manage userB
   */
  static canManageUser(managerRole: UserRole, targetRole: UserRole): boolean {
    const managerDef = DEFAULT_ROLE_DEFINITIONS[managerRole];
    const targetDef = DEFAULT_ROLE_DEFINITIONS[targetRole];

    if (!managerDef || !targetDef) return false;

    return managerDef.hierarchyLevel > targetDef.hierarchyLevel &&
           managerDef.systemPermissions.canManageUsers;
  }

  /**
   * Get hierarchy level for a role
   */
  static getHierarchyLevel(userRole: UserRole): number {
    const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
    return roleDefinition?.hierarchyLevel || 0;
  }
}

// Export types and service
export default RBACService;
