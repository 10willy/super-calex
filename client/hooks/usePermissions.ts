import { useRBAC } from '@/lib/rbac-auth';
import { ModuleId, Permission } from '@shared/rbac';

/**
 * Hook for checking user permissions with convenience methods
 */
export const usePermissions = () => {
  const rbac = useRBAC();

  const permissions = {
    // Patient permissions
    canReadPatients: () => rbac.hasPermission('patients', 'read'),
    canCreatePatients: () => rbac.hasPermission('patients', 'create'),
    canUpdatePatients: () => rbac.hasPermission('patients', 'update'),
    canDeletePatients: () => rbac.hasPermission('patients', 'delete'),
    canExportPatients: () => rbac.hasPermission('patients', 'export'),
    canImportPatients: () => rbac.hasPermission('patients', 'import'),

    // Prospect permissions
    canReadProspects: () => rbac.hasPermission('prospects', 'read'),
    canCreateProspects: () => rbac.hasPermission('prospects', 'create'),
    canUpdateProspects: () => rbac.hasPermission('prospects', 'update'),
    canDeleteProspects: () => rbac.hasPermission('prospects', 'delete'),
    canAssignProspects: () => rbac.hasPermission('prospects', 'assign'),

    // Consultation permissions
    canReadConsultations: () => rbac.hasPermission('consultations', 'read'),
    canCreateConsultations: () => rbac.hasPermission('consultations', 'create'),
    canUpdateConsultations: () => rbac.hasPermission('consultations', 'update'),
    canApproveConsultations: () => rbac.hasPermission('consultations', 'approve'),

    // Payment permissions
    canReadPayments: () => rbac.hasPermission('payments', 'read'),
    canCreatePayments: () => rbac.hasPermission('payments', 'create'),
    canUpdatePayments: () => rbac.hasPermission('payments', 'update'),
    canDeletePayments: () => rbac.hasPermission('payments', 'delete'),
    canApprovePayments: () => rbac.hasPermission('payments', 'approve'),

    // Insurance permissions
    canReadInsurance: () => rbac.hasPermission('insurance', 'read'),
    canCreateInsurance: () => rbac.hasPermission('insurance', 'create'),
    canUpdateInsurance: () => rbac.hasPermission('insurance', 'update'),
    canApproveInsurance: () => rbac.hasPermission('insurance', 'approve'),
    canRejectInsurance: () => rbac.hasPermission('insurance', 'reject'),

    // Workshop permissions
    canReadWorkshop: () => rbac.hasPermission('workshop', 'read'),
    canCreateWorkshop: () => rbac.hasPermission('workshop', 'create'),
    canUpdateWorkshop: () => rbac.hasPermission('workshop', 'update'),
    canAssignWorkshop: () => rbac.hasPermission('workshop', 'assign'),

    // Report permissions
    canReadReports: () => rbac.hasPermission('reports', 'read'),
    canCreateReports: () => rbac.hasPermission('reports', 'create'),
    canExportReports: () => rbac.hasPermission('reports', 'export'),

    // System permissions
    canManageUsers: () => rbac.canManageUsers(),
    canManageRoles: () => rbac.canManageRoles(),
    isAdmin: () => rbac.isAdmin(),

    // Generic permission checker
    hasPermission: (moduleId: ModuleId, permission: Permission, isOwnData?: boolean) => 
      rbac.hasPermission(moduleId, permission, isOwnData),

    // Module access checker
    canAccessModule: (moduleId: ModuleId) => rbac.canAccessModule(moduleId),

    // Get all accessible modules
    getAccessibleModules: () => rbac.getAccessibleModules(),

    // User role info
    userRole: rbac.userRole,
    hierarchyLevel: rbac.hierarchyLevel,
  };

  return permissions;
};

export default usePermissions;
