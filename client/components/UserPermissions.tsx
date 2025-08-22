import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Shield, 
  Eye, 
  Edit, 
  Plus, 
  Trash2, 
  Download, 
  Upload, 
  CheckCircle, 
  XCircle,
  Users,
  Settings
} from 'lucide-react';
import { RBACService, DEFAULT_ROLE_DEFINITIONS, ModuleId, Permission } from '@shared/rbac';
import { UserRole } from '@shared/api';

interface UserPermissionsProps {
  userRole: UserRole;
  showTitle?: boolean;
  compact?: boolean;
}

const moduleDisplayNames: Record<ModuleId, string> = {
  dashboard: 'Tableau de bord',
  patients: 'Patients',
  prospects: 'Prospects',
  consultations: 'Consultations',
  insurance: 'Assurances',
  workshop: 'Atelier',
  payments: 'Paiements',
  reports: 'Rapports',
  user_management: 'Gestion Utilisateurs',
  role_management: 'Gestion Rôles',
  system_settings: 'Paramètres Système'
};

const permissionDisplayNames: Record<Permission, { name: string; icon: React.ComponentType; color: string }> = {
  read: { name: 'Lecture', icon: Eye, color: 'bg-blue-100 text-blue-800' },
  create: { name: 'Création', icon: Plus, color: 'bg-green-100 text-green-800' },
  update: { name: 'Modification', icon: Edit, color: 'bg-yellow-100 text-yellow-800' },
  delete: { name: 'Suppression', icon: Trash2, color: 'bg-red-100 text-red-800' },
  export: { name: 'Export', icon: Download, color: 'bg-purple-100 text-purple-800' },
  import: { name: 'Import', icon: Upload, color: 'bg-indigo-100 text-indigo-800' },
  approve: { name: 'Approbation', icon: CheckCircle, color: 'bg-emerald-100 text-emerald-800' },
  reject: { name: 'Rejet', icon: XCircle, color: 'bg-orange-100 text-orange-800' },
  assign: { name: 'Attribution', icon: Users, color: 'bg-cyan-100 text-cyan-800' },
  manage_permissions: { name: 'Gestion Permissions', icon: Settings, color: 'bg-gray-100 text-gray-800' }
};

const UserPermissions: React.FC<UserPermissionsProps> = ({ 
  userRole, 
  showTitle = true, 
  compact = false 
}) => {
  const roleDefinition = DEFAULT_ROLE_DEFINITIONS[userRole];
  
  if (!roleDefinition) {
    return (
      <div className="text-sm text-red-600">
        Rôle non reconnu: {userRole}
      </div>
    );
  }

  const accessibleModules = roleDefinition.modulePermissions.filter(
    mp => mp.accessLevel !== 'none'
  );

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-600" />
          <span className="font-medium text-sm">{roleDefinition.name}</span>
          <Badge variant="outline" className="text-xs">
            Niveau {roleDefinition.hierarchyLevel}
          </Badge>
        </div>
        <div className="text-xs text-gray-600">
          Accès à {accessibleModules.length} module(s): {' '}
          {accessibleModules.slice(0, 3).map(mp => moduleDisplayNames[mp.moduleId]).join(', ')}
          {accessibleModules.length > 3 && ` +${accessibleModules.length - 3} autres`}
        </div>
      </div>
    );
  }

  return (
    <Card className="w-full">
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Permissions - {roleDefinition.name}
          </CardTitle>
          <CardDescription>
            {roleDefinition.description} (Niveau hiérarchique: {roleDefinition.hierarchyLevel})
          </CardDescription>
        </CardHeader>
      )}
      <CardContent className="space-y-4">
        {/* Modules et Permissions */}
        <div>
          <h4 className="font-medium text-sm mb-3 text-gray-700">Modules et Actions Autorisées</h4>
          <div className="space-y-3">
            {accessibleModules.map((modulePermission) => (
              <div key={modulePermission.moduleId} className="border rounded-lg p-3 bg-gray-50">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-medium text-sm">
                    {moduleDisplayNames[modulePermission.moduleId]}
                  </h5>
                  <Badge 
                    variant={
                      modulePermission.accessLevel === 'full' ? 'default' :
                      modulePermission.accessLevel === 'write' ? 'secondary' : 'outline'
                    }
                    className="text-xs"
                  >
                    {modulePermission.accessLevel === 'full' ? 'Accès Complet' :
                     modulePermission.accessLevel === 'write' ? 'Écriture' : 'Lecture seule'}
                  </Badge>
                </div>
                
                <div className="flex flex-wrap gap-1">
                  {modulePermission.permissions.map((permission) => {
                    const permInfo = permissionDisplayNames[permission];
                    const Icon = permInfo.icon;
                    return (
                      <Badge 
                        key={permission} 
                        className={`text-xs ${permInfo.color} flex items-center gap-1`}
                      >
                        <Icon className="h-3 w-3" />
                        {permInfo.name}
                      </Badge>
                    );
                  })}
                </div>

                {/* Restrictions */}
                {modulePermission.restrictions && (
                  <div className="mt-2 space-y-1">
                    {modulePermission.restrictions.ownDataOnly && (
                      <div className="text-xs text-orange-600 flex items-center gap-1">
                        <XCircle className="h-3 w-3" />
                        Seulement ses propres données
                      </div>
                    )}
                    {modulePermission.restrictions.departmentOnly && (
                      <div className="text-xs text-orange-600 flex items-center gap-1">
                        <XCircle className="h-3 w-3" />
                        Seulement son département
                      </div>
                    )}
                    {modulePermission.restrictions.requiresApproval && (
                      <div className="text-xs text-orange-600 flex items-center gap-1">
                        <XCircle className="h-3 w-3" />
                        Nécessite approbation
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Permissions Système */}
        <div>
          <h4 className="font-medium text-sm mb-3 text-gray-700">Permissions Système</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between">
              <span>Modifier son profil</span>
              {roleDefinition.systemPermissions.canModifyOwnProfile ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Voir les logs système</span>
              {roleDefinition.systemPermissions.canViewSystemLogs ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Gérer les utilisateurs</span>
              {roleDefinition.systemPermissions.canManageUsers ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Gérer les rôles</span>
              {roleDefinition.systemPermissions.canManageRoles ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Accès hors heures</span>
              {roleDefinition.systemPermissions.canAccessAfterHours ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Exporter des données</span>
              {roleDefinition.systemPermissions.canExportData ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
            </div>
          </div>
          
          {roleDefinition.systemPermissions.maxSessionDuration && (
            <div className="mt-2 text-xs text-gray-600">
              Durée de session max: {roleDefinition.systemPermissions.maxSessionDuration} minutes
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default UserPermissions;
