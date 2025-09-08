import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { z } from "zod";

// Workflow step types
export enum WorkflowStep {
  PATIENT_CREATED = "patient_created",
  CONSULTATION_SCHEDULED = "consultation_scheduled",
  CONSULTATION_COMPLETED = "consultation_completed",
  PRESCRIPTION_CREATED = "prescription_created",
  PRESCRIPTION_VALIDATED = "prescription_validated",
  LENS_ORDER_CREATED = "lens_order_created",
  LENS_ORDER_RECEIVED = "lens_order_received",
  GLASSES_READY = "glasses_ready",
  PAYMENT_INITIATED = "payment_initiated",
  PAYMENT_COMPLETED = "payment_completed",
  PATIENT_NOTIFIED = "patient_notified",
  GLASSES_DELIVERED = "glasses_delivered",
}

export enum WorkflowStatus {
  PENDING = "pending",
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
  BLOCKED = "blocked",
  CANCELLED = "cancelled",
}

// Validation schemas
const createWorkflowStepSchema = z.object({
  patientId: z.string(),
  step: z.nativeEnum(WorkflowStep),
  status: z.nativeEnum(WorkflowStatus),
  notes: z.string().optional(),
  metadata: z.record(z.any()).optional(),
  performedBy: z.string().optional(),
});

const updateWorkflowStepSchema = z.object({
  status: z.nativeEnum(WorkflowStatus),
  notes: z.string().optional(),
  metadata: z.record(z.any()).optional(),
  completedAt: z.date().optional(),
});

// Patient Workflow Management
export const createWorkflowStep = async (req: Request, res: Response) => {
  try {
    const validationResult = createWorkflowStepSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: "Données invalides",
        details: validationResult.error.errors,
      });
    }

    const { patientId, step, status, notes, metadata, performedBy } =
      validationResult.data;

    // Try database first, then fallback
    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
    } catch (dbError) {
      console.warn("⚠️ Database not available for workflow step creation");
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        // Verify patient exists
        const patient = await prisma.patient.findUnique({
          where: { id: patientId },
        });

        if (!patient) {
          return res.status(404).json({
            success: false,
            error: "Patient non trouvé",
          });
        }

        // Create workflow step in database
        const workflowStep = await prisma.$executeRaw`
          INSERT INTO patient_workflow_steps 
          (id, patient_id, step, status, notes, metadata, performed_by, created_at, updated_at)
          VALUES (
            ${generateId()}, 
            ${patientId}, 
            ${step}, 
            ${status}, 
            ${notes || null}, 
            ${metadata ? JSON.stringify(metadata) : null}, 
            ${performedBy || null}, 
            NOW(), 
            NOW()
          )
        `;

        console.log(
          `✅ Workflow step created in database: ${step} for patient ${patientId}`,
        );

        // Trigger next step automation if needed
        await triggerNextStepAutomation(patientId, step, status);

        res.status(201).json({
          success: true,
          message: "Étape du workflow créée avec succès",
          step: {
            patientId,
            step,
            status,
            notes,
            metadata,
            performedBy,
            createdAt: new Date(),
          },
        });
      } catch (dbError) {
        console.error(
          "❌ Database error during workflow step creation:",
          dbError,
        );
        isDatabaseAvailable = false;
      }
    }

    if (!isDatabaseAvailable) {
      // Fallback to mock workflow tracking
      console.log(
        `⚠️ Workflow step created in temporary storage: ${step} for patient ${patientId}`,
      );

      res.status(201).json({
        success: true,
        message: "Étape du workflow créée (mode temporaire)",
        step: {
          id: `workflow_${Date.now()}`,
          patientId,
          step,
          status,
          notes,
          metadata,
          performedBy,
          createdAt: new Date(),
        },
        warning: "Données temporaires - Connectez MySQL pour la persistance",
      });
    }
  } catch (error) {
    console.error("❌ Error creating workflow step:", error);
    res.status(500).json({
      success: false,
      error: "Erreur interne du serveur",
    });
  } finally {
  }
};

