import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { z } from "zod";

// Enhanced patient creation with automatic workflow
const createPatientWithWorkflowSchema = z.object({
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  phone: z.string().min(8, "Numéro de téléphone requis"),
  city: z.string().min(1, "La ville est requise"),
  email: z.string().email().optional(),
  dateOfBirth: z
    .string()
    .transform((str) => new Date(str))
    .optional(),
  neighborhood: z.string().optional(),
  address: z.string().optional(),
  isInsured: z.boolean().default(false),

  // Optional immediate workflow steps
  scheduleConsultation: z.boolean().default(false),
  consultationDate: z
    .string()
    .transform((str) => new Date(str))
    .optional(),
  doctorId: z.string().optional(),

  // Insurance info if insured
  insuranceInfo: z
    .object({
      company: z.string(),
      membershipNumber: z.string(),
      principalInsuredName: z.string(),
      policyNumber: z.string().optional(),
      expiryDate: z
        .string()
        .transform((str) => new Date(str))
        .optional(),
      coverageDetails: z.string().optional(),
    })
    .optional(),
});

// Create patient with automatic workflow initialization
export const createPatientWithWorkflow = async (
  req: Request,
  res: Response,
) => {
  try {
    console.log("🏥 Creating patient with workflow...");

    const validationResult = createPatientWithWorkflowSchema.safeParse(
      req.body,
    );
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: "Données invalides",
        details: validationResult.error.errors,
      });
    }

    const {
      firstName,
      lastName,
      phone,
      city,
      email,
      dateOfBirth,
      neighborhood,
      address,
      isInsured,
      scheduleConsultation,
      consultationDate,
      doctorId,
      insuranceInfo,
    } = validationResult.data;

    // Calculate age if dateOfBirth provided
    const age = dateOfBirth
      ? Math.floor(
          (new Date().getTime() - dateOfBirth.getTime()) /
            (365.25 * 24 * 60 * 60 * 1000),
        )
      : null;

    // Try database first, then fallback
    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
      console.log("✅ Database available for patient creation with workflow");
    } catch (dbError) {
      console.warn(
        "⚠️ Database not available, using fallback for patient creation",
      );
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        // Start transaction for complete patient creation with workflow
        const result = await prisma.$transaction(async (tx) => {
          // 1. Create Patient
          const patient = await tx.patient.create({
            data: {
              firstName,
              lastName,
              phone,
              city,
              email,
              dateOfBirth,
              age,
              neighborhood,
              address,
              isInsured,
              acquisitionSource: "DIRECT",
            },
          });

          // 2. Create insurance info if provided
          if (isInsured && insuranceInfo) {
            await tx.insuranceInfo.create({
              data: {
                ...insuranceInfo,
                patientId: patient.id,
              },
            });
          }

          // 3. Create initial workflow step: Patient Created
          await tx.patientWorkflowStep.create({
            data: {
              patientId: patient.id,
              step: "PATIENT_CREATED",
              status: "COMPLETED",
              notes: `Patient ${firstName} ${lastName} créé dans le système`,
              startedAt: new Date(),
              completedAt: new Date(),
            },
          });

          // 4. Schedule consultation if requested
          let consultation = null;
          if (scheduleConsultation && consultationDate && doctorId) {
            consultation = await tx.consultation.create({
              data: {
                patientId: patient.id,
                doctorId,
                date: consultationDate,
                medicalNotes: "Consultation initiale programmée",
                status: "SCHEDULED",
              },
            });

            // Add workflow step: Consultation Scheduled
            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: "CONSULTATION_SCHEDULED",
                status: "COMPLETED",
                notes: `Consultation programmée pour le ${consultationDate.toLocaleDateString("fr-FR")}`,
                startedAt: new Date(),
                completedAt: new Date(),
                performedBy: req.user?.id,
              },
            });
          }

          return { patient, consultation };
        });

        console.log(
          `✅ Patient with workflow created in database: ${result.patient.firstName} ${result.patient.lastName}`,
        );

        // Trigger automatic next steps
        await triggerAutomaticWorkflowSteps(result.patient.id);

        res.status(201).json({
          success: true,
          message: "Patient créé avec succès - Workflow initialisé",
          data: {
            patient: result.patient,
            consultation: result.consultation,
            workflowInitialized: true,
          },
          persistenceType: "database",
        });
      } catch (dbError) {
        console.error(
          "❌ Database error during patient workflow creation:",
          dbError,
        );
        isDatabaseAvailable = false;
      }
    }

    if (!isDatabaseAvailable) {
      // Fallback to mock patient creation
      const mockPatient = {
        id: `patient_${Date.now()}`,
        firstName,
        lastName,
        phone,
        city,
        email,
        dateOfBirth,
        age,
        neighborhood,
        address,
        isInsured,
        acquisitionSource: "DIRECT",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log(
        `⚠️ Patient created in temporary storage: ${mockPatient.firstName} ${mockPatient.lastName}`,
      );

      res.status(201).json({
        success: true,
        message:
          "Patient créé (mode temporaire) - Connectez MySQL pour le workflow",
        data: {
          patient: mockPatient,
          consultation: null,
          workflowInitialized: false,
        },
        persistenceType: "temporary",
        warning: "Workflow non disponible sans base de données MySQL",
      });
    }
  } catch (error) {
    console.error("❌ Error creating patient with workflow:", error);
    res.status(500).json({
      success: false,
      error: "Erreur lors de la création du patient avec workflow",
    });
  } finally {
  }
};

