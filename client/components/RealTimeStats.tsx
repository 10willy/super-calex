import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Calendar, 
  CreditCard, 
  Package, 
  Clock,
  TrendingUp,
  RefreshCw,
  Activity
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { DashboardStats } from '@shared/api';

interface RealTimeStatsProps {
  stats: DashboardStats;
  isLoading: boolean;
  lastUpdated: Date | null;
  onRefresh: () => void;
}

const RealTimeStats: React.FC<RealTimeStatsProps> = ({
  stats,
  isLoading,
  lastUpdated,
  onRefresh
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const statsCards = [
    {
      title: "Rendez-vous Aujourd'hui",
      value: stats.todayAppointments,
      icon: Calendar,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      description: "Consultations prévues"
    },
    {
      title: "Consultations en Attente",
      value: stats.pendingConsultations,
      icon: Clock,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      description: "À traiter"
    },
    {
      title: "Paiements en Attente",
      value: stats.awaitingPayment,
      icon: CreditCard,
      color: "text-red-600",
      bgColor: "bg-red-50",
      description: "À encaisser"
    },
    {
      title: "Commandes en Cours",
      value: stats.ordersInProgress,
      icon: Package,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      description: "En fabrication"
    },
    {
      title: "Prêts pour Retrait",
      value: stats.readyForPickup,
      icon: Package,
      color: "text-green-600",
      bgColor: "bg-green-50",
      description: "À livrer"
    },
    {
      title: "Revenus du Mois",
      value: formatCurrency(stats.monthlyRevenue),
      icon: TrendingUp,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
      description: "Chiffre d'affaires",
      isAmount: true
    },
    {
      title: "Demandes d'Assurance",
      value: stats.insuranceClaims,
      icon: Users,
      color: "text-indigo-600",
      bgColor: "bg-indigo-50",
      description: "En traitement"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header with refresh */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Activity className="h-6 w-6" />
            Statistiques en Temps Réel
          </h2>
          {lastUpdated && (
            <p className="text-sm text-gray-600 mt-1">
              Dernière mise à jour: {formatDistanceToNow(lastUpdated, { 
                addSuffix: true, 
                locale: fr 
              })}
            </p>
          )}
        </div>
        
        <Button
          onClick={onRefresh}
          disabled={isLoading}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Actualiser
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card 
              key={stat.title}
              className={`relative overflow-hidden transition-all duration-200 hover:shadow-md ${
                isLoading ? 'opacity-75' : ''
              }`}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <div className={`text-2xl font-bold ${stat.color}`}>
                      {isLoading ? (
                        <div className="h-8 w-16 bg-gray-200 rounded animate-pulse" />
                      ) : (
                        stat.value
                      )}
                    </div>
                    {!stat.isAmount && !isLoading && (
                      <Badge 
                        variant="secondary" 
                        className="text-xs"
                      >
                        {typeof stat.value === 'number' && stat.value > 0 ? 'Actif' : 'Vide'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-600">
                    {stat.description}
                  </p>
                </div>
              </CardContent>
              
              {/* Loading overlay */}
              {isLoading && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                  <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Summary Card */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Aperçu de l'Activité
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-blue-700 font-medium">Total Patients:</span>
                  <span className="ml-2 text-blue-900">
                    {stats.todayAppointments + stats.pendingConsultations}
                  </span>
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Revenus:</span>
                  <span className="ml-2 text-blue-900">
                    {formatCurrency(stats.monthlyRevenue)}
                  </span>
                </div>
                <div>
                  <span className="text-blue-700 font-medium">En Attente:</span>
                  <span className="ml-2 text-blue-900">
                    {stats.awaitingPayment + stats.pendingConsultations}
                  </span>
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Commandes:</span>
                  <span className="ml-2 text-blue-900">
                    {stats.ordersInProgress + stats.readyForPickup}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-center">
              <Activity className="h-8 w-8 text-blue-600 mb-2" />
              <Badge variant="outline" className="text-blue-700 border-blue-300">
                Temps Réel
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealTimeStats;
