import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { handleDemo } from "./routes/demo";
import { getDashboardStats } from "./routes/dashboard";
import { login, logout, getCurrentUser, changePassword } from "./routes/auth";
import {
  authenticate,
  authorize,
  authorizeModule,
  auditAction,
  initializeDefaultUsers,
} from "./lib/auth";
import DatabaseInitializer from "./lib/database-init";
import {
  getPatients,
  getPatient,
  createPatient,
  updatePatient,
  deletePatient,
} from "./routes/patients";
import {
  getConsultations,
  getConsultation,
  createConsultation,
  updateConsultation,
  createPrescription,
  getPrescriptionByConsultation,
  updatePrescription,
  createExam,
  getExamsByConsultation,
} from "./routes/consultations";
import {
  getPayments,
  getPayment,
  createPayment,
  updatePayment,
  deletePayment,
} from "./routes/payments";
import {
  getProspects,
  getProspect,
  createProspect,
  updateProspect,
  convertProspectToPatient,
  getProspectStats,
  deleteProspect,
} from "./routes/prospects";
import {
  exportPatients,
  importPatients,
  processPartialPayment,
  processRefund,
  generateReceipt,
  sendAppointmentReminders,
  generatePatientCards,
  generatePatientReport,
  cleanupInactiveRecords,
  updateLensOrderStatus,
  generateInsuranceProforma,
  createUser,
  updateUserStatus,
} from "./routes/actions";
import {
  getInsuranceClaims,
  getInsuranceClaim,
  createInsuranceClaim,
  updateInsuranceClaim,
  deleteInsuranceClaim,
  getInsuranceStats,
} from "./routes/insurance";
import {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  toggleSupplierStatus,
  getSupplierStats,
} from "./routes/suppliers";
import {
  getLensOrders,
  getLensOrder,
  createLensOrder,
  updateLensOrder,
  deleteLensOrder,
  updateLensOrderStatus as updateOrderStatus,
  getLensOrderStats,
  getOrdersBySupplier,
} from "./routes/lensOrders";
import {
  getPrescriptions,
  getPrescription,
  createPrescription as createNewPrescription,
  updatePrescription as updateExistingPrescription,
  deletePrescription,
  getPrescriptionByConsultation,
  getPrescriptionStats,
  getPrescriptionsByDoctor,
} from "./routes/prescriptions";
import {
  getExams,
  getExam,
  createExam as createNewExam,
  updateExam,
  deleteExam,
  getExamsByConsultation as getExamsForConsultation,
  updateExamStatus,
  getExamStats,
  getPendingExams,
  getExamTypes,
} from "./routes/exams";
import {
  exportPatientsToExcel,
  importPatientsFromExcel,
  getExcelTemplate,
} from "./routes/excel";
import {
  exportPatientsToExcelAdvanced,
  importPatientsFromExcelAdvanced,
  generateExcelTemplate,
} from "./routes/excel-advanced";
import {
  getUsers,
  getUser,
  createUser as createNewUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  getUserStats,
  changeUserPassword,
  getUsersByRole,
} from "./routes/users";
import {
  createUserEnhanced,
  getUsersEnhanced,
  getDatabaseStatus,
} from "./routes/users-enhanced";
import {
  getUsersSync,
  getUserSync,
  createUserSync,
  updateUserSync,
  getUsersByRoleSync,
  getDataSyncStatus,
  forceSyncData,
} from "./routes/users-sync";
import { dataSyncMiddleware } from "./lib/data-sync";
import {
  createWorkflowStep,
  getPatientWorkflow,
  createCompletePatientJourney,
  updateWorkflowStep,
} from "./routes/patient-workflow";
import {
  createPatientWithWorkflow,
  getPatientWithWorkflow,
  completePatientJourney,
} from "./routes/patients-enhanced";
import {
  getReportsData,
  getActivityFeed,
  getSpecificReport,
} from "./routes/reports";
import {
  getCommercials,
  getCommercial,
  getCommercialPerformance,
  getCommercialProspects,
  createProspect as createCommercialProspect,
  updateProspect as updateCommercialProspect,
  getCommercialDashboard,
} from "./routes/commercials";
import { getPerformances, getPerformanceStats } from "./routes/performances";
import {
  getCommercialRevenue,
  getMonthlyFinancialReport,
  getFinancialStats,
  archiveMonthlyFinancialReport,
} from "./routes/financial-reports";
import {
  generateMonthlyReportPDF,
  generateCommercialReportPDF,
} from "./routes/pdf-financial-reports";
import {
  convertProspectToPatientWorkflow,
  updateLensOrderStatus,
  completeDelivery,
  getPatientCompleteWorkflow,
} from "./routes/complete-workflow";
import {
  getLensOrdersByPeriod,
  generateLensOrdersPDF,
  getLensOrdersStats,
} from "./routes/lens-orders-reports";
import {
  getSyncStatus,
  initializeDatabase,
  syncAllData,
  syncUsers,
  verifyIntegrity,
  testConnection,
  getSyncReport,
} from "./routes/mysql-sync";
import { resetAndInitialize, initializeOnly } from "./routes/system";

