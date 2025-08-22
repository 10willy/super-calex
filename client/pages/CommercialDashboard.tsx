import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  TrendingUp,
  Users,
  Target,
  DollarSign,
  Calendar,
  Clock,
  Plus,
  Eye,
  BarChart3,
  Activity,
  Award,
  AlertCircle,
  CheckCircle,
  Filter,
  Search,
  Download,
  RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import { safeFetch } from '@/lib/error-handling';

interface CommercialStats {
  totalProspects: number;
  scheduledAppointments: number;
  convertedProspects: number;
  monthlyRevenue: number;
  conversionRate: number;
  pendingFollowUps: number;
}

interface Prospect {
  id: string;
  clientName: string;
  company: string;
  phone: string;
  appointmentDate: string;
  status: string;
  estimatedValue: number;
}

interface RecentActivity {
  id: string;
  description: string;
  date: string;
  type: 'call' | 'meeting' | 'email' | 'follow_up';
  outcome: string;
  prospectName?: string;
}

export default function CommercialDashboard() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<CommercialStats>({
    totalProspects: 0,
    scheduledAppointments: 0,
    convertedProspects: 0,
    monthlyRevenue: 0,
    conversionRate: 0,
    pendingFollowUps: 0
  });
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<Prospect[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (token && user) {
      fetchDashboardData();
    }
  }, [token, user]);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      
      const [dashboardResponse, prospectsResponse] = await Promise.all([
        safeFetch('/api/commercials/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        safeFetch('/api/commercials/prospects', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (dashboardResponse.ok) {
        const dashboardData = await dashboardResponse.json();
        if (dashboardData.success) {
          setStats(dashboardData.data.stats);
          setTodayAppointments(dashboardData.data.todayAppointments || []);
          setRecentActivities(dashboardData.data.recentActivities || []);
        }
      }

      if (prospectsResponse.ok) {
        const prospectsData = await prospectsResponse.json();
        if (prospectsData.success) {
          setProspects(prospectsData.data || []);
        }
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'SCHEDULED': 'bg-blue-100 text-blue-800',
      'COMPLETED': 'bg-green-100 text-green-800',
      'QUOTED': 'bg-yellow-100 text-yellow-800',
      'ORDERED': 'bg-purple-100 text-purple-800',
      'DELIVERED': 'bg-emerald-100 text-emerald-800',
      'CANCELLED': 'bg-red-100 text-red-800'
    };
    return statusColors[status] || 'bg-gray-100 text-gray-800';
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'call': return <Target className="h-4 w-4" />;
      case 'meeting': return <Users className="h-4 w-4" />;
      case 'email': return <Activity className="h-4 w-4" />;
      case 'follow_up': return <Clock className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const filteredProspects = prospects.filter(prospect =>
    prospect.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prospect.company.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
                <BarChart3 className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">
                  Tableau de Bord Commercial
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" onClick={fetchDashboardData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Actualiser
              </Button>
              <Button onClick={() => navigate('/prospects/new')}>
                <Plus className="h-4 w-4 mr-2" />
                Nouveau Prospect
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Message */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Bonjour, {user?.firstName} {user?.lastName} !
          </h2>
          <p className="text-gray-600">
            Voici un aperçu de votre performance commerciale
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Prospects</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProspects}</div>
              <p className="text-xs text-muted-foreground">
                prospects enregistrés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">RDV Programmés</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.scheduledAppointments}</div>
              <p className="text-xs text-muted-foreground">
                à venir
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Conversions</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.convertedProspects}</div>
              <p className="text-xs text-muted-foreground">
                ce mois
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">CA Mensuel</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(stats.monthlyRevenue / 1000000).toFixed(1)}M
              </div>
              <p className="text-xs text-muted-foreground">
                FCFA générés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Taux Conversion</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">
                performance
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Relances</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingFollowUps}</div>
              <p className="text-xs text-muted-foreground">
                en attente
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="today" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="today">Aujourd'hui</TabsTrigger>
            <TabsTrigger value="prospects">Mes Prospects</TabsTrigger>
            <TabsTrigger value="activities">Activités</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Rendez-vous d'aujourd'hui</CardTitle>
                <CardDescription>
                  Vos appointments programmés pour aujourd'hui
                </CardDescription>
              </CardHeader>
              <CardContent>
                {todayAppointments.length > 0 ? (
                  <div className="space-y-4">
                    {todayAppointments.map((appointment) => (
                      <div key={appointment.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="bg-blue-100 rounded-full p-2">
                            <Calendar className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium">{appointment.clientName}</div>
                            <div className="text-sm text-gray-500">{appointment.company}</div>
                            <div className="text-sm text-gray-500">{appointment.phone}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium">
                            {new Date(appointment.appointmentDate).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                          <Badge className={getStatusBadge(appointment.status)}>
                            {appointment.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun rendez-vous</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Vous n'avez pas de rendez-vous programmé pour aujourd'hui
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="prospects" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Mes Prospects</CardTitle>
                    <CardDescription>
                      Gérer et suivre vos prospects
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Rechercher..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 w-64"
                      />
                    </div>
                    <Button variant="outline">
                      <Filter className="h-4 w-4 mr-2" />
                      Filtres
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead>Entreprise</TableHead>
                      <TableHead>Téléphone</TableHead>
                      <TableHead>RDV</TableHead>
                      <TableHead>Valeur</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProspects.map((prospect) => (
                      <TableRow key={prospect.id}>
                        <TableCell className="font-medium">{prospect.clientName}</TableCell>
                        <TableCell>{prospect.company}</TableCell>
                        <TableCell>{prospect.phone}</TableCell>
                        <TableCell>
                          {new Date(prospect.appointmentDate).toLocaleDateString('fr-FR')}
                        </TableCell>
                        <TableCell>
                          {prospect.estimatedValue.toLocaleString()} FCFA
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusBadge(prospect.status)}>
                            {prospect.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-1" />
                            Voir
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {filteredProspects.length === 0 && (
                  <div className="text-center py-8">
                    <Target className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun prospect</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Commencez par créer votre premier prospect
                    </p>
                    <div className="mt-6">
                      <Button onClick={() => navigate('/prospects/new')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nouveau Prospect
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activities" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Activités Récentes</CardTitle>
                <CardDescription>
                  Vos dernières interactions commerciales
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <div className="bg-gray-100 rounded-full p-2">
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{activity.description}</div>
                        {activity.prospectName && (
                          <div className="text-sm text-gray-500">
                            Prospect: {activity.prospectName}
                          </div>
                        )}
                        <div className="text-sm text-gray-500">
                          {new Date(activity.date).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                      <Badge variant={activity.outcome === 'successful' ? 'default' : 'secondary'}>
                        {activity.outcome}
                      </Badge>
                    </div>
                  ))}
                </div>

                {recentActivities.length === 0 && (
                  <div className="text-center py-8">
                    <Activity className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune activité</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Vos activités commerciales apparaîtront ici
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Objectifs du Mois</CardTitle>
                  <CardDescription>
                    Votre progression vers les objectifs mensuels
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm">
                        <span>Prospects créés</span>
                        <span>{stats.totalProspects}/50</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${Math.min((stats.totalProspects / 50) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm">
                        <span>Conversions</span>
                        <span>{stats.convertedProspects}/10</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full" 
                          style={{ width: `${Math.min((stats.convertedProspects / 10) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Analyses</CardTitle>
                  <CardDescription>
                    Recommandations personnalisées
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.conversionRate < 10 && (
                      <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                        <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-yellow-800">
                            Taux de conversion faible
                          </div>
                          <div className="text-sm text-yellow-700">
                            Considérez améliorer votre approche de qualification des prospects
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {stats.pendingFollowUps > 5 && (
                      <div className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-red-800">
                            Relances en retard
                          </div>
                          <div className="text-sm text-red-700">
                            Vous avez {stats.pendingFollowUps} relances en attente
                          </div>
                        </div>
                      </div>
                    )}

                    {stats.conversionRate >= 15 && (
                      <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-green-800">
                            Excellente performance !
                          </div>
                          <div className="text-sm text-green-700">
                            Votre taux de conversion est au-dessus de la moyenne
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