// Get patient workflow history
export const getPatientWorkflow = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;

    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
    } catch (dbError) {
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        // Get workflow steps from database
        const workflowSteps = (await prisma.$queryRaw`
          SELECT * FROM patient_workflow_steps 
          WHERE patient_id = ${patientId} 
          ORDER BY created_at ASC
        `) as any[];

        // Get patient details
        const patient = await prisma.patient.findUnique({
          where: { id: patientId },
          include: {
            consultations: {
              include: {
                prescription: true,
                exams: true,
              },
            },
            payments: true,
            insuranceInfo: true,
          },
        });

        const workflow = {
          patient,
          steps: workflowSteps,
          currentStep: getCurrentWorkflowStep(workflowSteps),
          progress: calculateWorkflowProgress(workflowSteps),
          blockers: identifyBlockers(workflowSteps),
        };

        res.json({
          success: true,
          data: workflow,
        });
      } catch (dbError) {
        isDatabaseAvailable = false;
      }
    }

    if (!isDatabaseAvailable) {
      // Mock workflow data
      const mockWorkflow = {
        patient: {
          id: patientId,
          firstName: "Patient",
          lastName: "Mock",
          phone: "+237000000000",
        },
        steps: [
          {
            id: "1",
            patientId,
            step: WorkflowStep.PATIENT_CREATED,
            status: WorkflowStatus.COMPLETED,
            createdAt: new Date(),
          },
        ],
        currentStep: WorkflowStep.PATIENT_CREATED,
        progress: 10,
        blockers: [],
      };

      res.json({
        success: true,
        data: mockWorkflow,
        warning: "Données temporaires - Connectez MySQL",
      });
    }
  } catch (error) {
    console.error("❌ Error getting patient workflow:", error);
    res.status(500).json({
      success: false,
      error: "Erreur interne du serveur",
    });
  } finally {
  }
};

// Complete Patient Journey - All-in-one workflow creation
export const createCompletePatientJourney = async (
  req: Request,
  res: Response,
) => {
  try {
    const { patientData, consultationData, prescriptionData, paymentData } =
      req.body;

    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
    } catch (dbError) {
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        // Start transaction for complete patient journey
        const result = await prisma.$transaction(async (tx) => {
          // 1. Create Patient
          const patient = await tx.patient.create({
            data: {
              ...patientData,
              acquisitionSource: "direct",
            },
          });

          // Create workflow step: Patient Created
          await logWorkflowStep(
            tx,
            patient.id,
            WorkflowStep.PATIENT_CREATED,
            WorkflowStatus.COMPLETED,
            "Patient créé dans le système",
          );

          // 2. Create Consultation if provided
          let consultation = null;
          if (consultationData) {
            consultation = await tx.consultation.create({
              data: {
                ...consultationData,
                patientId: patient.id,
                status: "SCHEDULED",
              },
            });

            await logWorkflowStep(
              tx,
              patient.id,
              WorkflowStep.CONSULTATION_SCHEDULED,
              WorkflowStatus.COMPLETED,
              "Consultation programmée",
            );
          }

          // 3. Create Prescription if provided
          let prescription = null;
          if (prescriptionData && consultation) {
            prescription = await tx.prescription.create({
              data: {
                ...prescriptionData,
                consultationId: consultation.id,
              },
            });

            await logWorkflowStep(
              tx,
              patient.id,
              WorkflowStep.PRESCRIPTION_CREATED,
              WorkflowStatus.COMPLETED,
              "Prescription créée",
            );
          }

          // 4. Create Payment if provided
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

            const paymentStatus =
              payment.remainingAmount <= 0
                ? WorkflowStatus.COMPLETED
                : WorkflowStatus.IN_PROGRESS;
            await logWorkflowStep(
              tx,
              patient.id,
              WorkflowStep.PAYMENT_INITIATED,
              paymentStatus,
              "Paiement initié",
            );
          }

          return {
            patient,
            consultation,
            prescription,
            payment,
          };
        });

        console.log(
          `✅ Complete patient journey created for: ${result.patient.firstName} ${result.patient.lastName}`,
        );

        res.status(201).json({
          success: true,
          message: "Parcours patient complet créé avec succès",
          data: result,
        });
      } catch (dbError) {
        console.error(
          "❌ Database error during complete journey creation:",
          dbError,
        );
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
      error: "Erreur lors de la création du parcours patient",
    });
  } finally {
  }
};

