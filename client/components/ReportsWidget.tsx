import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  Users, 
  Calendar, 
  CreditCard, 
  Activity, 
  Eye,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useDashboardStats } from '@/hooks/useRealtimeReports';

interface QuickStats {
  totalPatients: number;
  todayConsultations: number;
  pendingPayments: number;
  monthlyRevenue: number;
  growthRate: number;
  patientSatisfaction: number;
}

export function ReportsWidget() {
  const { stats, isLoading, error, refresh } = useDashboardStats();
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    if (stats) {
      setLastUpdated(new Date());
    }
  }, [stats]);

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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="h-5 w-5 mr-2 text-blue-600" />
            Aperçu des Rapports
          </CardTitle>
          <CardDescription>Statistiques en temps réel</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-6 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="h-5 w-5 mr-2 text-red-600" />
            Aperçu des Rapports
          </CardTitle>
          <CardDescription>Erreur de chargement</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-red-600 text-sm mb-2">{error}</p>
            <Button onClick={refresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Réessayer
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center">
              <Activity className="h-5 w-5 mr-2 text-blue-600" />
              Aperçu des Rapports
            </CardTitle>
            <CardDescription>
              Statistiques en temps réel • 
              <span className="text-xs ml-1">
                {lastUpdated.toLocaleTimeString('fr-FR')}
              </span>
            </CardDescription>
          </div>
          <Badge variant="outline" className="animate-pulse">LIVE</Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center text-sm text-gray-600">
              <Users className="h-4 w-4 mr-1" />
              Patients Total
            </div>
            <div className="text-xl font-bold">
              {stats ? formatNumber(stats.totalPatients) : '---'}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className="h-4 w-4 mr-1" />
              Consultations Aujourd'hui
            </div>
            <div className="text-xl font-bold">
              {stats ? stats.todayConsultations : '---'}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center text-sm text-gray-600">
              <CreditCard className="h-4 w-4 mr-1" />
              Paiements en Attente
            </div>
            <div className="text-xl font-bold text-orange-600">
              {stats ? stats.pendingPayments : '---'}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center text-sm text-gray-600">
              <Eye className="h-4 w-4 mr-1" />
              Satisfaction
            </div>
            <div className="text-xl font-bold text-green-600">
              {stats ? `${stats.patientSatisfaction?.toFixed(1) || '0'}%` : '---'}
            </div>
          </div>
        </div>

        {/* Revenue Section */}
        {stats && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Chiffre d'Affaires Mensuel</div>
                <div className="text-2xl font-bold text-blue-700">
                  {formatCurrency(stats.monthlyRevenue)}
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center text-green-600 text-sm font-medium">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +{stats.growthRate?.toFixed(1) || '0'}%
                </div>
                <div className="text-xs text-gray-500">vs mois précédent</div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link to="/reports">
              <Eye className="h-4 w-4 mr-2" />
              Voir Rapports
            </Link>
          </Button>
          
          <Button onClick={refresh} variant="ghost" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Mini version for dashboard
export function ReportsMiniWidget() {
  const { stats, isLoading } = useDashboardStats();

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-lg">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-6 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  return (
    <Link to="/reports" className="block group">
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-lg hover:shadow-md transition-all duration-200 border border-purple-100 hover:border-purple-300">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-purple-600 font-medium">Rapports & Analytics</div>
            <div className="text-2xl font-bold text-purple-700">
              {stats ? formatNumber(stats.totalPatients) : '---'}
            </div>
            <div className="text-xs text-purple-500">patients total</div>
          </div>
          <div className="flex items-center text-purple-600 group-hover:text-purple-700">
            <ArrowRight className="h-5 w-5" />
          </div>
        </div>
        
        {stats && (
          <div className="mt-3 flex items-center text-xs text-purple-600">
            <TrendingUp className="h-3 w-3 mr-1" />
            CA: {formatCurrency(stats.monthlyRevenue)}
          </div>
        )}
      </div>
    </Link>
  );

  function formatNumber(num: number) {
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      notation: 'compact',
      maximumFractionDigits: 0
    }).format(amount);
  }
}

export default ReportsWidget;
