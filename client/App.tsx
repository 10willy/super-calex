import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { RBACProvider, withRBAC } from "@/lib/rbac-auth";
import { NotificationProvider } from "@/lib/notifications";
import ErrorBoundary from "@/components/ErrorBoundary";
import { SafeComponent } from "@/components/SafeComponent";
import { setupGlobalErrorHandlers, HealthChecker } from "@/lib/error-handling";
import { appMonitor } from "@/lib/app-monitor";
import { setupAutoEventEmission } from "@/lib/record-events";
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Patients from "./pages/Patients";
import Prospects from "./pages/Prospects";
import Consultations from "./pages/Consultations";
import Insurance from "./pages/Insurance";
import Workshop from "./pages/Workshop";
import Payments from "./pages/Payments";
import Commercials from "./pages/Commercials";
import CommercialDashboard from "./pages/CommercialDashboard";
import FinancialReports from "./pages/FinancialReports";
import Settings from "./pages/Settings";
import DatabaseSyncTest from "./pages/DatabaseSyncTest";
import PerformanceAnalytics from "./pages/PerformanceAnalytics";
import Reports from "./pages/Reports";
import LensOrdersReports from "./pages/LensOrdersReports";
import MySQLSync from "./pages/MySQLSync";
import UserManagement from "./pages/UserManagement";
import RoleManagement from "./pages/RoleManagement";
import AuthTest from "./pages/AuthTest";
import TestAuth from "./pages/TestAuth";
import CommercialTest from "./pages/CommercialTest";
import SystemHealthTest from "./pages/SystemHealthTest";
import RedirectToLogin from "./pages/RedirectToLogin";

// Setup global error handlers
setupGlobalErrorHandlers();

// Initialize health checker
const healthChecker = HealthChecker.getInstance();
healthChecker.startHealthChecks();

// Setup automatic event emission for dashboard updates
setupAutoEventEmission();

// Configure QueryClient with error handling
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // Don't retry on authentication errors
        if (error?.status === 401 || error?.status === 403) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (renamed from cacheTime)
    },
    mutations: {
      retry: (failureCount, error: any) => {
        // Don't retry mutations on client errors
        if (error?.status >= 400 && error?.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    },
  },
});

// Create RBAC-protected components
const ProtectedPatients = withRBAC(Patients, 'patients', 'read');
const ProtectedProspects = withRBAC(Prospects, 'prospects', 'read');
const ProtectedConsultations = withRBAC(Consultations, 'consultations', 'read');
const ProtectedInsurance = withRBAC(Insurance, 'insurance', 'read');
const ProtectedWorkshop = withRBAC(Workshop, 'workshop', 'read');
const ProtectedPayments = withRBAC(Payments, 'payments', 'read');
const ProtectedCommercials = withRBAC(Commercials, 'commercials', 'read');
const ProtectedCommercialDashboard = withRBAC(CommercialDashboard, 'commercials', 'read');
const ProtectedFinancialReports = withRBAC(FinancialReports, 'financial', 'read');
const ProtectedSettings = withRBAC(Settings, 'users', 'read');
const ProtectedDatabaseSyncTest = withRBAC(DatabaseSyncTest, 'admin', 'read');
const ProtectedPerformanceAnalytics = withRBAC(PerformanceAnalytics, 'commercials', 'read');
const ProtectedReports = withRBAC(Reports, 'reports', 'read');
const ProtectedLensOrdersReports = withRBAC(LensOrdersReports, 'workshop', 'read');
const ProtectedMySQLSync = withRBAC(MySQLSync, 'admin', 'read');
const ProtectedUserManagement = withRBAC(UserManagement, 'user_management', 'read');
const ProtectedRoleManagement = withRBAC(RoleManagement, 'role_management', 'read');

const ProtectedRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-900 flex items-center justify-center">
        <div className="bg-white/95 backdrop-blur-sm rounded-lg p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-center mt-4 text-slate-600">Chargement de l'application...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <Routes>
      <Route path="/" element={<Index />} />

      {/* Patient Management - Protected */}
      <Route path="/patients" element={<ProtectedPatients />} />
      <Route path="/patients/new" element={<ProtectedPatients />} />

      {/* Commercial Prospecting - Protected */}
      <Route path="/prospects" element={<ProtectedProspects />} />
      <Route path="/appointments" element={<ProtectedProspects />} />
      <Route path="/appointments/new" element={<ProtectedProspects />} />

      {/* Medical Consultations - Protected */}
      <Route path="/consultations" element={<ProtectedConsultations />} />
      <Route path="/consultations/new" element={<ProtectedConsultations />} />

      {/* Insurance Management - Protected */}
      <Route path="/insurance" element={<ProtectedInsurance />} />

      {/* Technical Workshop - Protected */}
      <Route path="/workshop" element={<ProtectedWorkshop />} />

      {/* Payments & Cashier - Protected */}
      <Route path="/payments" element={<ProtectedPayments />} />
      <Route path="/payments/new" element={<ProtectedPayments />} />

      {/* Commercial Management - Admin Only */}
      <Route path="/commercials" element={<ProtectedCommercials />} />
      <Route path="/commercial-dashboard" element={<ProtectedCommercialDashboard />} />
      <Route path="/financial-reports" element={<ProtectedFinancialReports />} />
      <Route path="/settings" element={<ProtectedSettings />} />
      <Route path="/database-sync-test" element={<ProtectedDatabaseSyncTest />} />
      <Route path="/performance-analytics" element={<ProtectedPerformanceAnalytics />} />

      {/* Reports and Analytics */}
      <Route path="/reports" element={<ProtectedReports />} />
      <Route path="/lens-orders-reports" element={<ProtectedLensOrdersReports />} />

      {/* System Administration - Admin Only */}
      <Route path="/mysql-sync" element={<ProtectedMySQLSync />} />

      {/* User Management - Admin Only */}
      <Route path="/users" element={<ProtectedUserManagement />} />
      <Route path="/user-management" element={<ProtectedUserManagement />} />

      {/* Role Management - Admin Only */}
      <Route path="/roles" element={<ProtectedRoleManagement />} />
      <Route path="/role-management" element={<ProtectedRoleManagement />} />

      {/* Authentication */}
      <Route path="/login" element={<Login />} />

      {/* Debug - Temporary */}
      <Route path="/auth-test" element={<AuthTest />} />
      <Route path="/test-auth" element={<TestAuth />} />
      <Route path="/commercial-test" element={<CommercialTest />} />
      <Route path="/system-health" element={<SystemHealthTest />} />
      <Route path="/show-login" element={<RedirectToLogin />} />

      {/* Catch-all route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => {
  return (
    <ErrorBoundary level="critical">
      <div data-testid="app-loaded" style={{ display: 'contents' }}>
        <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ErrorBoundary level="page">
            <Toaster />
            <Sonner />
            <SafeComponent loading={false}>
              <AuthProvider>
                <RBACProvider>
                  <NotificationProvider>
                    <BrowserRouter>
                      <ErrorBoundary level="page">
                        <ProtectedRoutes />
                      </ErrorBoundary>
                    </BrowserRouter>
                  </NotificationProvider>
                </RBACProvider>
              </AuthProvider>
            </SafeComponent>
          </ErrorBoundary>
        </TooltipProvider>
        </QueryClientProvider>
      </div>
    </ErrorBoundary>
  );
};

// Safe application initialization
function initializeApp() {
  const rootElement = document.getElementById("root");

  if (!rootElement) {
    console.error('🚨 Root element not found');
    document.body.innerHTML = `
      <div style="padding: 40px; text-align: center; font-family: system-ui, -apple-system, sans-serif;">
        <div style="max-width: 400px; margin: 0 auto;">
          <h1 style="color: #dc2626; margin-bottom: 16px;">⚠️ Erreur d'initialisation</h1>
          <p style="color: #6b7280; margin-bottom: 24px;">L'élément racine de l'application est introuvable.</p>
          <button
            onclick="window.location.reload()"
            style="background: #2563eb; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; font-size: 14px;"
          >
            🔄 Recharger la page
          </button>
        </div>
      </div>
    `;
    return;
  }

  try {
    const root = createRoot(rootElement);

    // Render with additional error handling
    root.render(<App />);

    console.log('✅ CALEX\'OPTIC application initialized successfully');

    // Add application-level health monitoring
    setTimeout(() => {
      if (!document.querySelector('[data-testid="app-loaded"]')) {
        console.warn('⚠️ Application may not have loaded properly');
      }
    }, 5000);

  } catch (error) {
    console.error('🚨 Failed to render app:', error);

    document.body.innerHTML = `
      <div style="padding: 40px; text-align: center; font-family: system-ui, -apple-system, sans-serif;">
        <div style="max-width: 500px; margin: 0 auto;">
          <h1 style="color: #dc2626; margin-bottom: 16px;">🚨 Erreur de rendu</h1>
          <p style="color: #6b7280; margin-bottom: 16px;">L'application n'a pas pu se charger correctement.</p>
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 16px; margin-bottom: 24px; text-align: left;">
            <strong style="color: #dc2626;">Détails techniques:</strong>
            <pre style="margin: 8px 0 0; font-size: 12px; color: #991b1b; white-space: pre-wrap;">${error.message}</pre>
          </div>
          <div style="display: flex; gap: 12px; justify-content: center;">
            <button
              onclick="window.location.reload()"
              style="background: #2563eb; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; font-size: 14px;"
            >
              🔄 Recharger
            </button>
            <button
              onclick="localStorage.clear(); window.location.reload()"
              style="background: #dc2626; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; font-size: 14px;"
            >
              🗑️ Réinitialiser
            </button>
          </div>
        </div>
      </div>
    `;
  }
}

// Initialize with additional safety measures
try {
  initializeApp();
} catch (criticalError) {
  console.error('🚨 Critical initialization error:', criticalError);
  document.body.innerHTML = `
    <div style="padding: 40px; text-align: center; font-family: system-ui, -apple-system, sans-serif;">
      <h1 style="color: #dc2626;">🚨 Erreur Critique</h1>
      <p style="color: #6b7280; margin: 16px 0;">L'application ne peut pas démarrer.</p>
      <button onclick="window.location.href='/'" style="background: #2563eb; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer;">
        Retour à l'accueil
      </button>
    </div>
  `;
}