// Get patient with complete workflow information
export const getPatientWithWorkflow = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
    } catch (dbError) {
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        const patient = await prisma.patient.findUnique({
          where: { id },
          include: {
            insuranceInfo: true,
            consultations: {
              include: {
                doctor: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
                prescription: {
                  include: {
                    lensOrders: {
                      include: {
                        supplier: true,
                        technician: {
                          select: {
                            firstName: true,
                            lastName: true,
                          },
                        },
                      },
                    },
                  },
                },
                exams: true,
              },
              orderBy: { date: "desc" },
            },
            payments: {
              orderBy: { createdAt: "desc" },
            },
            workflowSteps: {
              include: {
                performer: {
                  select: {
                    firstName: true,
                    lastName: true,
                    role: true,
                  },
                },
              },
              orderBy: { createdAt: "asc" },
            },
          },
        });

        if (!patient) {
          return res.status(404).json({
            success: false,
            error: "Patient non trouvé",
          });
        }

        // Calculate workflow progress
        const workflowProgress = calculateWorkflowProgress(
          patient.workflowSteps,
        );
        const currentStep = getCurrentWorkflowStep(patient.workflowSteps);
        const blockers = identifyWorkflowBlockers(patient.workflowSteps);

        res.json({
          success: true,
          data: {
            ...patient,
            workflowInfo: {
              progress: workflowProgress,
              currentStep,
              blockers,
              totalSteps: patient.workflowSteps.length,
            },
          },
        });
      } catch (dbError) {
        isDatabaseAvailable = false;
      }
    }

    if (!isDatabaseAvailable) {
      // Mock patient data
      res.json({
        success: true,
        data: {
          id,
          firstName: "Patient",
          lastName: "Mock",
          phone: "+237000000000",
          city: "Mock City",
          workflowSteps: [],
          workflowInfo: {
            progress: 0,
            currentStep: null,
            blockers: [],
            totalSteps: 0,
          },
        },
        warning: "Données temporaires - Connectez MySQL",
      });
    }
  } catch (error) {
    console.error("❌ Error getting patient with workflow:", error);
    res.status(500).json({
      success: false,
      error: "Erreur lors de la récupération du patient",
    });
  } finally {
  }
};

