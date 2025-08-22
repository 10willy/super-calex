import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  CreditCard,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Eye,
  Download,
  Filter,
  BarChart3,
  PieChart,
  LineChart,
  Bell
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import DatabaseStatusIndicator from '@/components/DatabaseStatusIndicator';

interface ReportsData {
  overview: OverviewStats;
  patients: PatientStats;
  consultations: ConsultationStats;
  workflow: WorkflowStats;
  financial: FinancialStats;
  performance: PerformanceStats;
  recentActivity: ActivityItem[];
}

interface OverviewStats {
  totalPatients: number;
  todayConsultations: number;
  pendingPayments: number;
  completedWorkflows: number;
  monthlyRevenue: number;
  growthRate: number;
}

interface PatientStats {
  total: number;
  newThisMonth: number;
  byAcquisitionSource: { source: string; count: number }[];
  byCity: { city: string; count: number }[];
  ageDistribution: { range: string; count: number }[];
  insuranceRatio: { insured: number; uninsured: number };
}

interface ConsultationStats {
  total: number;
  scheduled: number;
  completed: number;
  inProgress: number;
  byDoctor: { doctor: string; count: number }[];
  averageDuration: number;
  completionRate: number;
}

interface WorkflowStats {
  totalWorkflows: number;
  averageCompletionTime: number;
  stepDistribution: { step: string; count: number }[];
  blockedWorkflows: number;
  completionRate: number;
  bottlenecks: { step: string; averageTime: number }[];
}

interface FinancialStats {
  totalRevenue: number;
  monthlyRevenue: number;
  pendingPayments: number;
  averageOrderValue: number;
  paymentMethods: { method: string; amount: number }[];
  revenueByType: { type: string; amount: number }[];
}

interface PerformanceStats {
  patientSatisfaction: number;
  averageProcessingTime: number;
  staffUtilization: { staff: string; utilization: number }[];
  systemUptime: number;
  errorRate: number;
}