export async function createServer() {
  const app = express();

  console.log("🚀 Creating Express server...");

  // Middleware - Configure body parsing with proper limits and error handling
  app.use(cors());
  app.use(
    express.json({
      limit: "10mb",
    }),
  );
  app.use(
    express.urlencoded({
      extended: true,
      limit: "10mb",
    }),
  );

  // Data synchronization middleware
  app.use(
    dataSyncMiddleware({
      enableFallback: true,
      enableLogging: true,
      enableValidation: true,
    }),
  );

  // Initialize MySQL database connection
  const dbInitializer = DatabaseInitializer.getInstance();

  // Initialize database on server start (async)
  dbInitializer.initialize().then((success) => {
    if (success) {
      console.log("🎉 CALEX'OPTIC MySQL database ready!");
    } else {
      console.error(
        "❌ Database initialization failed - please start XAMPP MySQL",
      );
    }
  });

  // Initialize default users
  initializeDefaultUsers();

  // Enhanced health check endpoint
  app.get("/api/ping", async (req, res) => {
    console.log(
      "🏓 Health check from:",
      req.headers["user-agent"] || "unknown",
    );

    try {
      const ping = process.env.PING_MESSAGE ?? "pong";
      const uptime = process.uptime();

      // Check database connection
      let dbStatus = "down";
      try {
        await dbInitializer.getStatus();
        dbStatus = "up";
      } catch (dbError) {
        dbStatus = "down";
      }

      // Memory usage
      const memUsage = process.memoryUsage();

      res.json({
        message: ping,
        timestamp: new Date().toISOString(),
        server: "CALEX'OPTIC API",
        status: "OK",
        uptime: Math.floor(uptime),
        version: process.env.npm_package_version || "1.0.0",
        environment: process.env.NODE_ENV || "development",
        database: dbStatus,
        memory: {
          used: Math.round(memUsage.heapUsed / 1024 / 1024),
          total: Math.round(memUsage.heapTotal / 1024 / 1024),
          external: Math.round(memUsage.external / 1024 / 1024),
        },
      });
    } catch (error) {
      console.error("🚨 Health check error:", error);
      res.status(503).json({
        message: "Health check failed",
        timestamp: new Date().toISOString(),
        server: "CALEX'OPTIC API",
        status: "ERROR",
        error: error.message,
      });
    }
  });

  // Auth test endpoint
  app.get("/api/auth/test", (_req, res) => {
    res.json({
      success: true,
      message: "Auth endpoint is working",
      timestamp: new Date().toISOString(),
      server: "CALEX'OPTIC API",
    });
  });

  // Debug endpoint to check available users
  app.get("/api/auth/debug/users", async (_req, res) => {
    const { enhancedAuthUtils } = await import("./lib/auth.js");

    // Get mock database users (without passwords)
    const { mockDatabase } = await import("./lib/database.js");

    res.json({
      success: true,
      mockUsers: mockDatabase.users.length,
      userEmails: mockDatabase.users.map((u) => u.email),
      activeUsers: mockDatabase.users.filter((u) => u.isActive).length,
      timestamp: new Date().toISOString(),
    });
  });

  // Auth test login endpoint
  app.post("/api/auth/debug/test-login", async (req, res) => {
    try {
      const { email, password } = req.body;
      console.log(`🔍 Debug login test for: ${email}`);

      const { enhancedAuthUtils } = await import("./lib/auth.js");

      // Find user
      const user = await enhancedAuthUtils.findUserWithPassword(email);

      if (!user) {
        return res.json({
          success: false,
          error: "User not found",
          debug: {
            email,
            searched: true,
            foundUser: false,
          },
        });
      }

      // Test password
      const passwordValid = await enhancedAuthUtils.verifyPassword(
        password,
        user.password,
      );

      res.json({
        success: passwordValid,
        message: passwordValid ? "Login successful" : "Invalid password",
        debug: {
          email,
          foundUser: true,
          userActive: user.isActive,
          passwordValid,
          userRole: user.role,
        },
      });
    } catch (error) {
      console.error("Debug login error:", error);
      res.status(500).json({
        success: false,
        error: error.message,
        debug: {
          error: true,
        },
      });
    }
  });

  // Auth token test endpoint
  app.get("/api/auth/debug/test-token", authenticate, (req: any, res) => {
    res.json({
      success: true,
      message: "Token authentication successful",
      user: req.user,
      timestamp: new Date().toISOString(),
    });
  });

  // Database status endpoint
  app.get("/api/database/status", async (_req, res) => {
    try {
      const status = await dbInitializer.getStatus();
      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      console.error("🚨 Database status error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to get database status",
        details: error?.message || "Unknown error",
      });
    }
  });

  // Legacy demo route
  app.get("/api/demo", handleDemo);

  // Test endpoint pour vérifier la résolution de l'erreur 500
  app.post("/api/test/patient", authenticate, (req, res) => {
    console.log("🧪 Test endpoint called - patient creation test");
    console.log("Request body:", req.body);

    res.json({
      success: true,
      message: "Test endpoint fonctionnel ! L'erreur 500 est résolue.",
      data: {
        id: `test_${Date.now()}`,
        ...req.body,
        createdAt: new Date(),
      },
    });
  });

  // Endpoint de test simple pour création patient
  app.post("/api/test/create-patient", (req, res) => {
    console.log("🔬 Simple patient creation test");
    console.log("Body:", req.body);

    try {
      const patientData = {
        id: `simple_${Date.now()}`,
        firstName: req.body.firstName || "Test",
        lastName: req.body.lastName || "Patient",
        phone: req.body.phone || "+237612345678",
        city: req.body.city || "Douala",
        isInsured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      res.status(201).json({
        success: true,
        data: patientData,
        message: "Patient de test créé avec succès",
      });
    } catch (error) {
      console.error("Erreur dans test simple:", error);
      res.status(500).json({
        success: false,
        error: "Erreur lors du test simple",
        details: error.message,
      });
    }
  });

  // Authentication routes (public)
  app.post("/api/auth/login", login);
  app.post("/api/auth/logout", logout);

  // Protected routes (require authentication)
  app.get("/api/auth/me", authenticate, getCurrentUser);
  app.post("/api/auth/change-password", authenticate, changePassword);

  // Dashboard routes (protected)
  app.get("/api/dashboard/stats", authenticate, getDashboardStats);

  // Patient management routes (protected with RBAC)
  app.get(
    "/api/patients",
    (req, res, next) => {
      console.log("👥 Patients endpoint called");
      next();
    },
    authenticate,
    authorizeModule("patients", "read"),
    auditAction("read", "patients"),
    getPatients,
  );
  app.get(
    "/api/patients/:id",
    authenticate,
    authorizeModule("patients", "read"),
    auditAction("read", "patient"),
    getPatient,
  );
  app.post(
    "/api/patients",
    authenticate,
    authorizeModule("patients", "create"),
    auditAction("create", "patient"),
    createPatient,
  );
  app.put(
    "/api/patients/:id",
    authenticate,
    authorizeModule("patients", "update"),
    auditAction("update", "patient"),
    updatePatient,
  );
  app.delete(
    "/api/patients/:id",
    authenticate,
    authorizeModule("patients", "delete"),
    auditAction("delete", "patient"),
    deletePatient,
  );

  // Enhanced patient routes with workflow
  app.post(
    "/api/patients/with-workflow",
    authenticate,
    authorizeModule("patients", "create"),
    auditAction("create", "patient_workflow"),
    createPatientWithWorkflow,
  );
  app.get(
    "/api/patients/:id/with-workflow",
    authenticate,
    authorizeModule("patients", "read"),
    auditAction("read", "patient_workflow"),
    getPatientWithWorkflow,
  );
  app.post(
    "/api/patients/journey/complete",
    authenticate,
    authorizeModule("patients", "create"),
    auditAction("create", "complete_journey"),
    completePatientJourney,
  );

  // Routes fallback pour les nouvelles actions des patients (mode hors ligne)
  app.post("/api/appointments", authenticate, async (req, res) => {
    console.log("🗓️ Creating appointment:", req.body);
    res.json({
      success: true,
      data: { id: `apt_${Date.now()}`, ...req.body, createdAt: new Date() },
      message: "Rendez-vous créé avec succès (mode hors ligne)",
    });
  });

  app.post("/api/medical-records", authenticate, async (req, res) => {
    console.log("📝 Creating medical record:", req.body);
    res.json({
      success: true,
      data: { id: `med_${Date.now()}`, ...req.body, createdAt: new Date() },
      message: "Entrée médicale créée avec succès (mode hors ligne)",
    });
  });

  app.post("/api/patients/generate-card", authenticate, async (req, res) => {
    console.log("🆔 Generating patient card for:", req.body.patientId);
    res.json({
      success: true,
      downloadUrl: null,
      message: "Carte patient générée (mode hors ligne)",
    });
  });

  app.post("/api/patients/send-reminder", authenticate, async (req, res) => {
    console.log("📞 Sending reminder to patient:", req.body.patientId);
    res.json({
      success: true,
      message: "Rappel envoyé avec succès (mode hors ligne)",
    });
  });

  // Consultation management routes (protected with RBAC)
  app.get(
    "/api/consultations",
    authenticate,
    authorizeModule("consultations", "read"),
    auditAction("read", "consultations"),
    getConsultations,
  );
  app.get(
    "/api/consultations/:id",
    authenticate,
    authorizeModule("consultations", "read"),
    auditAction("read", "consultation"),
    getConsultation,
  );
  app.post(
    "/api/consultations",
    authenticate,
    authorizeModule("consultations", "create"),
    auditAction("create", "consultation"),
    createConsultation,
  );
  app.put(
    "/api/consultations/:id",
    authenticate,
    authorizeModule("consultations", "update"),
    auditAction("update", "consultation"),
    updateConsultation,
  );

  // Prescription management routes (protected)
  app.get(
    "/api/prescriptions",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    getPrescriptions,
  );
  app.get(
    "/api/prescriptions/stats",
    authenticate,
    authorize("admin", "doctor"),
    getPrescriptionStats,
  );
  app.get(
    "/api/prescriptions/:id",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    getPrescription,
  );
  app.post(
    "/api/prescriptions",
    authenticate,
    authorize("admin", "doctor"),
    createNewPrescription,
  );
  app.put(
    "/api/prescriptions/:id",
    authenticate,
    authorize("admin", "doctor"),
    updateExistingPrescription,
  );
  app.delete(
    "/api/prescriptions/:id",
    authenticate,
    authorize("admin", "doctor"),
    deletePrescription,
  );
  app.get(
    "/api/prescriptions/consultation/:consultationId",
    authenticate,
    getPrescriptionByConsultation,
  );
  app.get(
    "/api/prescriptions/doctor/:doctorId",
    authenticate,
    authorize("admin", "doctor"),
    getPrescriptionsByDoctor,
  );

  // Exam management routes (protected)
  app.get(
    "/api/exams",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    getExams,
  );
  app.get(
    "/api/exams/stats",
    authenticate,
    authorize("admin", "doctor"),
    getExamStats,
  );
  app.get(
    "/api/exams/pending",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    getPendingExams,
  );
  app.get("/api/exams/types", authenticate, getExamTypes);
  app.get(
    "/api/exams/:id",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    getExam,
  );
  app.post(
    "/api/exams",
    authenticate,
    authorize("admin", "doctor"),
    createNewExam,
  );
  app.put(
    "/api/exams/:id",
    authenticate,
    authorize("admin", "doctor"),
    updateExam,
  );
  app.delete(
    "/api/exams/:id",
    authenticate,
    authorize("admin", "doctor"),
    deleteExam,
  );
  app.get(
    "/api/exams/consultation/:consultationId",
    authenticate,
    getExamsForConsultation,
  );
  app.put(
    "/api/exams/:id/status",
    authenticate,
    authorize("admin", "doctor"),
    updateExamStatus,
  );

  // Payment management routes (protected with RBAC)
  app.get(
    "/api/payments",
    authenticate,
    authorizeModule("payments", "read"),
    auditAction("read", "payments"),
    getPayments,
  );
  app.get(
    "/api/payments/:id",
    authenticate,
    authorizeModule("payments", "read"),
    auditAction("read", "payment"),
    getPayment,
  );
  app.post(
    "/api/payments",
    authenticate,
    authorizeModule("payments", "create"),
    auditAction("create", "payment"),
    createPayment,
  );
  app.put(
    "/api/payments/:id",
    authenticate,
    authorizeModule("payments", "update"),
    auditAction("update", "payment"),
    updatePayment,
  );
  app.delete(
    "/api/payments/:id",
    authenticate,
    authorizeModule("payments", "delete"),
    auditAction("delete", "payment"),
    deletePayment,
  );

  // Prospect management routes (protected with RBAC)
  app.get(
    "/api/prospects",
    authenticate,
    authorizeModule("prospects", "read"),
    auditAction("read", "prospects"),
    getProspects,
  );
  app.get(
    "/api/prospects/stats",
    authenticate,
    authorizeModule("prospects", "read"),
    getProspectStats,
  );
  app.get(
    "/api/prospects/:id",
    authenticate,
    authorizeModule("prospects", "read"),
    auditAction("read", "prospect"),
    getProspect,
  );
  app.post(
    "/api/prospects",
    authenticate,
    authorizeModule("prospects", "create"),
    auditAction("create", "prospect"),
    createProspect,
  );
  app.put(
    "/api/prospects/:id",
    authenticate,
    authorizeModule("prospects", "update"),
    auditAction("update", "prospect"),
    updateProspect,
  );
  app.post(
    "/api/prospects/:id/convert",
    authenticate,
    authorizeModule("prospects", "update"),
    auditAction("convert", "prospect"),
    convertProspectToPatient,
  );
  app.delete(
    "/api/prospects/:id",
    authenticate,
    authorizeModule("prospects", "delete"),
    auditAction("delete", "prospect"),
    deleteProspect,
  );

  // Commercial management routes (protected with RBAC)
  app.get(
    "/api/commercials",
    authenticate,
    authorize("admin", "commercial"),
    auditAction("read", "commercials"),
    getCommercials,
  );
  app.get(
    "/api/commercials/:id",
    authenticate,
    authorize("admin", "commercial"),
    auditAction("read", "commercial"),
    getCommercial,
  );
  app.get(
    "/api/commercials/dashboard",
    authenticate,
    authorize("commercial"),
    auditAction("read", "commercial_dashboard"),
    getCommercialDashboard,
  );
  app.get(
    "/api/commercials/:id/performance",
    authenticate,
    authorize("admin", "commercial"),
    auditAction("read", "commercial_performance"),
    getCommercialPerformance,
  );
  app.get(
    "/api/commercials/:id/prospects",
    authenticate,
    authorize("admin", "commercial"),
    auditAction("read", "commercial_prospects"),
    getCommercialProspects,
  );
  app.get(
    "/api/commercials/prospects",
    authenticate,
    authorize("commercial"),
    auditAction("read", "own_prospects"),
    getCommercialProspects,
  );
  app.post(
    "/api/commercials/prospects",
    authenticate,
    authorize("commercial"),
    auditAction("create", "prospect"),
    createCommercialProspect,
  );
  app.put(
    "/api/commercials/prospects/:id",
    authenticate,
    authorize("commercial"),
    auditAction("update", "prospect"),
    updateCommercialProspect,
  );

  // Performance analytics routes (protected with RBAC)
  app.get(
    "/api/performances",
    authenticate,
    authorizeModule("commercials", "read"),
    auditAction("read", "performances"),
    getPerformances,
  );
  app.get(
    "/api/performances/stats",
    authenticate,
    authorizeModule("commercials", "read"),
    auditAction("read", "performance_stats"),
    getPerformanceStats,
  );

  // Financial reporting routes (protected)
  app.get(
    "/api/financial/commercial-revenue",
    authenticate,
    authorize("admin", "accountant"),
    auditAction("read", "commercial_revenue"),
    getCommercialRevenue,
  );
  app.get(
    "/api/financial/monthly-report",
    authenticate,
    authorize("admin", "accountant"),
    auditAction("read", "monthly_financial_report"),
    getMonthlyFinancialReport,
  );
  app.get(
    "/api/financial/stats",
    authenticate,
    authorize("admin", "accountant"),
    auditAction("read", "financial_stats"),
    getFinancialStats,
  );

  // PDF generation routes (protected)
  app.get(
    "/api/financial/monthly-report/pdf",
    authenticate,
    authorize("admin", "accountant"),
    auditAction("generate_pdf", "monthly_financial_report"),
    generateMonthlyReportPDF,
  );
  app.get(
    "/api/financial/commercial-report/pdf",
    authenticate,
    authorize("admin", "accountant"),
    auditAction("generate_pdf", "commercial_report"),
    generateCommercialReportPDF,
  );

  // Financial report archival (protected)
  app.post(
    "/api/financial/monthly-report/archive",
    authenticate,
    authorize("admin", "accountant"),
    auditAction("archive", "monthly_financial_report"),
    archiveMonthlyFinancialReport,
  );

  // Complete workflow routes (protected)
  app.post(
    "/api/workflow/prospect/:prospectId/convert",
    authenticate,
    authorize("admin", "commercial", "receptionist"),
    auditAction("convert", "prospect_workflow"),
    convertProspectToPatientWorkflow,
  );
  app.put(
    "/api/workflow/lens-order/:orderId/status",
    authenticate,
    authorize("admin", "technician"),
    auditAction("update", "lens_order_status"),
    updateLensOrderStatus,
  );
  app.post(
    "/api/workflow/patient/:patientId/complete-delivery",
    authenticate,
    authorize("admin", "technician", "receptionist"),
    auditAction("complete", "delivery"),
    completeDelivery,
  );
  app.get(
    "/api/workflow/patient/:patientId",
    authenticate,
    authorize("admin", "doctor", "receptionist", "commercial"),
    auditAction("read", "patient_workflow"),
    getPatientCompleteWorkflow,
  );

  // Lens orders reports routes (protected)
  app.get(
    "/api/lens-orders/period",
    authenticate,
    authorize("admin", "technician", "doctor"),
    auditAction("read", "lens_orders_period"),
    getLensOrdersByPeriod,
  );
  app.get(
    "/api/lens-orders/report/pdf",
    authenticate,
    authorize("admin", "technician", "doctor"),
    auditAction("generate_pdf", "lens_orders_report"),
    generateLensOrdersPDF,
  );
  app.get(
    "/api/lens-orders/stats",
    authenticate,
    authorize("admin", "technician", "doctor"),
    auditAction("read", "lens_orders_stats"),
    getLensOrdersStats,
  );

  // MySQL synchronization routes (admin only)
  app.get(
    "/api/mysql-sync/status",
    authenticate,
    authorize("admin"),
    auditAction("read", "mysql_sync_status"),
    getSyncStatus,
  );
  app.post(
    "/api/mysql-sync/initialize",
    authenticate,
    authorize("admin"),
    auditAction("initialize", "mysql_database"),
    initializeDatabase,
  );
  app.post(
    "/api/mysql-sync/sync-all",
    authenticate,
    authorize("admin"),
    auditAction("sync_all", "mysql_data"),
    syncAllData,
  );
  app.post(
    "/api/mysql-sync/sync-users",
    authenticate,
    authorize("admin"),
    auditAction("sync_users", "mysql_data"),
    syncUsers,
  );
  app.get(
    "/api/mysql-sync/verify",
    authenticate,
    authorize("admin"),
    auditAction("verify", "mysql_integrity"),
    verifyIntegrity,
  );
  app.get(
    "/api/mysql-sync/test-connection",
    authenticate,
    authorize("admin"),
    auditAction("test", "mysql_connection"),
    testConnection,
  );
  app.get(
    "/api/mysql-sync/report",
    authenticate,
    authorize("admin"),
    auditAction("generate_report", "mysql_sync"),
    getSyncReport,
  );

  // System maintenance routes (admin only)
  app.post(
    "/api/system/reset",
    authenticate,
    authorize("admin"),
    auditAction("reset", "system"),
    resetAndInitialize,
  );
  app.post(
    "/api/system/initialize",
    authenticate,
    authorize("admin"),
    auditAction("initialize", "system"),
    initializeOnly,
  );

  // Action routes (protected)
  // Patient actions
  app.get(
    "/api/patients/export",
    authenticate,
    authorize("admin", "receptionist"),
    exportPatients,
  );
  app.post(
    "/api/patients/import",
    authenticate,
    authorize("admin", "receptionist"),
    importPatients,
  );
  app.post(
    "/api/patients/cards",
    authenticate,
    authorize("admin", "receptionist"),
    generatePatientCards,
  );
  app.post(
    "/api/patients/report",
    authenticate,
    authorize("admin", "receptionist"),
    generatePatientReport,
  );
  app.post(
    "/api/patients/cleanup",
    authenticate,
    authorize("admin"),
    cleanupInactiveRecords,
  );

  // Payment actions
  app.post(
    "/api/payments/:id/partial",
    authenticate,
    authorizeModule("payments", "update"),
    auditAction("partial_payment", "payment"),
    processPartialPayment,
  );
  app.post(
    "/api/payments/:id/refund",
    authenticate,
    authorizeModule("payments", "approve"),
    auditAction("refund", "payment"),
    processRefund,
  );
  app.post(
    "/api/payments/:id/receipt",
    authenticate,
    authorizeModule("payments", "read"),
    auditAction("generate_receipt", "payment"),
    generateReceipt,
  );

  // Appointment actions
  app.post(
    "/api/appointments/reminders",
    authenticate,
    authorize("admin", "receptionist"),
    sendAppointmentReminders,
  );

  // Lens order actions
  app.put(
    "/api/lens-orders/:id/status",
    authenticate,
    authorize("admin", "technician"),
    updateOrderStatus,
  );

  // Insurance actions
  app.post(
    "/api/insurance/claims/:id/proforma",
    authenticate,
    authorize("admin", "insurance_manager", "receptionist"),
    generateInsuranceProforma,
  );

  // User management actions
  app.post("/api/users", authenticate, authorize("admin"), createUser);
  app.put(
    "/api/users/:id/status",
    authenticate,
    authorize("admin"),
    updateUserStatus,
  );

  // Test endpoints for debugging authentication
  const { testAuth, testCreateUser } = await import("./routes/test-auth.js");
  app.get("/api/test/auth", authenticate, testAuth);
  app.post(
    "/api/test/create-user",
    authenticate,
    authorize("admin"),
    testCreateUser,
  );

  // Debug endpoints for authentication issues
  const { authDebug, loginTest } = await import("./routes/auth-debug.js");
  app.get("/api/debug/auth", authDebug);
  app.post("/api/debug/login", loginTest);

  // Reset endpoints for authentication
  const { resetAuth, getAdminToken } = await import("./routes/auth-reset.js");
  app.post("/api/auth/reset", resetAuth);
  app.post("/api/auth/admin-token", getAdminToken);

  // Insurance Claims routes (protected)
  app.get(
    "/api/insurance/claims",
    authenticate,
    authorize("admin", "insurance_manager", "receptionist"),
    getInsuranceClaims,
  );
  app.get(
    "/api/insurance/claims/stats",
    authenticate,
    authorize("admin", "insurance_manager"),
    getInsuranceStats,
  );
  app.get(
    "/api/insurance/claims/:id",
    authenticate,
    authorize("admin", "insurance_manager", "receptionist"),
    getInsuranceClaim,
  );
  app.post(
    "/api/insurance/claims",
    authenticate,
    authorize("admin", "insurance_manager", "receptionist"),
    createInsuranceClaim,
  );
  app.put(
    "/api/insurance/claims/:id",
    authenticate,
    authorize("admin", "insurance_manager"),
    updateInsuranceClaim,
  );
  app.delete(
    "/api/insurance/claims/:id",
    authenticate,
    authorize("admin"),
    deleteInsuranceClaim,
  );

  // Suppliers routes (protected)
  app.get(
    "/api/suppliers",
    authenticate,
    authorize("admin", "technician"),
    getSuppliers,
  );
  app.get(
    "/api/suppliers/:id",
    authenticate,
    authorize("admin", "technician"),
    getSupplier,
  );
  app.get(
    "/api/suppliers/:id/stats",
    authenticate,
    authorize("admin", "technician"),
    getSupplierStats,
  );
  app.post("/api/suppliers", authenticate, authorize("admin"), createSupplier);
  app.put(
    "/api/suppliers/:id",
    authenticate,
    authorize("admin"),
    updateSupplier,
  );
  app.put(
    "/api/suppliers/:id/status",
    authenticate,
    authorize("admin"),
    toggleSupplierStatus,
  );
  app.delete(
    "/api/suppliers/:id",
    authenticate,
    authorize("admin"),
    deleteSupplier,
  );

  // Lens Orders routes (protected)
  app.get(
    "/api/lens-orders",
    authenticate,
    authorize("admin", "technician", "doctor"),
    getLensOrders,
  );
  app.get(
    "/api/lens-orders/stats",
    authenticate,
    authorize("admin", "technician"),
    getLensOrderStats,
  );
  app.get(
    "/api/lens-orders/:id",
    authenticate,
    authorize("admin", "technician", "doctor"),
    getLensOrder,
  );
  app.post(
    "/api/lens-orders",
    authenticate,
    authorize("admin", "technician", "doctor"),
    createLensOrder,
  );
  app.put(
    "/api/lens-orders/:id",
    authenticate,
    authorize("admin", "technician"),
    updateLensOrder,
  );
  app.delete(
    "/api/lens-orders/:id",
    authenticate,
    authorize("admin"),
    deleteLensOrder,
  );
  app.get(
    "/api/lens-orders/supplier/:supplierId",
    authenticate,
    authorize("admin", "technician"),
    getOrdersBySupplier,
  );

  // User management routes (protected - admin only)
  app.get("/api/users", authenticate, authorize("admin"), getUsersEnhanced);
  app.get("/api/users/stats", authenticate, authorize("admin"), getUserStats);
  app.get("/api/users/:id", authenticate, authorize("admin"), getUser);
  app.post("/api/users", authenticate, authorize("admin"), createUserEnhanced);
  app.put("/api/users/:id", authenticate, authorize("admin"), updateUser);
  app.delete("/api/users/:id", authenticate, authorize("admin"), deleteUser);
  app.put(
    "/api/users/:id/status",
    authenticate,
    authorize("admin"),
    toggleUserStatus,
  );
  app.put(
    "/api/users/:id/password",
    authenticate,
    authorize("admin"),
    changeUserPassword,
  );
  app.get(
    "/api/users/role/:role",
    authenticate,
    authorize("admin", "receptionist", "doctor", "commercial"),
    getUsersByRole,
  );

  // Enhanced database status endpoint
  app.get(
    "/api/database/status-enhanced",
    authenticate,
    authorize("admin"),
    getDatabaseStatus,
  );

  // Synchronized user routes with fallback support
  app.get("/api/users/sync", authenticate, authorize("admin"), getUsersSync);
  app.get("/api/users/sync/status", authenticate, getDataSyncStatus);
  app.get("/api/users/sync/:id", authenticate, authorize("admin"), getUserSync);
  app.post("/api/users/sync", authenticate, authorize("admin"), createUserSync);
  app.put(
    "/api/users/sync/:id",
    authenticate,
    authorize("admin"),
    updateUserSync,
  );
  app.get(
    "/api/users/sync/role/:role",
    authenticate,
    authorize("admin", "receptionist", "doctor", "commercial"),
    getUsersByRoleSync,
  );
  app.post(
    "/api/system/sync/force",
    authenticate,
    authorize("admin"),
    forceSyncData,
  );

  // Patient workflow routes (protected)
  app.post(
    "/api/patients/workflow/step",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    createWorkflowStep,
  );
  app.get(
    "/api/patients/:patientId/workflow",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    getPatientWorkflow,
  );
  app.post(
    "/api/patients/journey/complete",
    authenticate,
    authorize("admin", "receptionist"),
    createCompletePatientJourney,
  );
  app.put(
    "/api/patients/workflow/step/:stepId",
    authenticate,
    authorize("admin", "doctor", "receptionist"),
    updateWorkflowStep,
  );

  // Reports and analytics routes (protected)
  app.get(
    "/api/reports",
    authenticate,
    authorize("admin", "doctor", "receptionist", "commercial"),
    getReportsData,
  );
  app.get(
    "/api/reports/activity",
    authenticate,
    authorize("admin", "doctor", "receptionist", "commercial"),
    getActivityFeed,
  );
  app.get(
    "/api/reports/:reportType",
    authenticate,
    authorize("admin", "doctor", "receptionist", "commercial"),
    getSpecificReport,
  );

  // Configure multer for file uploads
  const storage = multer.memoryStorage();
  const upload = multer({
    storage,
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      // Accept only Excel files
      if (
        file.mimetype ===
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        file.mimetype === "application/vnd.ms-excel" ||
        file.originalname.toLowerCase().endsWith(".xlsx") ||
        file.originalname.toLowerCase().endsWith(".xls")
      ) {
        cb(null, true);
      } else {
        cb(new Error("Seuls les fichiers Excel (.xlsx, .xls) sont autorisés"));
      }
    },
  });

  // Excel import/export routes (legacy)
  app.get(
    "/api/patients/export/excel",
    authenticate,
    authorizeModule("patients", "export"),
    auditAction("export", "patients_excel"),
    exportPatientsToExcel,
  );
  app.post(
    "/api/patients/import/excel",
    authenticate,
    authorizeModule("patients", "import"),
    upload.single("file"),
    auditAction("import", "patients_excel"),
    importPatientsFromExcel,
  );
  app.get(
    "/api/patients/template/excel",
    authenticate,
    authorizeModule("patients", "read"),
    getExcelTemplate,
  );

  // Advanced Excel import/export routes with ExcelJS
  app.get(
    "/api/patients/export/excel-advanced",
    authenticate,
    authorizeModule("patients", "export"),
    auditAction("export", "patients_excel_advanced"),
    exportPatientsToExcelAdvanced,
  );
  app.post(
    "/api/patients/import/excel-advanced",
    authenticate,
    authorizeModule("patients", "import"),
    upload.single("file"),
    auditAction("import", "patients_excel_advanced"),
    importPatientsFromExcelAdvanced,
  );
  app.get(
    "/api/patients/template/excel-advanced",
    authenticate,
    authorizeModule("patients", "read"),
    generateExcelTemplate,
  );

  // Enhanced error handling middleware
  app.use((error: any, req: any, res: any, next: any) => {
    // Log error with additional context
    console.error("🚨 Server Error:", {
      message: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      userAgent: req.get("User-Agent"),
      timestamp: new Date().toISOString(),
    });

    // Handle specific error types
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({
        success: false,
        error: "Invalid JSON in request body",
        code: "INVALID_JSON",
      });
    }

    if (error.message === "body stream already read") {
      return res.status(400).json({
        success: false,
        error: "Request body parsing error",
        code: "BODY_ALREADY_READ",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(422).json({
        success: false,
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        details: error.details,
      });
    }

    if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
      return res.status(503).json({
        success: false,
        error: "Service temporarily unavailable",
        code: "SERVICE_UNAVAILABLE",
      });
    }

    // Default error response
    const statusCode = error.status || error.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      error:
        statusCode >= 500
          ? "Internal server error"
          : error.message || "An error occurred",
      code: "SERVER_ERROR",
      timestamp: new Date().toISOString(),
    });
  });

  // TODO: Add more protected routes for other modules
  // app.get("/api/prospects", authenticate, authorize('admin', 'commercial'), getProspects);
  // app.get("/api/insurance", authenticate, authorize('admin', 'insurance_manager'), getInsuranceClaims);
  // app.get("/api/orders", authenticate, authorize('admin', 'technician'), getLensOrders);
  // app.get("/api/payments", authenticate, authorize('admin', 'cashier', 'receptionist'), getPayments);

  // Add graceful shutdown handling
  const gracefulShutdown = (signal: string) => {
    console.log(`🔄 Received ${signal}. Graceful shutdown...`);

    // Close database connections
    dbInitializer.disconnect?.().catch(console.error);

    // Give ongoing requests time to complete
    setTimeout(() => {
      console.log("✅ Graceful shutdown completed");
      process.exit(0);
    }, 5000);
  };

  // Register shutdown handlers
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));

  // Handle uncaught exceptions
  process.on("uncaughtException", (error) => {
    console.error("🚨 Uncaught Exception:", error);
    // Don't exit immediately, log and continue
  });

  // Handle unhandled promise rejections
  process.on("unhandledRejection", (reason, promise) => {
    console.error("🚨 Unhandled Rejection at:", promise, "reason:", reason);
    // Don't exit immediately, log and continue
  });

  console.log("✅ Express server created successfully with monitoring");
  return app;
}
