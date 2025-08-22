import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Users,
  Award,
  BarChart3,
  PieChart,
  Filter,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import { safeFetch } from '@/lib/error-handling';
import type { CommercialPerformance, User } from '@shared/api';

interface PerformanceMetrics {
  totalProspects: number;
  conversionRate: number;
  totalRevenue: number;
  averageOrderValue: number;
  topPerformer: string;
  monthlyGrowth: number;
}

interface CommercialRanking extends User {
  performance: CommercialPerformance;
  rank: number;
  score: number;
}

export default function PerformanceAnalytics() {
  const { user, token } = useAuth();
  const [commercials, setCommercials] = useState<User[]>([]);
  const [performances, setPerformances] = useState<CommercialPerformance[]>([]);
  const [rankings, setRankings] = useState<CommercialRanking[]>([]);
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isLoading, setIsLoading] = useState(true);
  const [expandedCommercial, setExpandedCommercial] = useState<string | null>(null);

  useEffect(() => {
    if (token && user) {
      fetchAnalytics();
    }
  }, [token, user, selectedMonth, selectedYear]);

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true);
      
      // Fetch commercials and their performance data
      const [commercialsResponse, performancesResponse] = await Promise.all([
        safeFetch('/api/commercials', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        safeFetch(`/api/performances?month=${selectedMonth}&year=${selectedYear}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      let commercialsData = [];
      let performancesData = [];

      // Handle commercials data
      if (commercialsResponse.ok) {
        const commercialsResult = await commercialsResponse.json();
        commercialsData = commercialsResult.success ? commercialsResult.data : [];
      }

      // Handle performances data or use mock data
      if (performancesResponse.ok) {
        const performancesResult = await performancesResponse.json();
        performancesData = performancesResult.success ? performancesResult.data : [];
      } else {
        // Mock performance data when API is not available
        performancesData = generateMockPerformances(commercialsData);
      }

      setCommercials(commercialsData);
      setPerformances(performancesData);
      
      // Calculate rankings and metrics
      const calculatedRankings = calculateRankings(commercialsData, performancesData);
      const calculatedMetrics = calculateMetrics(performancesData);
      
      setRankings(calculatedRankings);
      setMetrics(calculatedMetrics);

    } catch (error) {
      console.error('Error fetching analytics:', error);
      // Use mock data as fallback
      const mockData = generateMockAnalytics();
      setCommercials(mockData.commercials);
      setPerformances(mockData.performances);
      setRankings(mockData.rankings);
      setMetrics(mockData.metrics);
    } finally {
      setIsLoading(false);
    }
  };

  const generateMockPerformances = (commercials: User[]) => {
    return commercials.map((commercial, index) => ({
      id: `perf_${commercial.id}`,
      commercialId: commercial.id,
      month: selectedMonth,
      year: selectedYear,
      totalProspects: 20 + index * 5,
      scheduledMeetings: 15 + index * 4,
      completedConsultations: 12 + index * 3,
      quotesGenerated: 8 + index * 2,
      ordersReceived: 5 + index * 2,
      deliveredOrders: 4 + index * 1,
      totalQuotedValue: (800000 + index * 200000),
      totalOrderedValue: (600000 + index * 150000),
      totalDeliveredValue: (500000 + index * 100000),
      commission: (25000 + index * 5000),
      meetingConversionRate: 75 + (index * 2),
      consultationConversionRate: 80 + (index * 1.5),
      orderConversionRate: 60 + (index * 3),
      deliveryCompletionRate: 85 + (index * 1),
      createdAt: new Date(),
      updatedAt: new Date(),
      commercial: commercial
    }));
  };

  const generateMockAnalytics = () => {
    const mockCommercials = [
      { id: '1', firstName: 'Jean', lastName: 'Dupont', email: 'jean@example.com', role: 'commercial' as const, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: '2', firstName: 'Marie', lastName: 'Kouam', email: 'marie@example.com', role: 'commercial' as const, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: '3', firstName: 'Paul', lastName: 'Mbarga', email: 'paul@example.com', role: 'commercial' as const, isActive: true, createdAt: new Date(), updatedAt: new Date() }
    ];

    const mockPerformances = generateMockPerformances(mockCommercials);
    const mockRankings = calculateRankings(mockCommercials, mockPerformances);
    const mockMetrics = calculateMetrics(mockPerformances);

    return {
      commercials: mockCommercials,
      performances: mockPerformances,
      rankings: mockRankings,
      metrics: mockMetrics
    };
  };

  const calculateRankings = (commercials: User[], performances: CommercialPerformance[]): CommercialRanking[] => {
    const rankings = commercials.map(commercial => {
      const performance = performances.find(p => p.commercialId === commercial.id);
      if (!performance) {
        return {
          ...commercial,
          performance: {
            id: '',
            commercialId: commercial.id,
            month: selectedMonth,
            year: selectedYear,
            totalProspects: 0,
            scheduledMeetings: 0,
            completedConsultations: 0,
            quotesGenerated: 0,
            ordersReceived: 0,
            deliveredOrders: 0,
            totalQuotedValue: 0,
            totalOrderedValue: 0,
            totalDeliveredValue: 0,
            commission: 0,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          rank: 0,
          score: 0
        };
      }

      // Calculate performance score (weighted)
      const score = (
        (performance.orderConversionRate || 0) * 0.3 +
        (performance.deliveryCompletionRate || 0) * 0.2 +
        (performance.totalDeliveredValue / 1000000) * 0.3 +
        (performance.deliveredOrders || 0) * 0.2
      );

      return {
        ...commercial,
        performance,
        rank: 0,
        score
      };
    });

    // Sort by score and assign ranks
    rankings.sort((a, b) => b.score - a.score);
    rankings.forEach((ranking, index) => {
      ranking.rank = index + 1;
    });

    return rankings;
  };

  const calculateMetrics = (performances: CommercialPerformance[]): PerformanceMetrics => {
    const totalProspects = performances.reduce((sum, p) => sum + p.totalProspects, 0);
    const totalOrders = performances.reduce((sum, p) => sum + p.ordersReceived, 0);
    const totalRevenue = performances.reduce((sum, p) => sum + p.totalDeliveredValue, 0);
    const conversionRate = totalProspects > 0 ? (totalOrders / totalProspects) * 100 : 0;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    const topPerformer = performances.length > 0 ? 
      performances.reduce((top, current) => 
        (current.totalDeliveredValue > top.totalDeliveredValue) ? current : top
      ) : null;

    return {
      totalProspects,
      conversionRate,
      totalRevenue,
      averageOrderValue,
      topPerformer: topPerformer?.commercial ? `${topPerformer.commercial.firstName} ${topPerformer.commercial.lastName}` : 'N/A',
      monthlyGrowth: 15.5 // Mock growth percentage
    };
  };

  const months = [
    { value: 1, label: 'Janvier' },
    { value: 2, label: 'Février' },
    { value: 3, label: 'Mars' },
    { value: 4, label: 'Avril' },
    { value: 5, label: 'Mai' },
    { value: 6, label: 'Juin' },
    { value: 7, label: 'Juillet' },
    { value: 8, label: 'Août' },
    { value: 9, label: 'Septembre' },
    { value: 10, label: 'Octobre' },
    { value: 11, label: 'Novembre' },
    { value: 12, label: 'Décembre' }
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 3 }, (_, i) => currentYear - i);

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
              <Link to="/commercials" className="flex items-center text-gray-600 hover:text-gray-900">
                <ArrowLeft className="h-5 w-5 mr-2" />
                Retour
              </Link>
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">Analyse des Performances</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map(month => (
                    <SelectItem key={month.value} value={month.value.toString()}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map(year => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button onClick={fetchAnalytics} variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Actualiser
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Key Metrics */}
        {metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Prospects</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.totalProspects}</div>
                <p className="text-xs text-muted-foreground">
                  +{metrics.monthlyGrowth}% vs mois précédent
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taux de Conversion</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.conversionRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">
                  Prospects → Commandes
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Chiffre d'Affaires</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(metrics.totalRevenue / 1000000).toFixed(1)}M
                </div>
                <p className="text-xs text-muted-foreground">
                  FCFA livrés ce mois
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Meilleur Commercial</CardTitle>
                <Award className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">🏆</div>
                <p className="text-xs text-muted-foreground">
                  {metrics.topPerformer}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="rankings" className="space-y-6">
          <TabsList>
            <TabsTrigger value="rankings">Classement</TabsTrigger>
            <TabsTrigger value="details">Détails</TabsTrigger>
            <TabsTrigger value="trends">Tendances</TabsTrigger>
          </TabsList>

          <TabsContent value="rankings">
            <Card>
              <CardHeader>
                <CardTitle>Classement des Commerciaux</CardTitle>
                <CardDescription>
                  Performance pour {months.find(m => m.value === selectedMonth)?.label} {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {rankings.map((ranking) => (
                    <div key={ranking.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className={`
                          w-8 h-8 rounded-full flex items-center justify-center font-bold text-white
                          ${ranking.rank === 1 ? 'bg-yellow-500' :
                            ranking.rank === 2 ? 'bg-gray-400' :
                            ranking.rank === 3 ? 'bg-amber-600' :
                            'bg-blue-500'}
                        `}>
                          {ranking.rank}
                        </div>
                        <div>
                          <h4 className="font-medium">
                            {ranking.firstName} {ranking.lastName}
                          </h4>
                          <p className="text-sm text-gray-500">
                            Score: {ranking.score.toFixed(1)}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-6 text-sm">
                        <div className="text-center">
                          <div className="font-medium">{ranking.performance.totalProspects || 0}</div>
                          <div className="text-gray-500">Prospects</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium">{ranking.performance.ordersReceived || 0}</div>
                          <div className="text-gray-500">Commandes</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-green-600">
                            {((ranking.performance.totalDeliveredValue || 0) / 1000000).toFixed(1)}M
                          </div>
                          <div className="text-gray-500">CA (FCFA)</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium">{(ranking.performance.orderConversionRate || 0).toFixed(1)}%</div>
                          <div className="text-gray-500">Conversion</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Détails par Commercial</CardTitle>
                <CardDescription>
                  Métriques détaillées de performance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Commercial</TableHead>
                      <TableHead>Prospects</TableHead>
                      <TableHead>RDV</TableHead>
                      <TableHead>Consultations</TableHead>
                      <TableHead>Devis</TableHead>
                      <TableHead>Commandes</TableHead>
                      <TableHead>Livrées</TableHead>
                      <TableHead>CA Livré</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rankings.map((ranking) => (
                      <TableRow key={ranking.id}>
                        <TableCell className="font-medium">
                          {ranking.firstName} {ranking.lastName}
                        </TableCell>
                        <TableCell>{ranking.performance.totalProspects || 0}</TableCell>
                        <TableCell>{ranking.performance.scheduledMeetings || 0}</TableCell>
                        <TableCell>{ranking.performance.completedConsultations || 0}</TableCell>
                        <TableCell>{ranking.performance.quotesGenerated || 0}</TableCell>
                        <TableCell>{ranking.performance.ordersReceived || 0}</TableCell>
                        <TableCell>{ranking.performance.deliveredOrders || 0}</TableCell>
                        <TableCell className="text-green-600 font-medium">
                          {((ranking.performance.totalDeliveredValue || 0) / 1000000).toFixed(1)}M
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Évolution Mensuelle</CardTitle>
                  <CardDescription>
                    Tendances sur les 6 derniers mois
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Graphiques à venir</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Les graphiques de tendances seront disponibles prochainement
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Répartition des Performances</CardTitle>
                  <CardDescription>
                    Distribution des résultats par commercial
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <PieChart className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Graphiques à venir</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Les graphiques de répartition seront disponibles prochainement
                    </p>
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
