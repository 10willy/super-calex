import { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Edit, 
  Trash2, 
  Lock, 
  Unlock, 
  Eye,
  EyeOff,
  Search,
  Filter,
  MoreVertical,
  UserCheck,
  UserX,
  Shield
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/lib/auth';
import { useRBAC, PermissionGuard } from '@/lib/rbac-auth';
import { DEFAULT_ROLE_DEFINITIONS } from '@shared/rbac';
import { User, UserRole } from '@shared/api';
import UserPermissions from '@/components/UserPermissions';
import DatabaseStatusIndicator from '@/components/DatabaseStatusIndicator';

interface CreateUserForm {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  password: string;
  confirmPassword: string;
}

export default function UserManagement() {
  const { user: currentUser, token } = useAuth();
  const { canManageUsers, canManageUser, userRole } = useRBAC();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [viewingPermissions, setViewingPermissions] = useState<User | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserForm>({
    email: '',
    firstName: '',
    lastName: '',
    role: 'receptionist',
    password: '',
    confirmPassword: ''
  });

  // Load users
  useEffect(() => {
    fetchUsers();
  }, []);

  // Filter users based on search and filters
  useEffect(() => {
    let filtered = users;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(user => 
        user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Role filter
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(user => 
        statusFilter === 'active' ? user.isActive : !user.isActive
      );
    }

    setFilteredUsers(filtered);
  }, [users, searchTerm, roleFilter, statusFilter]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);

      console.log('🔍 Attempting to fetch users...');
      console.log('Current user:', currentUser);
      console.log('Token available:', !!token);

      // Check if we have a token
      if (!token) {
        console.error('❌ No authentication token available');
        setUsers([]);
        return;
      }

      // Fetch users from API
      console.log('📡 Making API request to /api/users');
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📊 Response status:', response.status);

      const responseText = await response.text();
      let data;

      try {
        data = responseText.trim() ? JSON.parse(responseText) : {};
      } catch (parseError) {
        console.error('❌ Could not parse response:', parseError);
        console.error('📄 Raw response:', responseText);
        setUsers([]);
        return;
      }

      if (response.ok) {
        console.log('📋 Response data:', data);

        if (data.success && data.users) {
          setUsers(data.users);
          console.log(`✅ Loaded ${data.users.length} users`);
        } else {
          console.warn('❌ Invalid response format:', data);
          setUsers([]);
        }
      } else {
        console.error(`❌ Failed to fetch users: ${response.status}`);
        console.error('📋 Error details:', data);
        setUsers([]);
      }
    } catch (error) {
      console.error('💥 Error fetching users:', error);
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async () => {
    try {
      console.log('🆕 Creating new user...');
      console.log('🔑 Current user:', user?.email, user?.role);
      console.log('📋 Token available:', token ? 'YES' : 'NO');

      // Validation des champs
      if (createForm.password !== createForm.confirmPassword) {
        alert('❌ Les mots de passe ne correspondent pas');
        return;
      }

      if (!createForm.email || !createForm.firstName || !createForm.lastName || !createForm.password) {
        alert('❌ Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Vérification de l'authentification
      if (!token) {
        alert('❌ Erreur d\'authentification. Veuillez vous reconnecter.');
        window.location.href = '/login';
        return;
      }

      if (!user || user.role !== 'admin') {
        alert('❌ Accès refusé. Seuls les administrateurs peuvent créer des utilisateurs.');
        return;
      }

      setIsCreatingUser(true);

      const userData = {
        email: createForm.email.toLowerCase().trim(),
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        role: createForm.role,
        password: createForm.password,
        isActive: true
      };

      console.log('📤 Sending user data:', {
        ...userData,
        password: '[HIDDEN]',
        emailLength: userData.email.length,
        firstNameLength: userData.firstName.length
      });

      // Create user via API
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userData)
      });

      console.log('📊 Create user response status:', response.status);
      console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));

      let data;
      try {
        // Read response only once to avoid "body stream already read" error
        const responseText = await response.text();
        console.log('📄 Raw response text:', responseText);

        if (responseText.trim()) {
          try {
            data = JSON.parse(responseText);
            console.log('📋 Parsed response data:', data);
          } catch (jsonError) {
            console.error('❌ JSON parse error:', jsonError);
            alert(`Erreur serveur: ${responseText || 'Réponse non-JSON'}`);
            return;
          }
        } else {
          console.error('❌ Empty response body');
          alert('Erreur: Réponse vide du serveur');
          return;
        }
      } catch (readError) {
        console.error('❌ Failed to read response:', readError);
        alert('Erreur lors de la lecture de la réponse du serveur');
        return;
      }

      if (response.ok) {
        if (data && data.success) {
          const createdUser = data.user || data.data;
          console.log('✅ User created successfully:', createdUser);

          const successMessage = `✅ Utilisateur créé avec succès !\n\n` +
            `📧 Email: ${userData.email}\n` +
            `👤 Nom: ${userData.firstName} ${userData.lastName}\n` +
            `💼 Rôle: ${userData.role}\n` +
            `🆔 ID: ${createdUser?.id || 'Généré'}\n\n` +
            `🔑 Mot de passe: ${userData.password}\n\n` +
            (userData.role === 'commercial' ? '💼 Le commercial peut maintenant se connecter et gérer ses prospects.' : '');

          // Add the new user to the list
          if (createdUser) {
            setUsers(prev => [...prev, createdUser]);
          }

          setIsCreateDialogOpen(false);
          setCreateForm({
            email: '',
            firstName: '',
            lastName: '',
            role: 'receptionist',
            password: '',
            confirmPassword: ''
          });

          alert(successMessage);

          // Refresh the user list to get updated data
          console.log('🔄 Refreshing users list...');
          await fetchUsers();
        } else {
          console.error('❌ Invalid success response format:', data);
          alert('❌ Erreur: Format de réponse invalide du serveur');
        }
      } else {
        console.error('❌ User creation failed with status:', response.status);

        if (response.status === 401) {
          alert('❌ Session expirée. Redirection vers la page de connexion...');
          window.location.href = '/login';
        } else if (response.status === 400) {
          const errorMsg = data?.error || 'Données invalides';
          alert(`❌ Erreur de validation:\n\n${errorMsg}`);
        } else if (response.status === 403) {
          alert('❌ Accès refusé. Permissions insuffisantes.');
        } else {
          const errorMsg = data?.error || data?.message || `Erreur ${response.status}`;
          alert(`❌ Erreur lors de la création (${response.status}):\n\n${errorMsg}`);
        }
      }
    } catch (error) {
      console.error('💥 Error creating user:', error);
      alert('Erreur lors de la création de l\'utilisateur: ' + error.message);
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleToggleUserStatus = async (userId: string) => {
    try {
      setUsers(prev => prev.map(user => 
        user.id === userId 
          ? { ...user, isActive: !user.isActive, updatedAt: new Date() }
          : user
      ));
    } catch (error) {
      console.error('Error toggling user status:', error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Êtes-vous s��r de vouloir supprimer cet utilisateur ?')) {
      try {
        setUsers(prev => prev.filter(user => user.id !== userId));
      } catch (error) {
        console.error('Error deleting user:', error);
      }
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'doctor': return 'bg-purple-100 text-purple-800';
      case 'commercial': return 'bg-blue-100 text-blue-800';
      case 'cashier': return 'bg-green-100 text-green-800';
      case 'receptionist': return 'bg-yellow-100 text-yellow-800';
      case 'technician': return 'bg-indigo-100 text-indigo-800';
      case 'insurance_manager': return 'bg-teal-100 text-teal-800';
      case 'accountant': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAvailableRoles = (): UserRole[] => {
    if (!userRole) return [];
    
    // Admins can create any role
    if (userRole === 'admin') {
      return Object.keys(DEFAULT_ROLE_DEFINITIONS) as UserRole[];
    }
    
    // Other roles can only create roles below their hierarchy level
    return (Object.keys(DEFAULT_ROLE_DEFINITIONS) as UserRole[]).filter(role => 
      canManageUser(role)
    );
  };

  if (!canManageUsers()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 flex items-center justify-center">
        <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl max-w-md">
          <CardContent className="p-8 text-center">
            <Shield className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Accès Refusé</h2>
            <p className="text-slate-600">
              Vous n'avez pas les permissions nécessaires pour gérer les utilisateurs.
            </p>
          </CardContent>
        </Card>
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
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-3 rounded-xl">
                <Users className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Gestion des Utilisateurs</h1>
                <p className="text-red-100">Administration des comptes utilisateurs</p>
              </div>
            </div>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-green-600 hover:bg-green-700 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvel utilisateur
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Créer un nouvel utilisateur</DialogTitle>
                  <DialogDescription>
                    Remplissez les informations pour créer un nouveau compte utilisateur.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">Prénom</Label>
                      <Input
                        id="firstName"
                        value={createForm.firstName}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, firstName: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Nom</Label>
                      <Input
                        id="lastName"
                        value={createForm.lastName}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, lastName: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="role">Rôle</Label>
                    <Select value={createForm.role} onValueChange={(value) => setCreateForm(prev => ({ ...prev, role: value as UserRole }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableRoles().map(role => (
                          <SelectItem key={role} value={role}>
                            {DEFAULT_ROLE_DEFINITIONS[role].name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="password">Mot de passe</Label>
                    <Input
                      id="password"
                      type="password"
                      value={createForm.password}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={createForm.confirmPassword}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Annuler
                  </Button>
                  <Button onClick={handleCreateUser} disabled={isCreatingUser}>
                    {isCreatingUser ? 'Création...' : 'Créer l\'utilisateur'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters */}
        <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl mb-6">
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-64">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Rechercher par nom ou email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value as UserRole | 'all')}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filtrer par rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les rôles</SelectItem>
                  {Object.values(DEFAULT_ROLE_DEFINITIONS).map(role => (
                    <SelectItem key={role.role} value={role.role}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'all' | 'active' | 'inactive')}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filtrer par statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="active">Actif</SelectItem>
                  <SelectItem value="inactive">Inactif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Database Status Indicator */}
        <DatabaseStatusIndicator />

        {/* Users Table */}
        <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl">
          <CardHeader>
            <CardTitle>Liste des utilisateurs</CardTitle>
            <CardDescription>
              {isLoading ? 'Chargement...' : `${filteredUsers.length} utilisateur(s) trouvé(s)`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Date de création</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                        Aucun utilisateur trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium text-slate-900">
                              {user.firstName} {user.lastName}
                            </div>
                            <div className="text-sm text-slate-500">{user.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getRoleBadgeColor(user.role)}>
                            {DEFAULT_ROLE_DEFINITIONS[user.role].name}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            {user.isActive ? (
                              <>
                                <UserCheck className="h-4 w-4 text-green-500" />
                                <span className="text-green-600 font-medium">Actif</span>
                              </>
                            ) : (
                              <>
                                <UserX className="h-4 w-4 text-red-500" />
                                <span className="text-red-600 font-medium">Inactif</span>
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-600">
                      {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                    </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />

                              <DropdownMenuItem
                                onClick={() => setViewingPermissions(user)}
                              >
                                <Shield className="h-4 w-4 mr-2" />
                                Voir permissions
                              </DropdownMenuItem>

                              <PermissionGuard moduleId="user_management" permission="update">
                                <DropdownMenuItem
                                  onClick={() => setEditingUser(user)}
                                  disabled={!canManageUser(user.role)}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Modifier
                                </DropdownMenuItem>
                              </PermissionGuard>

                              <PermissionGuard moduleId="user_management" permission="update">
                                <DropdownMenuItem
                                  onClick={() => handleToggleUserStatus(user.id)}
                                  disabled={!canManageUser(user.role) || user.id === currentUser?.id}
                                >
                                  {user.isActive ? (
                                    <>
                                      <Lock className="h-4 w-4 mr-2" />
                                      Désactiver
                                    </>
                                  ) : (
                                    <>
                                      <Unlock className="h-4 w-4 mr-2" />
                                      Activer
                                    </>
                                  )}
                                </DropdownMenuItem>
                              </PermissionGuard>

                              <DropdownMenuSeparator />

                              <PermissionGuard moduleId="user_management" permission="delete">
                                <DropdownMenuItem
                                  onClick={() => handleDeleteUser(user.id)}
                                  disabled={!canManageUser(user.role) || user.id === currentUser?.id}
                                  className="text-red-600"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Supprimer
                                </DropdownMenuItem>
                              </PermissionGuard>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Permissions Dialog */}
      <Dialog open={!!viewingPermissions} onOpenChange={() => setViewingPermissions(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Permissions de l'utilisateur
            </DialogTitle>
            <DialogDescription>
              {viewingPermissions && (
                <>
                  {viewingPermissions.firstName} {viewingPermissions.lastName} ({viewingPermissions.email})
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {viewingPermissions && (
            <UserPermissions
              userRole={viewingPermissions.role}
              showTitle={false}
            />
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setViewingPermissions(null)}
            >
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