interface ActivityItem {
  id: string;
  type: 'patient_created' | 'consultation_completed' | 'payment_received' | 'workflow_step';
  description: string;
  timestamp: Date;
  user?: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export default function Reports() {
  const { token } = useAuth();
  const [data, setData] = useState<ReportsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    if (!token) return;

    try {
      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setData(result.data);
          setLastUpdated(new Date(result.lastUpdated));
          setError(null);
        } else {
          setError('Erreur lors du chargement des rapports');
        }
      } else {
        setError('Impossible de charger les rapports');
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      setError('Erreur de connexion');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Initial load
  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchReports();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchReports]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('fr-FR').format(num);
  };

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'patient_created': return <Users className="h-4 w-4" />;
      case 'consultation_completed': return <Calendar className="h-4 w-4" />;
      case 'payment_received': return <CreditCard className="h-4 w-4" />;
      case 'workflow_step': return <Activity className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: ActivityItem['severity']) => {
    switch (severity) {
      case 'success': return 'text-green-600 bg-green-100';
      case 'warning': return 'text-yellow-600 bg-yellow-100';
      case 'error': return 'text-red-600 bg-red-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Chargement des rapports...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => fetchReports()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <p className="text-gray-600">Aucune donnée disponible</p>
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
                <h1 className="text-2xl font-bold text-gray-900">Rapports & Analytics</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-500">
                {lastUpdated && (
                  <span>Mis à jour: {lastUpdated.toLocaleTimeString('fr-FR')}</span>
                )}
              </div>
              
              <Button
                onClick={() => setAutoRefresh(!autoRefresh)}
                variant={autoRefresh ? "default" : "outline"}
                size="sm"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
                Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
              </Button>
              
              <Button onClick={fetchReports} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Actualiser
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Database Status */}
        <DatabaseStatusIndicator />

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Patients Total</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(data.overview.totalPatients)}</div>
              <p className="text-xs text-muted-foreground">
                +{data.patients.newThisMonth} ce mois
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Consultations Aujourd'hui</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.overview.todayConsultations}</div>
              <p className="text-xs text-muted-foreground">
                {data.consultations.inProgress} en cours
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Paiements en Attente</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.overview.pendingPayments}</div>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(data.financial.pendingPayments)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Workflows Terminés</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(data.overview.completedWorkflows)}</div>
              <p className="text-xs text-muted-foreground">
                {data.workflow.completionRate.toFixed(1)}% taux de succès
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">CA Mensuel</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(data.overview.monthlyRevenue)}</div>
              <p className="text-xs text-green-600 flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                +{data.overview.growthRate.toFixed(1)}%
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Satisfaction</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.performance.patientSatisfaction.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">
                {data.performance.systemUptime.toFixed(1)}% uptime
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Reports Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
            <TabsTrigger value="patients">Patients</TabsTrigger>
            <TabsTrigger value="consultations">Consultations</TabsTrigger>
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
            <TabsTrigger value="financial">Financier</TabsTrigger>
            <TabsTrigger value="activity">Activité</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Patient Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Répartition des Patients</CardTitle>
                  <CardDescription>Par source d'acquisition</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {data.patients.byAcquisitionSource.map((source, index) => (
                      <div key={source.source} className="flex items-center">
                        <div className="w-32 text-sm">{source.source}</div>
                        <div className="flex-1 mx-3">
                          <Progress 
                            value={(source.count / data.patients.total) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="w-16 text-sm text-right font-medium">
                          {source.count}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Revenue Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle>Revenus par Type</CardTitle>
                  <CardDescription>Répartition du chiffre d'affaires</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {data.financial.revenueByType.map((type, index) => (
                      <div key={type.type} className="flex items-center">
                        <div className="w-32 text-sm">{type.type}</div>
                        <div className="flex-1 mx-3">
                          <Progress 
                            value={(type.amount / data.financial.totalRevenue) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="w-24 text-sm text-right font-medium">
                          {formatCurrency(type.amount)}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="patients" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Patients by City */}
              <Card>
                <CardHeader>
                  <CardTitle>Patients par Ville</CardTitle>
                  <CardDescription>Top 10 des villes</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {data.patients.byCity.slice(0, 10).map((city, index) => (
                      <div key={city.city} className="flex items-center justify-between">
                        <span className="text-sm">{city.city}</span>
                        <Badge variant="secondary">{city.count}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Age Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Répartition par Âge</CardTitle>
                  <CardDescription>Distribution démographique</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {data.patients.ageDistribution.map((age, index) => (
                      <div key={age.range} className="flex items-center">
                        <div className="w-16 text-sm">{age.range}</div>
                        <div className="flex-1 mx-3">
                          <Progress 
                            value={(age.count / data.patients.total) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="w-16 text-sm text-right font-medium">
                          {age.count}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Insurance Ratio */}
            <Card>
              <CardHeader>
                <CardTitle>Couverture Assurance</CardTitle>
                <CardDescription>Répartition patients assurés/non assurés</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">
                      {formatNumber(data.patients.insuranceRatio.insured)}
                    </div>
                    <div className="text-sm text-gray-600">Assurés</div>
                    <div className="text-xs text-gray-500">
                      {((data.patients.insuranceRatio.insured / data.patients.total) * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-red-600">
                      {formatNumber(data.patients.insuranceRatio.uninsured)}
                    </div>
                    <div className="text-sm text-gray-600">Non assurés</div>
                    <div className="text-xs text-gray-500">
                      {((data.patients.insuranceRatio.uninsured / data.patients.total) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="consultations" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Consultation Status */}
              <Card>
                <CardHeader>
                  <CardTitle>État des Consultations</CardTitle>
                  <CardDescription>Répartition par statut</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center">
                        <Calendar className="h-5 w-5 text-blue-600 mr-2" />
                        <span>Programmées</span>
                      </div>
                      <Badge>{formatNumber(data.consultations.scheduled)}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <div className="flex items-center">
                        <Clock className="h-5 w-5 text-yellow-600 mr-2" />
                        <span>En cours</span>
                      </div>
                      <Badge>{formatNumber(data.consultations.inProgress)}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center">
                        <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                        <span>Terminées</span>
                      </div>
                      <Badge>{formatNumber(data.consultations.completed)}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Consultations by Doctor */}
              <Card>
                <CardHeader>
                  <CardTitle>Consultations par Médecin</CardTitle>
                  <CardDescription>Top 5 des médecins</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {data.consultations.byDoctor.map((doctor, index) => (
                      <div key={doctor.doctor} className="flex items-center">
                        <div className="w-24 text-sm">{doctor.doctor}</div>
                        <div className="flex-1 mx-3">
                          <Progress 
                            value={(doctor.count / data.consultations.total) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="w-16 text-sm text-right font-medium">
                          {doctor.count}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="workflow" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Workflow Statistics */}
              <Card>
                <CardHeader>
                  <CardTitle>Statistiques Workflow</CardTitle>
                  <CardDescription>Performance globale</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {data.workflow.averageCompletionTime.toFixed(1)}
                      </div>
                      <div className="text-sm text-gray-600">Jours moyen</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {data.workflow.completionRate.toFixed(1)}%
                      </div>
                      <div className="text-sm text-gray-600">Taux de succès</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {formatNumber(data.workflow.totalWorkflows)}
                      </div>
                      <div className="text-sm text-gray-600">Total workflows</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {data.workflow.blockedWorkflows}
                      </div>
                      <div className="text-sm text-gray-600">Bloqués</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Bottlenecks */}
              <Card>
                <CardHeader>
                  <CardTitle>Goulots d'Étranglement</CardTitle>
                  <CardDescription>Étapes les plus lentes</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {data.workflow.bottlenecks.map((bottleneck, index) => (
                      <div key={bottleneck.step} className="flex items-center justify-between p-2 bg-orange-50 rounded">
                        <span className="text-sm">{bottleneck.step}</span>
                        <Badge variant="outline">{bottleneck.averageTime.toFixed(1)}j</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="financial" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Payment Methods */}
              <Card>
                <CardHeader>
                  <CardTitle>Moyens de Paiement</CardTitle>
                  <CardDescription>Répartition des paiements</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {data.financial.paymentMethods.map((method, index) => (
                      <div key={method.method} className="flex items-center">
                        <div className="w-32 text-sm">{method.method}</div>
                        <div className="flex-1 mx-3">
                          <Progress 
                            value={(method.amount / data.financial.totalRevenue) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="w-24 text-sm text-right font-medium">
                          {formatCurrency(method.amount)}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Financial KPIs */}
              <Card>
                <CardHeader>
                  <CardTitle>Indicateurs Financiers</CardTitle>
                  <CardDescription>Métriques clés</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Chiffre d'affaires total</span>
                      <span className="font-bold">{formatCurrency(data.financial.totalRevenue)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">CA mensuel</span>
                      <span className="font-bold">{formatCurrency(data.financial.monthlyRevenue)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Valeur moyenne commande</span>
                      <span className="font-bold">{formatCurrency(data.financial.averageOrderValue)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-red-600">Paiements en attente</span>
                      <span className="font-bold text-red-600">{formatCurrency(data.financial.pendingPayments)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Activité en Temps Réel</span>
                  <Badge variant="outline" className="animate-pulse">LIVE</Badge>
                </CardTitle>
                <CardDescription>Dernières activités système</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {data.recentActivity.map((activity, index) => (
                    <div key={activity.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                      <div className={`p-2 rounded-full ${getSeverityColor(activity.severity)}`}>
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900">
                          {activity.description}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(activity.timestamp).toLocaleString('fr-FR')}
                          {activity.user && ` • ${activity.user}`}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {activity.type}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
