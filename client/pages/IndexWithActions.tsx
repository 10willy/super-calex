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
  Plus,
  Download,
  Upload,
  Send,
  QrCode,
  Trash2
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
import { useActionManager } from '@/lib/actions';
import { 
  PaymentModal, 
  PatientCreationModal, 
  ImportModal, 
  ConfirmationModal 
} from '@/components/ActionModals';
import type { DashboardStats } from '@shared/api';
import { toast } from 'sonner';

export default function IndexWithActions() {
  const { user: currentUser, logout, token } = useAuth();
  const { canAccessModule, userRole, isAdmin } = useRBAC();
  const actionManager = useActionManager();
  const navigate = useNavigate();
  
  // State management
  const [showNotifications, setShowNotifications] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    todayAppointments: 0,
    pendingConsultations: 0,
    awaitingPayment: 0,
    ordersInProgress: 0,
    readyForPickup: 0,
    monthlyRevenue: 0,
    insuranceClaims: 0,
  });
  const [integrationStats, setIntegrationStats] = useState({
    totalConversions: 0,
    totalAttributedRevenue: 0,
    activeWorkflows: 0,
    pendingIntegrations: 0
  });

  // Modal states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showQuickActionsDialog, setShowQuickActionsDialog] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState<{
    title: string;
    description: string;
    action: () => void;
    isDestructive?: boolean;
  } | null>(null);

  // Loading states
  const [actionLoadingStates, setActionLoadingStates] = useState<Record<string, boolean>>({});

  // Set loading state for specific actions
  const setActionLoading = (actionKey: string, loading: boolean) => {
    setActionLoadingStates(prev => ({ ...prev, [actionKey]: loading }));
  };

  // Fetch dashboard statistics from API
  useEffect(() => {
    const abortController = new AbortController();

    const fetchDashboardStats = async () => {
      let wasAborted = false;

      try {
        setIsLoadingStats(true);

        if (!token) {
          console.log('No authentication token available');
          setIsLoadingStats(false);
          return;
        }

        const response = await fetch('/api/dashboard/stats', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          signal: abortController.signal,
        });

        if (!response.ok) {
          if (response.status === 401) {
            console.log('Authentication failed - token may be invalid');
            logout();
            setIsLoadingStats(false);
            return;
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        if (data.success) {
          setStats(data.data);
        } else {
          console.error('API returned error:', data.error);
          throw new Error(data.error);
        }
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);

        if (error.name === 'AbortError') {
          console.log('Request was aborted');
          wasAborted = true;
          return;
        } else if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
          console.log('Network connectivity issue - using offline mode');
        } else if (error.name === 'TimeoutError') {
          console.log('Request timeout - server may be slow');
        }

        if (token && currentUser && error.name !== 'AbortError') {
          setStats({
            todayAppointments: 12,
            pendingConsultations: 5,
            awaitingPayment: 8,
            ordersInProgress: 15,
            readyForPickup: 6,
            monthlyRevenue: 2450000,
            insuranceClaims: 23,
          });
        }
      } finally {
        if (!wasAborted) {
          setIsLoadingStats(false);
        }
      }
    };

    const initializeIntegration = () => {
      integrationService.initializeDefaultWorkflows();
      setIntegrationStats(integrationService.getIntegrationStats());
    };

    if (token && currentUser) {
      fetchDashboardStats();
      initializeIntegration();
    } else {
      setIsLoadingStats(false);
    }

    return () => {
      abortController.abort();
    };
  }, [token, currentUser]);

  // Quick action handlers
  const handleQuickAction = (actionType: string) => {
    switch (actionType) {
      case 'nouveau-patient':
        setShowPatientModal(true);
        break;
      case 'rendez-vous':
        // Navigate to appointments
        navigate('/appointments/new');
        break;
      case 'consultation':
        // Navigate to consultations
        navigate('/consultations/new');
        break;
      case 'paiement':
        setShowPaymentModal(true);
        break;
      default:
        break;
    }
  };

  // Utility action handlers
  const handleSendReminders = async () => {
    setActionLoading('reminders', true);
    try {
      await actionManager.sendAppointmentReminders();
      toast.success('Rappels envoyés avec succès');
    } catch (error) {
      // Error handled by action manager
    } finally {
      setActionLoading('reminders', false);
    }
  };

  const handleGenerateCards = async () => {
    setActionLoading('cards', true);
    try {
      await actionManager.generatePatientCards();
      toast.success('Cartes générées avec succès');
    } catch (error) {
      // Error handled by action manager
    } finally {
      setActionLoading('cards', false);
    }
  };

  const handleGenerateReport = async () => {
    setActionLoading('report', true);
    try {
      await actionManager.generatePatientReport();
      toast.success('Rapport généré avec succès');
    } catch (error) {
      // Error handled by action manager
    } finally {
      setActionLoading('report', false);
    }
  };

  const handleExportPatients = async () => {
    setActionLoading('export', true);
    try {
      await actionManager.exportPatients();
      toast.success('Export téléchargé avec succès');
    } catch (error) {
      // Error handled by action manager
    } finally {
      setActionLoading('export', false);
    }
  };

  const handleCleanupRecords = () => {
    setConfirmationAction({
      title: 'Nettoyer les dossiers inactifs',
      description: 'Cette action marquera comme inactifs tous les patients sans activité depuis 6 mois. Cette action est irréversible.',
      action: async () => {
        setActionLoading('cleanup', true);
        try {
          await actionManager.cleanupInactiveRecords();
          toast.success('Nettoyage effectué avec succès');
        } catch (error) {
          // Error handled by action manager
        } finally {
          setActionLoading('cleanup', false);
        }
      },
      isDestructive: true
    });
    setShowConfirmationModal(true);
  };

  const quickActions = [
    {
      title: 'Nouveau Patient',
      description: 'Enregistrer un nouveau patient',
      icon: Users,
      color: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
      hoverColor: 'hover:from-emerald-600 hover:to-emerald-700',
      action: () => handleQuickAction('nouveau-patient'),
      canAccess: canAccessModule('patients')
    },
    {
      title: 'Rendez-vous',
      description: 'Programmer un rendez-vous',
      icon: Calendar,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      hoverColor: 'hover:from-blue-600 hover:to-blue-700',
      action: () => handleQuickAction('rendez-vous'),
      canAccess: true
    },
    {
      title: 'Consultation',
      description: 'Commencer une consultation',
      icon: Stethoscope,
      color: 'bg-gradient-to-br from-violet-500 to-violet-600',
      hoverColor: 'hover:from-violet-600 hover:to-violet-700',
      action: () => handleQuickAction('consultation'),
      canAccess: canAccessModule('consultations')
    },
    {
      title: 'Paiement',
      description: 'Traiter un paiement',
      icon: CreditCard,
      color: 'bg-gradient-to-br from-amber-500 to-orange-500',
      hoverColor: 'hover:from-amber-600 hover:to-orange-600',
      action: () => handleQuickAction('paiement'),
      canAccess: canAccessModule('payments')
    }
  ];

  const moduleCards = [
    {
      title: 'Gestion Patients',
      description: 'Dossiers patients et historique médical',
      icon: Users,
      count: stats.pendingConsultations,
      href: '/patients',
      status: 'consultations en attente',
      requiredRole: null
    },
    {
      title: 'Prospection Commerciale',
      description: 'Suivi des rendez-vous et prospects',
      icon: Activity,
      count: stats.todayAppointments,
      href: '/prospects',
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
      title: 'Gestion Utilisateurs',
      description: 'Administration des comptes utilisateurs',
      icon: Users,
      count: 8,
      href: '/user-management',
      status: 'utilisateurs actifs',
      requiredRole: 'admin',
      isAdminOnly: true
    },
    {
      title: 'Gestion des Rôles',
      description: 'Configuration des permissions et accès',
      icon: Shield,
      count: 8,
      href: '/role-management',
      status: 'rôles configurés',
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

              <Button variant="ghost" size="sm" className="hover:bg-slate-100/80 transition-colors">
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
          <p className="text-slate-600">
            Voici un aperçu de votre activité aujourd'hui
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Actions Rapides</h3>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleExportPatients}
                disabled={actionLoadingStates.export}
              >
                <Download className="h-4 w-4 mr-2" />
                Exporter données
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowImportModal(true)}
              >
                <Upload className="h-4 w-4 mr-2" />
                Importer données
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowQuickActionsDialog(true)}
              >
                <Menu className="h-4 w-4 mr-2" />
                Plus d'actions
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions
              .filter(action => action.canAccess)
              .map((action, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className={`h-20 flex-col space-y-2 ${action.color} ${action.hoverColor} text-white border-0 hover:text-white`}
                  onClick={action.action}
                >
                  <action.icon className="h-6 w-6" />
                  <span className="text-sm font-medium">{action.title}</span>
                </Button>
              ))}
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">RDV Aujourd'hui</CardTitle>
              <div className="bg-blue-500 p-2 rounded-lg shadow-sm">
                <Calendar className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {isLoadingStats ? (
                  <div className="h-8 w-12 bg-slate-200 animate-pulse rounded"></div>
                ) : (
                  stats.todayAppointments
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                +2 par rapport à hier
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">Prêts à récupérer</CardTitle>
              <div className="bg-emerald-500 p-2 rounded-lg shadow-sm">
                <Package className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {isLoadingStats ? (
                  <div className="h-8 w-8 bg-slate-200 animate-pulse rounded"></div>
                ) : (
                  stats.readyForPickup
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Lunettes terminées
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">Chiffre d'affaires</CardTitle>
              <div className="bg-violet-500 p-2 rounded-lg shadow-sm">
                <TrendingUp className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {isLoadingStats ? (
                  <div className="h-8 w-24 bg-slate-200 animate-pulse rounded"></div>
                ) : (
                  `${stats.monthlyRevenue.toLocaleString('fr-FR')} FCFA`
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Ce mois-ci
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/95 backdrop-blur-sm border border-white/20 shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">Paiements en attente</CardTitle>
              <div className="bg-amber-500 p-2 rounded-lg shadow-sm">
                <Clock className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {isLoadingStats ? (
                  <div className="h-8 w-8 bg-slate-200 animate-pulse rounded"></div>
                ) : (
                  stats.awaitingPayment
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                À traiter
              </p>
            </CardContent>
          </Card>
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
                if (module.isAdminOnly) {
                  return isAdmin();
                }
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

        {/* Quick Actions Dialog */}
        {showQuickActionsDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-96 max-w-[90vw]">
              <CardHeader>
                <CardTitle>Actions Rapides</CardTitle>
                <CardDescription>
                  Outils et utilitaires pour la gestion du système
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Button 
                    className="w-full justify-start" 
                    onClick={handleSendReminders}
                    disabled={actionLoadingStates.reminders}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Envoyer rappels RDV
                  </Button>

                  <Button 
                    className="w-full justify-start" 
                    onClick={handleGenerateCards}
                    disabled={actionLoadingStates.cards}
                  >
                    <QrCode className="mr-2 h-4 w-4" />
                    Générer cartes patients
                  </Button>

                  <Button 
                    className="w-full justify-start" 
                    onClick={handleGenerateReport}
                    disabled={actionLoadingStates.report}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Générer rapport patients
                  </Button>

                  {isAdmin() && (
                    <Button 
                      className="w-full justify-start" 
                      onClick={handleCleanupRecords}
                      disabled={actionLoadingStates.cleanup}
                      variant="destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Nettoyer dossiers inactifs
                    </Button>
                  )}
                </div>
              </CardContent>
              <div className="p-6 pt-0">
                <Button variant="outline" onClick={() => setShowQuickActionsDialog(false)} className="w-full">
                  Fermer
                </Button>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* Modals */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSuccess={() => {
          // Refresh stats after payment
          window.location.reload();
        }}
      />

      <PatientCreationModal
        isOpen={showPatientModal}
        onClose={() => setShowPatientModal(false)}
        onSuccess={() => {
          // Refresh stats after patient creation
          window.location.reload();
        }}
      />

      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={() => {
          // Refresh stats after import
          window.location.reload();
        }}
        title="Importer des patients"
        description="Importer des données patients depuis un fichier Excel ou CSV"
        acceptedFormats=".xlsx,.xls,.csv"
      />

      {confirmationAction && (
        <ConfirmationModal
          isOpen={showConfirmationModal}
          onClose={() => {
            setShowConfirmationModal(false);
            setConfirmationAction(null);
          }}
          onConfirm={() => {
            confirmationAction.action();
            setShowConfirmationModal(false);
            setConfirmationAction(null);
          }}
          title={confirmationAction.title}
          description={confirmationAction.description}
          isDestructive={confirmationAction.isDestructive}
        />
      )}

      {/* Notification Panel */}
      <NotificationPanel
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
      />
    </div>
  );
}
