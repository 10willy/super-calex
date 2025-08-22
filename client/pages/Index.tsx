import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  Calendar,
  Users,
  CreditCard,
  Package,
  Clock,
  TrendingUp,
  Activity,
  Stethoscope,
  Shield,
  Wrench,
  FileText,
  Bell,
  Search,
  Menu,
  Settings,
  LogOut,
  Target,
  BarChart3
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/auth';
import { useRBAC } from '@/lib/rbac-auth';
import { NotificationBell, NotificationPanel } from '@/lib/notifications';
import { NetworkHealthCheck } from '@/components/NetworkHealthCheck';
import { integrationService, formatCurrency as formatIntegrationCurrency } from '@/lib/integration';
import { useDashboardUpdates } from '@/hooks/useDashboardUpdates';
import RealTimeStats from '@/components/RealTimeStats';
import ActivityFeed from '@/components/ActivityFeed';
import { ReportsMiniWidget } from '@/components/ReportsWidget';
import { setupAutoEventEmission } from '@/lib/record-events';
import { getRoleWelcomeMessage, getRoleQuickActions } from '@/lib/role-redirection';
import type { DashboardStats } from '@shared/api';

export default function Index() {
  const { user: currentUser, logout, token } = useAuth();
  const { canAccessModule, userRole, isAdmin } = useRBAC();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);

  // Use the new real-time dashboard updates hook
  const {
    stats,
    isLoading: isLoadingStats,
    lastUpdated,
    recentUpdates,
    refresh
  } = useDashboardUpdates({
    refreshInterval: 30000, // 30 seconds
    enableNotifications: true,
    enableRealTimeUpdates: true
  });

  const [integrationStats, setIntegrationStats] = useState({
    totalConversions: 0,
    totalAttributedRevenue: 0,
    activeWorkflows: 0,
    pendingIntegrations: 0
  });

  // Setup automatic event emission for dashboard updates
  useEffect(() => {
    setupAutoEventEmission();
    console.log('✅ Auto event emission setup completed');
  }, []);

  // Initialize integration stats
  useEffect(() => {
    if (token && currentUser) {
      integrationService.initializeDefaultWorkflows();
      setIntegrationStats(integrationService.getIntegrationStats());
    }
  }, [token, currentUser]);

  // Commercial-specific quick actions
  const commercialQuickActions = [
    {
      title: 'Tableau de Bord',
      description: 'Mon tableau de bord commercial',
      icon: BarChart3,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      hoverColor: 'hover:from-blue-600 hover:to-blue-700',
      textColor: 'text-blue-700',
      bgColor: 'bg-blue-50',
      href: '/commercial-dashboard'
    },
    {
      title: 'Nouveau Prospect',
      description: 'Ajouter un nouveau prospect',
      icon: Users,
      color: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
      hoverColor: 'hover:from-emerald-600 hover:to-emerald-700',
      textColor: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      href: '/prospects/new'
    },
    {
      title: 'Mes Prospects',
      description: 'Gérer mes prospects',
      icon: Target,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      hoverColor: 'hover:from-purple-600 hover:to-purple-700',
      textColor: 'text-purple-700',
      bgColor: 'bg-purple-50',
      href: '/prospects'
    },
    {
      title: 'Planning RDV',
      description: 'Voir mes rendez-vous',
      icon: Calendar,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600',
      hoverColor: 'hover:from-orange-600 hover:to-orange-700',
      textColor: 'text-orange-700',
      bgColor: 'bg-orange-50',
      href: '/appointments'
    }
  ];

  const quickActions = userRole === 'commercial' ? commercialQuickActions : [
    {
      title: 'Nouveau Patient',
      description: 'Enregistrer un nouveau patient',
      icon: Users,
      color: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
      hoverColor: 'hover:from-emerald-600 hover:to-emerald-700',
      textColor: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      href: '/patients/new'
    },
    {
      title: 'Rendez-vous',
      description: 'Programmer un rendez-vous',
      icon: Calendar,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      hoverColor: 'hover:from-blue-600 hover:to-blue-700',
      textColor: 'text-blue-700',
      bgColor: 'bg-blue-50',
      href: '/appointments/new'
    },
    {
      title: 'Consultation',
      description: 'Commencer une consultation',
      icon: Stethoscope,
      color: 'bg-gradient-to-br from-violet-500 to-violet-600',
      hoverColor: 'hover:from-violet-600 hover:to-violet-700',
      textColor: 'text-violet-700',
      bgColor: 'bg-violet-50',
      href: '/consultations/new'
    },
    {
      title: 'Paiement',
      description: 'Traiter un paiement',
      icon: CreditCard,
      color: 'bg-gradient-to-br from-amber-500 to-orange-500',
      hoverColor: 'hover:from-amber-600 hover:to-orange-600',
      textColor: 'text-amber-700',
      bgColor: 'bg-amber-50',
      href: '/payments/new'
    }
  ];

  // Import RBAC hook
  const moduleCards = [
    {
      title: 'Gestion Patients',
      description: 'Dossiers patients et historique médical',
      icon: Users,
      count: stats.pendingConsultations,
      href: '/patients',
      status: 'consultations en attente',
      requiredRole: null // Available to all authenticated users
    },
    {
      title: 'Prospection Commerciale',
      description: 'Suivi des rendez-vous et prospects',
      icon: Activity,
      count: stats.todayAppointments,
      href: userRole === 'commercial' ? '/commercial-dashboard' : '/prospects',
      status: 'RDV aujourd\'hui',
      requiredRole: null
    },
    {
      title: 'Consultations Médicales',
      description: 'Examens et prescriptions',
      icon: Stethoscope,
      count: stats.pendingConsultations,
      href: '/consultations',
      status: 'en cours',
      requiredRole: null
    },
    {
      title: 'Gestion Assurance',
      description: 'Factures proforma et prises en charge',
      icon: Shield,
      count: stats.insuranceClaims,
      href: '/insurance',
      status: 'dossiers actifs',
      requiredRole: null
    },
    {
      title: 'Atelier Technique',
      description: 'Montage et vérification des verres',
      icon: Wrench,
      count: stats.ordersInProgress,
      href: '/workshop',
      status: 'commandes en cours',
      requiredRole: null
    },
    {
      title: 'Caisse & Paiements',
      description: 'Encaissements et reçus',
      icon: CreditCard,
      count: stats.awaitingPayment,
      href: '/payments',
      status: 'en attente',
      requiredRole: null
    },
    {
      title: 'Rapports Financiers',
      description: 'CA commerciaux et états comptables PDF',
      icon: FileText,
      count: 0, // Updated monthly
      href: '/financial-reports',
      status: 'rapports mensuels',
      requiredRole: null, // Allow admin and accountant
      allowedRoles: ['admin', 'accountant'],
      isAdminOnly: true
    },
    {
      title: 'Gestion Commerciaux',
      description: 'Équipe commerciale et performances',
      icon: Users,
      count: 5, // Nombre de commerciaux
      href: '/commercials',
      status: 'commerciaux actifs',
      requiredRole: 'admin',
      isAdminOnly: true
    },
    {
      title: 'Gestion Utilisateurs',
      description: 'Administration des comptes utilisateurs',
      icon: Users,
      count: 8, // Total users
      href: '/user-management',
      status: 'utilisateurs actifs',
      requiredRole: 'admin',
      isAdminOnly: true
    },
    {
      title: 'Gestion des Rôles',
      description: 'Configuration des permissions et accès',
      icon: Shield,
      count: 8, // Total roles
      href: '/role-management',
      status: 'rôles configurés',
      requiredRole: 'admin',
      isAdminOnly: true
    },
    {
      title: 'Test Synchronisation',
      description: 'Vérification de l\'état de la base de données',
      icon: Activity,
      count: 0, // Will be updated based on sync status
      href: '/database-sync-test',
      status: 'tests disponibles',
      requiredRole: 'admin',
      isAdminOnly: true
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-sky-200 to-blue-300 relative">
      {/* Light professional gradient overlay pattern */}
      <div className="absolute inset-0 bg-gradient-to-tr from-sky-200/30 via-transparent to-blue-200/20"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.05),transparent_50%)] bg-[radial-gradient(circle_at_70%_80%,rgba(30,64,175,0.08),transparent_50%)]"></div>
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm border-b border-slate-200/30 shadow-lg sticky top-0 z-50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl blur-sm opacity-20"></div>
                  <div className="relative bg-gradient-to-br from-blue-500 to-indigo-600 p-2 rounded-xl">
                    <Eye className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                    CALEX'OPTIC
                  </h1>
                  <p className="text-xs font-medium text-slate-500">Cabinet d'Optique Médical</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Rechercher un patient..."
                  className="pl-10 w-64 border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 bg-slate-50"
                />
              </div>

              <NotificationBell onOpen={() => setShowNotifications(true)} />

              <div className="flex items-center space-x-3 bg-slate-50 rounded-full px-4 py-2 border border-slate-200">
                <Avatar className="ring-2 ring-slate-200">
                  <AvatarImage src="/placeholder.svg" />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold">
                    {currentUser ? `${currentUser.firstName[0]}${currentUser.lastName[0]}` : 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <p className="text-sm font-semibold text-slate-900">
                    {currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Utilisateur'}
                  </p>
                  <p className="text-xs font-medium text-slate-600 capitalize">
                    {currentUser?.role || 'Rôle'}
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="hover:bg-slate-100/80 transition-colors"
                onClick={() => navigate('/settings')}
              >
                <Settings className="h-4 w-4 text-slate-600" />
              </Button>

              <Button variant="ghost" size="sm" onClick={logout} className="hover:bg-red-50 hover:text-red-600 transition-colors">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Network Health Check */}
        <NetworkHealthCheck />

        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Bonjour, {currentUser?.firstName || 'Utilisateur'} 👋
          </h2>
          <p className="text-slate-600 mb-4">
            {currentUser ? getRoleWelcomeMessage(currentUser.role) : 'Voici un aperçu de votre activité aujourd\'hui'}
          </p>

          {/* Role-specific Quick Actions */}
          {currentUser && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Actions rapides</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {getRoleQuickActions(currentUser.role).map((action, index) => (
                  <Link
                    key={index}
                    to={action.href}
                    className="group bg-white rounded-lg p-4 hover:shadow-md transition-all duration-200 border border-slate-200 hover:border-blue-300"
                  >
                    <h4 className="font-medium text-slate-900 group-hover:text-blue-600 transition-colors">
                      {action.title}
                    </h4>
                    <p className="text-sm text-slate-600 mt-1">{action.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Reports Widget */}
          {currentUser && ['admin', 'doctor', 'receptionist', 'commercial'].includes(currentUser.role) && (
            <div className="mb-6">
              <ReportsMiniWidget />
            </div>
          )}
        </div>

        {/* Real-Time Statistics */}
        <div className="mb-8">
          <RealTimeStats
            stats={stats}
            isLoading={isLoadingStats}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
          />
        </div>

        {/* Activity Feed */}
        <div className="mb-8">
          <ActivityFeed
            activities={recentUpdates}
            maxItems={5}
            showTimestamps={true}
          />
        </div>

        {/* Integration Status */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-6">
            <div className="h-6 w-1 bg-gradient-to-b from-emerald-500 to-teal-600 rounded-full"></div>
            <h3 className="text-xl font-bold text-slate-900">État des Intégrations</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-700">Conversions Prospects</CardTitle>
                <div className="bg-cyan-500 p-2 rounded-lg shadow-sm">
                  <TrendingUp className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {integrationStats.totalConversions}
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Prospects convertis en patients
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-700">Revenus Attribués</CardTitle>
                <div className="bg-green-500 p-2 rounded-lg shadow-sm">
                  <CreditCard className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {(integrationStats.totalAttributedRevenue / 1000000).toFixed(1)}M
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  FCFA aux commerciaux
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-700">Workflows Actifs</CardTitle>
                <div className="bg-indigo-500 p-2 rounded-lg shadow-sm">
                  <Settings className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {integrationStats.activeWorkflows}
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Automatisations en cours
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-700">Sync Status</CardTitle>
                <div className="bg-teal-500 p-2 rounded-lg shadow-sm">
                  <Activity className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  <Badge className="bg-emerald-500 text-white border-0 text-sm font-semibold">
                    Synchronisé
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Modules synchronisés
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-6">
            <div className="h-6 w-1 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></div>
            <h3 className="text-xl font-bold text-slate-900">Actions Rapides</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickActions.map((action, index) => (
              <Link key={index} to={action.href}>
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer bg-white/95 backdrop-blur-sm border border-white/20 overflow-hidden hover:bg-white">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className={`${action.color} ${action.hoverColor} p-3 rounded-xl shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`}>
                        <action.icon className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-900 transition-colors mb-1">
                          {action.title}
                        </h4>
                        <p className="text-sm text-slate-600 transition-colors">
                          {action.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Module Cards */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-6">
            <div className="h-6 w-1 bg-gradient-to-b from-violet-500 to-purple-600 rounded-full"></div>
            <h3 className="text-xl font-bold text-white">Modules du Système</h3>
            {isAdmin() && (
              <Badge className="bg-blue-100 text-blue-800 ml-4">
                Mode Administrateur
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {moduleCards
              .filter(module => {
                // Show admin modules only to admins or specified roles
                if (module.isAdminOnly) {
                  if (module.allowedRoles) {
                    return module.allowedRoles.includes(userRole) || isAdmin();
                  }
                  return isAdmin();
                }
                // For other modules, show to all authenticated users
                return true;
              })
              .map((module, index) => (
                <Link key={index} to={module.href}>
                  <Card className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 cursor-pointer bg-white/95 backdrop-blur-sm border border-white/20 overflow-hidden hover:bg-white">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`${module.isAdminOnly ? 'bg-gradient-to-br from-red-500 to-red-600' : 'bg-gradient-to-br from-indigo-500 to-purple-600'} p-2.5 rounded-lg group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                            <module.icon className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-lg font-bold text-slate-900 transition-colors">
                              {module.title}
                            </CardTitle>
                            {module.isAdminOnly && (
                              <Badge className="mt-1 bg-red-100 text-red-700 text-xs">
                                Admin Seulement
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Badge
                          variant="secondary"
                          className={`${module.isAdminOnly ? 'bg-red-100 text-red-700 border-red-200' : 'bg-slate-100 text-slate-700 border-slate-200'} font-semibold group-hover:bg-indigo-500 group-hover:text-white transition-all duration-300`}
                        >
                          {module.count}
                        </Badge>
                      </div>
                      <CardDescription className="text-slate-600 transition-colors">
                        {module.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center space-x-2">
                        <div className={`h-2 w-2 ${module.isAdminOnly ? 'bg-red-400' : 'bg-green-400'} rounded-full`}></div>
                        <p className="text-sm text-slate-600 transition-colors">
                          <span className="font-bold text-slate-900">{module.count}</span> {module.status}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        </div>

        {/* Recent Activity */}
        <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:bg-white transition-all duration-300">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-orange-500 to-pink-500 p-2 rounded-lg shadow-sm">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-slate-900">Activité Récente</span>
            </CardTitle>
            <CardDescription className="text-slate-600 font-medium">
              Dernières actions dans le système
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-4 p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-white/30 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 hover:bg-white/80">
                <div className="bg-gradient-to-br from-emerald-500 to-green-600 p-3 rounded-full shadow-lg">
                  <Users className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-900">Nouveau patient enregistré</p>
                  <p className="text-xs text-slate-600 font-medium">Marie Dupont - il y a 15 minutes</p>
                </div>
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              </div>

              <div className="flex items-center space-x-4 p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-white/30 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 hover:bg-white/80">
                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-3 rounded-full shadow-lg">
                  <Calendar className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-900">Rendez-vous confirmé</p>
                  <p className="text-xs text-slate-600 font-medium">Jean Martin - 14h30 aujourd'hui</p>
                </div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              </div>

              <div className="flex items-center space-x-4 p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-white/30 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 hover:bg-white/80">
                <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-3 rounded-full shadow-lg">
                  <Package className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-900">Commande de verres reçue</p>
                  <p className="text-xs text-slate-600 font-medium">Commande #4521 - prête pour montage</p>
                </div>
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-pulse"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Notification Panel */}
      <NotificationPanel
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
      />
    </div>
  );
}
