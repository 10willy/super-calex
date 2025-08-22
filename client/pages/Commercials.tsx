import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Phone,
  Mail,
  User,
  Calendar,
  TrendingUp,
  Target,
  Award,
  Edit,
  Trash2,
  UserCheck,
  AlertCircle,
  BarChart3,
  PieChart,
  Activity,
  DollarSign,
  Download,
  Upload,
  Send,
  Eye,
  CheckCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/auth';
import { safeFetch } from '@/lib/error-handling';
import type { User, CommercialPerformance } from '@shared/api';

interface Commercial extends User {
  performance?: CommercialPerformance;
  prospectCount?: number;
  monthlyTarget?: number;
  territory?: string;
}

export default function Commercials() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [commercials, setCommercials] = useState<Commercial[]>([]);
  const [selectedCommercial, setSelectedCommercial] = useState<Commercial | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewCommercialDialog, setShowNewCommercialDialog] = useState(false);
  const [showEditCommercialDialog, setShowEditCommercialDialog] = useState(false);
  const [showPerformanceDialog, setShowPerformanceDialog] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [filterTerritory, setFilterTerritory] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Nouvel commercial state
  const [newCommercial, setNewCommercial] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    territory: '',
    monthlyTarget: 0
  });

  // Edit commercial state
  const [editCommercial, setEditCommercial] = useState<any>(null);

  useEffect(() => {
    if (token && user) {
      fetchCommercials();
    }
  }, [token, user]);

  const fetchCommercials = async () => {
    try {
      setIsLoading(true);

      // Fetch commercials with performance data
      const [commercialsResponse, performanceResponse] = await Promise.all([
        safeFetch('/api/commercials', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        safeFetch('/api/performances', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }).catch(() => null) // Fallback if performance data unavailable
      ]);

      if (commercialsResponse.ok) {
        const commercialsData = await commercialsResponse.json();
        if (commercialsData.success) {
          let commercials = commercialsData.data || [];

          // Add performance data if available
          if (performanceResponse && performanceResponse.ok) {
            const performanceData = await performanceResponse.json();
            if (performanceData.success && Array.isArray(performanceData.data)) {
              commercials = commercials.map(commercial => {
                const performance = performanceData.data.find(p => p.commercialId === commercial.id);
                return {
                  ...commercial,
                  performance,
                  prospectCount: performance?.totalProspects || 0
                };
              });
            } else {
              // Add default performance structure if no data available
              commercials = commercials.map(commercial => ({
                ...commercial,
                performance: null,
                prospectCount: 0
              }));
            }
          }

          setCommercials(commercials);
        }
      }
    } catch (error) {
      console.error('Error fetching commercials:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createCommercial = async () => {
    try {
      // Vérification de l'authentification
      if (!token || !user) {
        alert('❌ Session expirée. Veuillez vous reconnecter.');
        navigate('/login');
        return;
      }

      // Validation des champs obligatoires
      if (!newCommercial.firstName || !newCommercial.lastName || !newCommercial.email) {
        alert('Veuillez remplir tous les champs obligatoires (Prénom, Nom, Email)');
        return;
      }

      // Validation de l'email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newCommercial.email)) {
        alert('Veuillez entrer une adresse email valide');
        return;
      }

      setIsLoading(true);

      const commercialData = {
        ...newCommercial,
        role: 'commercial',
        isActive: true,
        password: 'Commercial@2024!' // Mot de passe par défaut
      };

      console.log('📝 Création du commercial:', {
        firstName: commercialData.firstName,
        lastName: commercialData.lastName,
        email: commercialData.email,
        territory: commercialData.territory,
        monthlyTarget: commercialData.monthlyTarget
      });

      console.log('🚀 Envoi de la requête vers /api/users...');

      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(commercialData),
      });

      console.log('📊 Status de la réponse:', response.status, response.statusText);

      let data;
      try {
        // Lire la réponse une seule fois pour éviter "body stream already read"
        const responseText = await response.text();
        console.log('📄 Réponse brute du serveur:', responseText);

        if (responseText.trim()) {
          data = JSON.parse(responseText);
          console.log('📋 Données parsées:', data);
        } else {
          console.error('❌ Réponse vide du serveur');
          throw new Error('Réponse vide du serveur');
        }
      } catch (parseError) {
        console.error('Erreur de parsing JSON:', parseError);
        throw new Error(`Réponse du serveur invalide: ${parseError.message}`);
      }

      if (response.ok) {
        console.log('✅ Réponse HTTP OK reçue');

        if (data && data.success) {
          console.log('✅ Succès confirmé par le serveur');

          // Ajouter le nouveau commercial à la liste
          const createdUser = data.data || data.user;
          const newCreatedCommercial = {
            ...createdUser,
            territory: commercialData.territory,
            monthlyTarget: commercialData.monthlyTarget
          };

          setCommercials([...commercials, newCreatedCommercial]);
          setShowNewCommercialDialog(false);

          // Reset du formulaire
          setNewCommercial({
            firstName: '',
            lastName: '',
            email: '',
            phone: '',
            territory: '',
            monthlyTarget: 0
          });

          const successMessage = `✅ Commercial ${commercialData.firstName} ${commercialData.lastName} créé avec succès !\n\n` +
                `📧 Email: ${commercialData.email}\n` +
                `📍 Territoire: ${commercialData.territory || 'Non défini'}\n` +
                `🎯 Objectif mensuel: ${commercialData.monthlyTarget || 0} prospects\n` +
                `🆔 ID: ${createdUser?.id || 'Généré'}\n\n` +
                `🔑 Mot de passe par défaut: Commercial@2024!\n\n` +
                `💼 Le commercial peut maintenant se connecter et gérer ses prospects.`;

          alert(successMessage);
          console.log('✅ Commercial créé avec succès:', newCreatedCommercial);
        } else {
          console.error('❌ Format de réponse invalide:', data);
          throw new Error(data?.error || data?.message || 'Format de réponse invalide du serveur');
        }
      } else {
        console.error('❌ Erreur HTTP:', response.status, data);

        // Gérer les erreurs d'authentification
        if (response.status === 401) {
          throw new Error('Session expirée. Veuillez vous reconnecter.');
        } else if (response.status === 400) {
          const errorMsg = data?.error || 'Données invalides';
          throw new Error(`Erreur de validation: ${errorMsg}`);
        } else if (response.status === 403) {
          throw new Error('Accès refusé. Permissions insuffisantes.');
        } else {
          const errorMessage = data?.error || data?.message || `Erreur HTTP ${response.status}`;
          throw new Error(errorMessage);
        }
      }
    } catch (error) {
      console.error('❌ Erreur lors de la création du commercial:', error);
      alert(`❌ Erreur lors de la création du commercial:\n\n${error.message || error}\n\nVeuillez vérifier les informations et réessayer.`);
    } finally {
      setIsLoading(false);
    }
  };

  const updateCommercial = async () => {
    if (!editCommercial) return;

    try {
      const response = await safeFetch(`/api/users/${editCommercial.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(editCommercial),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCommercials(commercials.map(c => c.id === editCommercial.id ? data.data : c));
          setShowEditCommercialDialog(false);
          setEditCommercial(null);
          alert('Commercial mis à jour avec succès !');
        }
      }
    } catch (error) {
      console.error('Error updating commercial:', error);
      alert('Erreur lors de la mise à jour du commercial');
    }
  };

  const deleteCommercial = async (commercialId: string) => {
    const commercial = commercials.find(c => c.id === commercialId);
    if (!commercial) return;

    const confirmMessage = `Êtes-vous sûr de vouloir supprimer le commercial ${commercial.firstName} ${commercial.lastName} ?\n\nCette action supprimera également tous ses prospects associés.`;

    if (!confirm(confirmMessage)) return;

    try {
      const response = await safeFetch(`/api/users/${commercialId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setCommercials(commercials.filter(c => c.id !== commercialId));
        alert('Commercial supprimé avec succès');
        await fetchCommercials(); // Refresh data
      }
    } catch (error) {
      console.error('Error deleting commercial:', error);
      alert('Erreur lors de la suppression du commercial');
    }
  };

  const exportCommercialData = async () => {
    try {
      const response = await safeFetch('/api/excel/commercials', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `commerciaux_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Erreur lors de l\'exportation des données');
    }
  };

  const toggleCommercialStatus = async (commercialId: string) => {
    const commercial = commercials.find(c => c.id === commercialId);
    if (!commercial) return;

    try {
      const response = await safeFetch(`/api/users/${commercialId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: !commercial.isActive }),
      });

      if (response.ok) {
        setCommercials(commercials.map(c =>
          c.id === commercialId ? { ...c, isActive: !c.isActive } : c
        ));
        alert(`Commercial ${!commercial.isActive ? 'activé' : 'désactivé'} avec succès`);
      }
    } catch (error) {
      console.error('Error toggling commercial status:', error);
      alert('Erreur lors de la modification du statut');
    }
  };

  const assignTerritory = async (commercialId: string, territory: string) => {
    try {
      const response = await safeFetch(`/api/users/${commercialId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ territory }),
      });

      if (response.ok) {
        setCommercials(commercials.map(c =>
          c.id === commercialId ? { ...c, territory } : c
        ));
        alert('Territoire assigné avec succès');
      }
    } catch (error) {
      console.error('Error assigning territory:', error);
      alert('Erreur lors de l\'assignation du territoire');
    }
  };

  const filteredCommercials = commercials.filter(commercial => {
    const matchesSearch = commercial.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      commercial.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      commercial.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' ||
      (filterStatus === 'active' && commercial.isActive) ||
      (filterStatus === 'inactive' && !commercial.isActive);

    const matchesTerritory = filterTerritory === 'all' ||
      (commercial.territory && commercial.territory === filterTerritory);

    return matchesSearch && matchesStatus && matchesTerritory;
  });

  const totalProspects = commercials.reduce((sum, c) => sum + (c.prospectCount || 0), 0);
  const activeCommercials = commercials.filter(c => c.isActive).length;
  const averagePerformance = commercials.length > 0 
    ? commercials.reduce((sum, c) => sum + (c.performance?.orderConversionRate || 0), 0) / commercials.length 
    : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link to="/" className="flex items-center text-gray-600 hover:text-gray-900">
                <ArrowLeft className="h-5 w-5 mr-2" />
                Retour
              </Link>
              <div className="flex items-center space-x-2">
                <User className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">Gestion des Commerciaux</h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button onClick={() => setShowNewCommercialDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nouveau Commercial
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/performance-analytics')}
              >
                <BarChart3 className="mr-2 h-4 w-4" />
                Analyse des Performances
              </Button>
              <Button
                variant="outline"
                onClick={() => exportCommercialData()}
              >
                <Download className="mr-2 h-4 w-4" />
                Exporter
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Commerciaux</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{commercials.length}</div>
              <p className="text-xs text-muted-foreground">
                {activeCommercials} actifs
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Prospects</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalProspects}</div>
              <p className="text-xs text-muted-foreground">
                Tous commerciaux confondus
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Performance Moyenne</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averagePerformance.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">
                Taux de conversion
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenus du Mois</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">2.5M</div>
              <p className="text-xs text-muted-foreground">
                FCFA générés
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="space-y-4 mb-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Rechercher un commercial..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtres
            </Button>
            <Button variant="outline" onClick={fetchCommercials}>
              <Activity className="h-4 w-4 mr-2" />
              Actualiser
            </Button>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="filterStatus">Statut</Label>
                    <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Tous les statuts" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les statuts</SelectItem>
                        <SelectItem value="active">Actifs uniquement</SelectItem>
                        <SelectItem value="inactive">Inactifs uniquement</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="filterTerritory">Territoire</Label>
                    <Select value={filterTerritory} onValueChange={setFilterTerritory}>
                      <SelectTrigger>
                        <SelectValue placeholder="Tous les territoires" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les territoires</SelectItem>
                        <SelectItem value="YAOUNDÉ">YAOUNDÉ</SelectItem>
                        <SelectItem value="DOUALA">DOUALA</SelectItem>
                        <SelectItem value="BAFOUSSAM">BAFOUSSAM</SelectItem>
                        <SelectItem value="GAROUA">GAROUA</SelectItem>
                        <SelectItem value="NGAOUNDÉRÉ">NGAOUNDÉRÉ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearchTerm('');
                        setFilterStatus('all');
                        setFilterTerritory('all');
                      }}
                      className="w-full"
                    >
                      Réinitialiser
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Commercials Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Commerciaux</CardTitle>
            <CardDescription>
              Gérez les commerciaux et suivez leurs performances
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Commercial</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Territoire</TableHead>
                  <TableHead>Prospects</TableHead>
                  <TableHead>Performance</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCommercials.map((commercial) => (
                  <TableRow key={commercial.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-100 rounded-full p-2">
                          <User className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium">
                            {commercial.firstName} {commercial.lastName}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {commercial.id.slice(-8)}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <Mail className="h-3 w-3 mr-1" />
                          {commercial.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{commercial.territory || 'Non défini'}</span>
                    </TableCell>
                    <TableCell>
                      <div className="text-center">
                        <div className="text-lg font-bold">{commercial.prospectCount || 0}</div>
                        <div className="text-xs text-gray-500">prospects</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-center">
                        <div className="text-lg font-bold text-green-600">
                          {commercial.performance?.orderConversionRate?.toFixed(1) || '0.0'}%
                        </div>
                        <div className="text-xs text-gray-500">conversion</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={commercial.isActive ? "default" : "secondary"}>
                        {commercial.isActive ? "Actif" : "Inactif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => navigate(`/commercial-test?userId=${commercial.id}`)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Voir détails
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedCommercial(commercial);
                              setShowPerformanceDialog(true);
                            }}
                          >
                            <BarChart3 className="mr-2 h-4 w-4" />
                            Voir performances
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditCommercial(commercial);
                              setShowEditCommercialDialog(true);
                            }}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => toggleCommercialStatus(commercial.id)}
                          >
                            <CheckCircle className="mr-2 h-4 w-4" />
                            {commercial.isActive ? 'Désactiver' : 'Activer'}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => navigate(`/prospects?commercial=${commercial.id}`)}
                          >
                            <Target className="mr-2 h-4 w-4" />
                            Voir prospects
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => deleteCommercial(commercial.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredCommercials.length === 0 && (
              <div className="text-center py-8">
                <User className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun commercial</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Commencez par créer un nouveau commercial
                </p>
                <div className="mt-6">
                  <Button onClick={() => setShowNewCommercialDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nouveau Commercial
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Nouveau Commercial Dialog */}
      <Dialog open={showNewCommercialDialog} onOpenChange={setShowNewCommercialDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nouveau Commercial</DialogTitle>
            <DialogDescription>
              Créer un nouveau commercial dans le système
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">Prénom *</Label>
                <Input
                  id="firstName"
                  value={newCommercial.firstName}
                  onChange={(e) => setNewCommercial({...newCommercial, firstName: e.target.value})}
                  placeholder="Prénom"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Nom *</Label>
                <Input
                  id="lastName"
                  value={newCommercial.lastName}
                  onChange={(e) => setNewCommercial({...newCommercial, lastName: e.target.value})}
                  placeholder="Nom"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={newCommercial.email}
                onChange={(e) => setNewCommercial({...newCommercial, email: e.target.value})}
                placeholder="email@example.com"
              />
            </div>

            <div>
              <Label htmlFor="territory">Territoire</Label>
              <Select
                value={newCommercial.territory}
                onValueChange={(value) => setNewCommercial({...newCommercial, territory: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un territoire" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="YAOUNDÉ">YAOUNDÉ</SelectItem>
                  <SelectItem value="DOUALA">DOUALA</SelectItem>
                  <SelectItem value="BAFOUSSAM">BAFOUSSAM</SelectItem>
                  <SelectItem value="GAROUA">GAROUA</SelectItem>
                  <SelectItem value="NGAOUNDÉRÉ">NGAOUNDÉRÉ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="monthlyTarget">Objectif mensuel (prospects)</Label>
              <Input
                id="monthlyTarget"
                type="number"
                value={newCommercial.monthlyTarget || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  const numValue = value === '' ? 0 : parseInt(value) || 0;
                  setNewCommercial({...newCommercial, monthlyTarget: numValue});
                }}
                placeholder="50"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewCommercialDialog(false)}>
              Annuler
            </Button>
            <Button onClick={createCommercial} disabled={isLoading}>
              {isLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Création...
                </>
              ) : (
                'Créer Commercial'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Commercial Dialog */}
      {editCommercial && (
        <Dialog open={showEditCommercialDialog} onOpenChange={setShowEditCommercialDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Modifier Commercial</DialogTitle>
              <DialogDescription>
                Modifier les informations du commercial
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editFirstName">Prénom</Label>
                  <Input
                    id="editFirstName"
                    value={editCommercial.firstName}
                    onChange={(e) => setEditCommercial({...editCommercial, firstName: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="editLastName">Nom</Label>
                  <Input
                    id="editLastName"
                    value={editCommercial.lastName}
                    onChange={(e) => setEditCommercial({...editCommercial, lastName: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="editEmail">Email</Label>
                <Input
                  id="editEmail"
                  type="email"
                  value={editCommercial.email}
                  onChange={(e) => setEditCommercial({...editCommercial, email: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="editTerritory">Territoire</Label>
                <Select
                  value={editCommercial.territory}
                  onValueChange={(value) => setEditCommercial({...editCommercial, territory: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un territoire" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YAOUNDÉ">YAOUNDÉ</SelectItem>
                    <SelectItem value="DOUALA">DOUALA</SelectItem>
                    <SelectItem value="BAFOUSSAM">BAFOUSSAM</SelectItem>
                    <SelectItem value="GAROUA">GAROUA</SelectItem>
                    <SelectItem value="NGAOUNDÉRÉ">NGAOUNDÉRÉ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEditCommercialDialog(false)}>
                Annuler
              </Button>
              <Button onClick={updateCommercial}>
                Sauvegarder
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Performance Dialog */}
      {selectedCommercial && (
        <Dialog open={showPerformanceDialog} onOpenChange={setShowPerformanceDialog}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>
                Performances - {selectedCommercial.firstName} {selectedCommercial.lastName}
              </DialogTitle>
              <DialogDescription>
                Analyse détaillée des performances commerciales
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
                <TabsTrigger value="monthly">Mensuel</TabsTrigger>
                <TabsTrigger value="prospects">Prospects</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {selectedCommercial.prospectCount || 0}
                        </div>
                        <div className="text-sm text-gray-500">Prospects Totaux</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {selectedCommercial.performance?.orderConversionRate?.toFixed(1) || '0.0'}%
                        </div>
                        <div className="text-sm text-gray-500">Taux Conversion</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                          {selectedCommercial.performance?.deliveredOrders || 0}
                        </div>
                        <div className="text-sm text-gray-500">Commandes Livrées</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">
                          {((selectedCommercial.performance?.totalDeliveredValue || 0) / 1000000).toFixed(1)}M
                        </div>
                        <div className="text-sm text-gray-500">CA Réalisé (FCFA)</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="monthly">
                <div className="text-center py-8">
                  <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Données mensuelles</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Les données de performance mensuelle seront affichées ici
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="prospects">
                <div className="text-center py-8">
                  <Target className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Liste des prospects</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    La liste détaillée des prospects sera affichée ici
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
