import { useState, useEffect } from 'react';
import { 
  Shield, 
  Users, 
  Settings, 
  Edit, 
  Save, 
  X, 
  Check,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  AlertTriangle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/lib/auth';
import { 
  RoleDefinition, 
  DEFAULT_ROLE_DEFINITIONS, 
  ModuleId, 
  Permission, 
  AccessLevel,
  RBACService
} from '@shared/rbac';
import { UserRole } from '@shared/api';

export default function RoleManagement() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<Record<UserRole, RoleDefinition>>(DEFAULT_ROLE_DEFINITIONS);
  const [editingRole, setEditingRole] = useState<UserRole | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Check if current user can manage roles
  const canManageRoles = user ? RBACService.canManageRoles(user.role) : false;

  useEffect(() => {
    if (!canManageRoles) {
      // Redirect or show access denied
      return;
    }
    
    // Load roles from server (in real implementation)
    // For now, using default definitions
  }, [canManageRoles]);

  const updateRolePermission = (
    role: UserRole, 
    moduleId: ModuleId, 
    field: 'accessLevel' | 'permissions',
    value: AccessLevel | Permission[]
  ) => {
    setRoles(prev => {
      const updated = { ...prev };
      const roleModules = [...updated[role].modulePermissions];
      const moduleIndex = roleModules.findIndex(m => m.moduleId === moduleId);
      
      if (moduleIndex >= 0) {
        roleModules[moduleIndex] = {
          ...roleModules[moduleIndex],
          [field]: value
        };
        
        updated[role] = {
          ...updated[role],
          modulePermissions: roleModules
        };
      }
      
      return updated;
    });
    setHasUnsavedChanges(true);
  };

  const togglePermission = (role: UserRole, moduleId: ModuleId, permission: Permission) => {
    const roleData = roles[role];
    const moduleData = roleData.modulePermissions.find(m => m.moduleId === moduleId);
    
    if (moduleData) {
      const currentPermissions = moduleData.permissions;
      const newPermissions = currentPermissions.includes(permission)
        ? currentPermissions.filter(p => p !== permission)
        : [...currentPermissions, permission];
      
      updateRolePermission(role, moduleId, 'permissions', newPermissions);
    }
  };

  const updateAccessLevel = (role: UserRole, moduleId: ModuleId, level: AccessLevel) => {
    updateRolePermission(role, moduleId, 'accessLevel', level);
  };

  const saveRoleChanges = async () => {
    try {
      // In real implementation, save to server
      console.log('Saving role changes:', roles);
      setHasUnsavedChanges(false);
      setEditingRole(null);
      
      // Show success message
    } catch (error) {
      console.error('Error saving role changes:', error);
      // Show error message
    }
  };

  const cancelEdit = () => {
    // Reset to original state
    setRoles(DEFAULT_ROLE_DEFINITIONS);
    setHasUnsavedChanges(false);
    setEditingRole(null);
  };

  const getAccessLevelColor = (level: AccessLevel) => {
    switch (level) {
      case 'none': return 'bg-gray-100 text-gray-800';
      case 'read': return 'bg-blue-100 text-blue-800';
      case 'write': return 'bg-yellow-100 text-yellow-800';
      case 'full': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPermissionIcon = (permission: Permission) => {
    switch (permission) {
      case 'read': return <Eye className="h-3 w-3" />;
      case 'create': return <span className="text-xs font-bold">+</span>;
      case 'update': return <Edit className="h-3 w-3" />;
      case 'delete': return <X className="h-3 w-3" />;
      case 'approve': return <Check className="h-3 w-3" />;
      case 'export': return <span className="text-xs font-bold">↗</span>;
      default: return <Settings className="h-3 w-3" />;
    }
  };

  if (!canManageRoles) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 relative">
        <div className="absolute inset-0 bg-gradient-to-tr from-red-950/50 via-transparent to-red-950/30"></div>
        <div className="relative z-10 flex items-center justify-center min-h-screen">
          <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl max-w-md">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-slate-900 mb-2">Accès Refusé</h2>
              <p className="text-slate-600">
                Vous n'avez pas les permissions nécessaires pour gérer les rôles et permissions.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 relative">
      <div className="absolute inset-0 bg-gradient-to-tr from-red-950/50 via-transparent to-red-950/30"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(139,69,19,0.1),transparent_50%)] bg-[radial-gradient(circle_at_70%_80%,rgba(139,69,19,0.15),transparent_50%)]"></div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-3 rounded-xl">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Gestion des Rôles et Permissions</h1>
              <p className="text-red-100">Configuration des accès par rôle utilisateur</p>
            </div>
          </div>

          {hasUnsavedChanges && (
            <Alert className="bg-amber-50 border-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                Vous avez des modifications non sauvegardées. N'oubliez pas de sauvegarder vos changements.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Action Buttons */}
        {hasUnsavedChanges && (
          <div className="mb-6 flex items-center space-x-4">
            <Button onClick={saveRoleChanges} className="bg-green-600 hover:bg-green-700 text-white">
              <Save className="h-4 w-4 mr-2" />
              Sauvegarder les modifications
            </Button>
            <Button onClick={cancelEdit} variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
              <X className="h-4 w-4 mr-2" />
              Annuler
            </Button>
          </div>
        )}

        {/* Roles Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {Object.values(roles).map((role) => (
            <Card key={role.role} className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-bold text-slate-900">{role.name}</CardTitle>
                  <Badge className={`${role.role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                    Niveau {role.hierarchyLevel}
                  </Badge>
                </div>
                <CardDescription className="text-slate-600">
                  {role.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Modules accessibles</span>
                    <span className="font-semibold text-slate-900">
                      {role.modulePermissions.filter(m => m.accessLevel !== 'none').length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Permissions système</span>
                    <span className="font-semibold text-slate-900">
                      {Object.values(role.systemPermissions).filter(Boolean).length}
                    </span>
                  </div>
                  <Button 
                    onClick={() => setEditingRole(role.role)}
                    className="w-full mt-3"
                    variant={editingRole === role.role ? "default" : "outline"}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    {editingRole === role.role ? 'En cours d\'édition' : 'Modifier'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Detailed Permissions Table */}
        {editingRole && (
          <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5" />
                <span>Permissions détaillées - {roles[editingRole].name}</span>
              </CardTitle>
              <CardDescription>
                Configurez les permissions d'accès pour chaque module du système
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Module</TableHead>
                      <TableHead>Niveau d'accès</TableHead>
                      <TableHead>Permissions spécifiques</TableHead>
                      <TableHead>Restrictions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roles[editingRole].modulePermissions.map((modulePermission) => (
                      <TableRow key={modulePermission.moduleId}>
                        <TableCell className="font-medium">
                          {modulePermission.moduleId.replace('_', ' ').toUpperCase()}
                        </TableCell>
                        <TableCell>
                          <select
                            value={modulePermission.accessLevel}
                            onChange={(e) => updateAccessLevel(editingRole, modulePermission.moduleId, e.target.value as AccessLevel)}
                            className="border rounded px-2 py-1 text-sm"
                          >
                            <option value="none">Aucun</option>
                            <option value="read">Lecture</option>
                            <option value="write">Écriture</option>
                            <option value="full">Complet</option>
                          </select>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(['read', 'create', 'update', 'delete', 'export', 'approve'] as Permission[]).map((permission) => (
                              <button
                                key={permission}
                                onClick={() => togglePermission(editingRole, modulePermission.moduleId, permission)}
                                className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                                  modulePermission.permissions.includes(permission)
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {getPermissionIcon(permission)}
                                <span className="ml-1">{permission}</span>
                              </button>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs text-slate-600">
                            {modulePermission.restrictions?.ownDataOnly && (
                              <Badge variant="outline" className="mr-1">Données propres</Badge>
                            )}
                            {modulePermission.restrictions?.departmentOnly && (
                              <Badge variant="outline" className="mr-1">Département</Badge>
                            )}
                            {modulePermission.restrictions?.requiresApproval && (
                              <Badge variant="outline">Approbation requise</Badge>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