// Complete patient journey - from creation to glasses delivery
export const completePatientJourney = async (req: Request, res: Response) => {
  try {
    const {
      patientData,
      consultationData,
      prescriptionData,
      lensOrderData,
      paymentData,
    } = req.body;

    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
    } catch (dbError) {
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          // 1. Create Patient
          const patient = await tx.patient.create({
            data: {
              ...patientData,
              acquisitionSource: "DIRECT",
            },
          });

          // Workflow: Patient Created
          await tx.patientWorkflowStep.create({
            data: {
              patientId: patient.id,
              step: "PATIENT_CREATED",
              status: "COMPLETED",
              notes: "Patient créé",
              startedAt: new Date(),
              completedAt: new Date(),
              performedBy: req.user?.id,
            },
          });

          // 2. Create Consultation
          let consultation = null;
          if (consultationData) {
            consultation = await tx.consultation.create({
              data: {
                ...consultationData,
                patientId: patient.id,
              },
            });

            // Workflow: Consultation Scheduled/Completed
            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step:
                  consultation.status === "COMPLETED"
                    ? "CONSULTATION_COMPLETED"
                    : "CONSULTATION_SCHEDULED",
                status: "COMPLETED",
                notes: `Consultation ${consultation.status === "COMPLETED" ? "terminée" : "programmée"}`,
                startedAt: new Date(),
                completedAt: new Date(),
                performedBy: consultation.doctorId,
              },
            });
          }

          // 3. Create Prescription
          let prescription = null;
          if (prescriptionData && consultation) {
            prescription = await tx.prescription.create({
              data: {
                ...prescriptionData,
                consultationId: consultation.id,
              },
            });

            // Workflow: Prescription Created
            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: "PRESCRIPTION_CREATED",
                status: "COMPLETED",
                notes: "Prescription optique créée",
                startedAt: new Date(),
                completedAt: new Date(),
                performedBy: consultation.doctorId,
              },
            });
          }

          // 4. Create Lens Order
          let lensOrder = null;
          if (lensOrderData && prescription) {
            lensOrder = await tx.lensOrder.create({
              data: {
                ...lensOrderData,
                prescriptionId: prescription.id,
              },
            });

            // Workflow: Lens Order Created
            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: "LENS_ORDER_CREATED",
                status: "COMPLETED",
                notes: `Commande de verres passée chez ${lensOrderData.supplierName || "fournisseur"}`,
                startedAt: new Date(),
                completedAt: new Date(),
                performedBy: req.user?.id,
              },
            });
          }

          // 5. Create Payment
          let payment = null;
          if (paymentData) {
            payment = await tx.payment.create({
              data: {
                ...paymentData,
                patientId: patient.id,
                remainingAmount:
                  paymentData.amount - (paymentData.amountPaid || 0),
              },
            });

            // Workflow: Payment Initiated/Completed
            const paymentStatus =
              payment.remainingAmount <= 0
                ? "PAYMENT_COMPLETED"
                : "PAYMENT_INITIATED";
            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: paymentStatus,
                status: "COMPLETED",
                notes: `Paiement ${payment.remainingAmount <= 0 ? "terminé" : "initié"}`,
                startedAt: new Date(),
                completedAt: new Date(),
                performedBy: req.user?.id,
              },
            });
          }

          return {
            patient,
            consultation,
            prescription,
            lensOrder,
            payment,
          };
        });

        console.log(
          `✅ Complete patient journey created: ${result.patient.firstName} ${result.patient.lastName}`,
        );

        res.status(201).json({
          success: true,
          message: "Parcours patient complet créé avec succès",
          data: result,
        });
      } catch (dbError) {
        console.error("❌ Database error during complete journey:", dbError);
        isDatabaseAvailable = false;
      }
    }

    if (!isDatabaseAvailable) {
      // Mock complete journey
      const mockJourney = {
        patient: {
          id: `patient_${Date.now()}`,
          ...patientData,
          createdAt: new Date(),
        },
        consultation: consultationData
          ? {
              id: `consultation_${Date.now()}`,
              ...consultationData,
              createdAt: new Date(),
            }
          : null,
        prescription: prescriptionData
          ? {
              id: `prescription_${Date.now()}`,
              ...prescriptionData,
              createdAt: new Date(),
            }
          : null,
        lensOrder: lensOrderData
          ? {
              id: `lensorder_${Date.now()}`,
              ...lensOrderData,
              createdAt: new Date(),
            }
          : null,
        payment: paymentData
          ? {
              id: `payment_${Date.now()}`,
              ...paymentData,
              createdAt: new Date(),
            }
          : null,
      };

      res.status(201).json({
        success: true,
        message: "Parcours patient créé (mode temporaire)",
        data: mockJourney,
        warning: "Connectez MySQL pour la persistance permanente",
      });
    }
  } catch (error) {
    console.error("❌ Error creating complete patient journey:", error);
    res.status(500).json({
      success: false,
      error: "Erreur lors de la création du parcours patient complet",
    });
  } finally {
  }
};

// Helper functions
function calculateWorkflowProgress(steps: any[]): number {
  const totalPossibleSteps = 12; // Total workflow steps
  const completedSteps = steps.filter((s) => s.status === "COMPLETED").length;
  return Math.round((completedSteps / totalPossibleSteps) * 100);
}

function getCurrentWorkflowStep(steps: any[]): string | null {
  const lastCompletedStep = steps
    .filter((s) => s.status === "COMPLETED")
    .sort(
      (a, b) =>
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
    )[0];

  return lastCompletedStep ? lastCompletedStep.step : null;
}

function identifyWorkflowBlockers(steps: any[]): any[] {
  return steps.filter((s) => s.status === "BLOCKED");
}

async function triggerAutomaticWorkflowSteps(patientId: string): Promise<void> {
  // Trigger automatic workflow steps based on business rules
  console.log(`🔔 Auto-triggering workflow steps for patient ${patientId}`);

  // Example: Auto-schedule follow-up reminders, notifications, etc.
  // This would typically involve:
  // - Scheduling appointment reminders
  // - Setting up payment reminders
  // - Configuring delivery notifications
  // - etc.
}

export default {
  createPatientWithWorkflow,
  getPatientWithWorkflow,
  completePatientJourney,
};