// Update workflow step status
export const updateWorkflowStep = async (req: Request, res: Response) => {
  try {
    const { stepId } = req.params;
    const validationResult = updateWorkflowStepSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: "Données invalides",
        details: validationResult.error.errors,
      });
    }

    const { status, notes, metadata, completedAt } = validationResult.data;

    let isDatabaseAvailable = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
    } catch (dbError) {
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        await prisma.$executeRaw`
          UPDATE patient_workflow_steps 
          SET 
            status = ${status},
            notes = ${notes || null},
            metadata = ${metadata ? JSON.stringify(metadata) : null},
            completed_at = ${completedAt || (status === WorkflowStatus.COMPLETED ? new Date() : null)},
            updated_at = NOW()
          WHERE id = ${stepId}
        `;

        res.json({
          success: true,
          message: "Étape du workflow mise à jour",
        });
      } catch (dbError) {
        isDatabaseAvailable = false;
      }
    }

    if (!isDatabaseAvailable) {
      res.json({
        success: true,
        message: "Étape mise à jour (mode temporaire)",
        warning: "Connectez MySQL pour la persistance",
      });
    }
  } catch (error) {
    console.error("❌ Error updating workflow step:", error);
    res.status(500).json({
      success: false,
      error: "Erreur interne du serveur",
    });
  } finally {
  }
};

// Helper functions
async function logWorkflowStep(
  tx: any,
  patientId: string,
  step: WorkflowStep,
  status: WorkflowStatus,
  notes?: string,
) {
  await tx.$executeRaw`
    INSERT INTO patient_workflow_steps 
    (id, patient_id, step, status, notes, created_at, updated_at)
    VALUES (${generateId()}, ${patientId}, ${step}, ${status}, ${notes || null}, NOW(), NOW())
  `;
}

function generateId(): string {
  return `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getCurrentWorkflowStep(steps: any[]): WorkflowStep | null {
  const lastStep = steps[steps.length - 1];
  return lastStep ? lastStep.step : null;
}

function calculateWorkflowProgress(steps: any[]): number {
  const totalSteps = Object.keys(WorkflowStep).length;
  const completedSteps = steps.filter(
    (s) => s.status === WorkflowStatus.COMPLETED,
  ).length;
  return Math.round((completedSteps / totalSteps) * 100);
}

function identifyBlockers(steps: any[]): any[] {
  return steps.filter((s) => s.status === WorkflowStatus.BLOCKED);
}

async function triggerNextStepAutomation(
  patientId: string,
  currentStep: WorkflowStep,
  status: WorkflowStatus,
) {
  // Auto-trigger next steps based on current step completion
  if (status === WorkflowStatus.COMPLETED) {
    switch (currentStep) {
      case WorkflowStep.PATIENT_CREATED:
        // Auto-schedule consultation reminder
        console.log(
          `🔔 Auto-trigger: Schedule consultation reminder for patient ${patientId}`,
        );
        break;
      case WorkflowStep.PRESCRIPTION_CREATED:
        // Auto-create lens order
        console.log(
          `🔔 Auto-trigger: Create lens order for patient ${patientId}`,
        );
        break;
      case WorkflowStep.LENS_ORDER_RECEIVED:
        // Auto-notify patient glasses ready
        console.log(
          `🔔 Auto-trigger: Notify patient glasses ready ${patientId}`,
        );
        break;
    }
  }
}

export default {
  createWorkflowStep,
  getPatientWorkflow,
  createCompletePatientJourney,
  updateWorkflowStep,
};
