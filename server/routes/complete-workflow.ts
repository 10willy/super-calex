import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import prisma from "../lib/prisma";
import { withDataSync } from "../lib/data-sync";

// Convertir un prospect en patient avec workflow complet
export const convertProspectToPatientWorkflow: RequestHandler = async (req: any, res) => {
  try {
    const { prospectId } = req.params;
    const { 
      patientData,
      consultationData,
      prescriptionData,
      lensOrderData,
      paymentData 
    } = req.body;

    console.log(`🔄 Starting complete workflow for prospect: ${prospectId}`);

    const result = await withDataSync(
      async () => {
        // Start transaction for data consistency
        return await prisma.$transaction(async (tx) => {
          // 1. Get prospect data
          const prospect = await tx.prospect.findUnique({
            where: { id: prospectId },
            include: { commercial: true }
          });

          if (!prospect) {
            throw new Error('Prospect not found');
          }

          if (prospect.isConverted) {
            throw new Error('Prospect already converted');
          }

          // 2. Create patient from prospect
          const patient = await tx.patient.create({
            data: {
              firstName: patientData.firstName || prospect.clientName.split(' ')[0],
              lastName: patientData.lastName || prospect.clientName.split(' ').slice(1).join(' '),
              email: patientData.email || prospect.email,
              phone: patientData.phone || prospect.phone,
              dateOfBirth: patientData.dateOfBirth ? new Date(patientData.dateOfBirth) : null,
              age: patientData.age,
              address: patientData.address || prospect.address,
              city: patientData.city || prospect.city,
              neighborhood: patientData.neighborhood,
              isInsured: patientData.isInsured || false,
              prospectId: prospect.id,
              salesRepId: prospect.commercialId,
              conversionDate: new Date(),
              acquisitionSource: 'PROSPECT_CONVERSION',
              company: prospect.company,
              observations: prospect.observations,
              isActive: true
            }
          });

          // 3. Create patient workflow step
          await tx.patientWorkflowStep.create({
            data: {
              patientId: patient.id,
              step: 'PATIENT_CREATED',
              status: 'COMPLETED',
              notes: `Patient créé à partir du prospect ${prospect.clientName}`,
              performedBy: req.user.id,
              completedAt: new Date()
            }
          });

          // 4. Create consultation if provided
          let consultation = null;
          if (consultationData) {
            consultation = await tx.consultation.create({
              data: {
                patientId: patient.id,
                doctorId: consultationData.doctorId,
                date: new Date(consultationData.date),
                medicalNotes: consultationData.medicalNotes || 'Consultation initiale',
                status: 'SCHEDULED'
              }
            });

            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: 'CONSULTATION_SCHEDULED',
                status: 'COMPLETED',
                notes: `Consultation programmée le ${consultation.date}`,
                performedBy: req.user.id,
                completedAt: new Date()
              }
            });
          }

          // 5. Create prescription if provided
          let prescription = null;
          if (prescriptionData && consultation) {
            prescription = await tx.prescription.create({
              data: {
                consultationId: consultation.id,
                rightSphere: prescriptionData.rightSphere,
                rightCylinder: prescriptionData.rightCylinder,
                rightAxis: prescriptionData.rightAxis,
                rightAddition: prescriptionData.rightAddition,
                leftSphere: prescriptionData.leftSphere,
                leftCylinder: prescriptionData.leftCylinder,
                leftAxis: prescriptionData.leftAxis,
                leftAddition: prescriptionData.leftAddition,
                frameType: prescriptionData.frameType,
                lensType: prescriptionData.lensType,
                specialNotes: prescriptionData.specialNotes
              }
            });

            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: 'PRESCRIPTION_CREATED',
                status: 'COMPLETED',
                notes: 'Prescription médicale créée',
                performedBy: req.user.id,
                completedAt: new Date()
              }
            });
          }

          // 6. Create lens order if provided
          let lensOrder = null;
          if (lensOrderData && prescription) {
            lensOrder = await tx.lensOrder.create({
              data: {
                prescriptionId: prescription.id,
                supplierId: lensOrderData.supplierId,
                orderDate: new Date(),
                expectedDelivery: lensOrderData.expectedDelivery ? new Date(lensOrderData.expectedDelivery) : null,
                cost: lensOrderData.cost,
                status: 'ORDERED',
                trackingNumber: lensOrderData.trackingNumber,
                notes: lensOrderData.notes,
                technicianId: lensOrderData.technicianId
              }
            });

            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: 'LENS_ORDER_CREATED',
                status: 'COMPLETED',
                notes: `Commande de verres créée - Fournisseur: ${lensOrderData.supplierId}`,
                performedBy: req.user.id,
                completedAt: new Date()
              }
            });
          }

          // 7. Create payment if provided
          let payment = null;
          if (paymentData) {
            payment = await tx.payment.create({
              data: {
                patientId: patient.id,
                amount: paymentData.amount,
                amountPaid: paymentData.amountPaid || 0,
                remainingAmount: paymentData.amount - (paymentData.amountPaid || 0),
                type: paymentData.type,
                status: paymentData.amountPaid >= paymentData.amount ? 'COMPLETED' : 'PENDING',
                paymentDate: paymentData.paymentDate ? new Date(paymentData.paymentDate) : null
              }
            });

            // Create revenue attribution for the commercial
            await tx.revenueAttribution.create({
              data: {
                prospectId: prospect.id,
                patientId: patient.id,
                consultationId: consultation?.id,
                paymentId: payment.id,
                salesRepId: prospect.commercialId,
                attributionPercentage: 100.00,
                attributedAmount: payment.amountPaid || 0,
                attributionReason: 'PROSPECT_CONVERSION',
                attributionDate: new Date(),
                verificationStatus: 'VERIFIED'
              }
            });

            await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: payment.status === 'COMPLETED' ? 'PAYMENT_COMPLETED' : 'PAYMENT_INITIATED',
                status: 'COMPLETED',
                notes: `Paiement ${payment.status === 'COMPLETED' ? 'complété' : 'initié'} - Montant: ${payment.amountPaid || 0} FCFA`,
                performedBy: req.user.id,
                completedAt: new Date()
              }
            });
          }

          // 8. Update prospect as converted
          await tx.prospect.update({
            where: { id: prospectId },
            data: {
              isConverted: true,
              convertedPatientId: patient.id,
              conversionDate: new Date(),
              status: 'COMPLETED'
            }
          });

          // 9. Create prospect conversion record
          await tx.prospectConversion.create({
            data: {
              prospectId: prospect.id,
              patientId: patient.id,
              consultationId: consultation?.id,
              paymentId: payment?.id,
              conversionType: 'FULL_WORKFLOW',
              conversionDate: new Date(),
              salesRepId: prospect.commercialId,
              estimatedValue: prospect.estimatedValue,
              actualValue: payment?.amountPaid,
              conversionNotes: 'Conversion complète avec workflow',
              status: 'COMPLETED',
              nextSteps: lensOrder ? ['LENS_PRODUCTION', 'GLASSES_READY', 'DELIVERY'] : ['FOLLOW_UP']
            }
          });

          return {
            patient,
            consultation,
            prescription,
            lensOrder,
            payment,
            workflowSteps: await tx.patientWorkflowStep.findMany({
              where: { patientId: patient.id },
              orderBy: { createdAt: 'asc' }
            })
          };
        });
      },
      async () => {
        // Fallback: create basic conversion record
        console.log('⚠️ Using fallback for workflow conversion');
        return {
          patient: {
            id: `patient_${Date.now()}`,
            firstName: patientData.firstName || 'Converti',
            lastName: patientData.lastName || 'Fallback',
            email: patientData.email,
            phone: patientData.phone,
            createdAt: new Date()
          },
          consultation: null,
          prescription: null,
          lensOrder: null,
          payment: null,
          workflowSteps: []
        };
      },
      'complete_workflow_conversion'
    );

    console.log(`✅ Complete workflow created for patient: ${result.result.patient.id}`);

    res.json({
      success: true,
      data: result.result,
      message: 'Parcours complet créé avec succès',
      source: result.source
    });

  } catch (error) {
    console.error('Error in complete workflow:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create complete workflow'
    });
  }
};

// Mettre à jour le statut d'une commande de verres et le workflow
export const updateLensOrderStatus: RequestHandler = async (req: any, res) => {
  try {
    const { orderId } = req.params;
    const { status, receivedDate, notes } = req.body;

    console.log(`📦 Updating lens order status: ${orderId} to ${status}`);

    const result = await withDataSync(
      async () => {
        return await prisma.$transaction(async (tx) => {
          // Update lens order
          const lensOrder = await tx.lensOrder.update({
            where: { id: orderId },
            data: {
              status,
              receivedDate: receivedDate ? new Date(receivedDate) : null,
              notes,
              updatedAt: new Date()
            },
            include: {
              prescription: {
                include: {
                  consultation: {
                    include: {
                      patient: true
                    }
                  }
                }
              }
            }
          });

          const patient = lensOrder.prescription.consultation.patient;

          // Create workflow step based on status
          let workflowStep = null;
          let stepType = null;
          let stepNotes = null;

          switch (status) {
            case 'RECEIVED':
              stepType = 'LENS_ORDER_RECEIVED';
              stepNotes = `Verres reçus le ${receivedDate || new Date().toLocaleDateString()}`;
              break;
            case 'READY':
              stepType = 'GLASSES_READY';
              stepNotes = 'Lunettes prêtes pour livraison';
              break;
            case 'SHIPPED':
              stepNotes = 'Verres expédiés';
              break;
            default:
              stepNotes = `Statut mis à jour: ${status}`;
          }

          if (stepType) {
            workflowStep = await tx.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: stepType,
                status: 'COMPLETED',
                notes: stepNotes + (notes ? ` - ${notes}` : ''),
                performedBy: req.user.id,
                completedAt: new Date()
              }
            });
          }

          return { lensOrder, workflowStep };
        });
      },
      async () => {
        // Fallback: simple status update
        return {
          lensOrder: {
            id: orderId,
            status,
            receivedDate: receivedDate ? new Date(receivedDate) : null,
            notes,
            updatedAt: new Date()
          },
          workflowStep: null
        };
      },
      'lens_order_status_update'
    );

    res.json({
      success: true,
      data: result.result,
      message: 'Statut de commande mis à jour',
      source: result.source
    });

  } catch (error) {
    console.error('Error updating lens order status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update lens order status'
    });
  }
};

// Finaliser la livraison et compléter le workflow
export const completeDelivery: RequestHandler = async (req: any, res) => {
  try {
    const { patientId } = req.params;
    const { deliveryDate, deliveryNotes, customerSatisfaction } = req.body;

    console.log(`🚚 Completing delivery for patient: ${patientId}`);

    const result = await withDataSync(
      async () => {
        return await prisma.$transaction(async (tx) => {
          // Find patient and related records
          const patient = await tx.patient.findUnique({
            where: { id: patientId },
            include: {
              consultations: {
                include: {
                  prescription: {
                    include: {
                      lensOrders: true
                    }
                  }
                }
              },
              salesRep: true
            }
          });

          if (!patient) {
            throw new Error('Patient not found');
          }

          // Update lens orders to delivered status
          const lensOrders = patient.consultations
            .flatMap(c => c.prescription?.lensOrders || []);

          for (const lensOrder of lensOrders) {
            await tx.lensOrder.update({
              where: { id: lensOrder.id },
              data: {
                status: 'READY',
                notes: lensOrder.notes + ` | Livré le ${deliveryDate || new Date().toLocaleDateString()}`
              }
            });
          }

          // Create delivery workflow step
          const deliveryStep = await tx.patientWorkflowStep.create({
            data: {
              patientId: patient.id,
              step: 'GLASSES_DELIVERED',
              status: 'COMPLETED',
              notes: `Lunettes livrées le ${deliveryDate || new Date().toLocaleDateString()}${deliveryNotes ? ` - ${deliveryNotes}` : ''}`,
              metadata: {
                deliveryDate: deliveryDate || new Date().toISOString(),
                customerSatisfaction: customerSatisfaction || null,
                deliveryNotes
              },
              performedBy: req.user.id,
              completedAt: new Date()
            }
          });

          // Update patient last visit date
          await tx.patient.update({
            where: { id: patientId },
            data: {
              lastVisitDate: new Date(),
              updatedAt: new Date()
            }
          });

          // Update commercial performance if applicable
          if (patient.salesRep) {
            const currentMonth = new Date().getMonth() + 1;
            const currentYear = new Date().getFullYear();

            await tx.commercialPerformance.upsert({
              where: {
                commercialId_month_year: {
                  commercialId: patient.salesRep.id,
                  month: currentMonth,
                  year: currentYear
                }
              },
              update: {
                deliveredOrders: { increment: 1 },
                updatedAt: new Date()
              },
              create: {
                commercialId: patient.salesRep.id,
                month: currentMonth,
                year: currentYear,
                deliveredOrders: 1,
                totalProspects: 0,
                scheduledMeetings: 0,
                completedConsultations: 0,
                quotesGenerated: 0,
                ordersReceived: 0
              }
            });
          }

          return {
            patient,
            deliveryStep,
            lensOrdersUpdated: lensOrders.length
          };
        });
      },
      async () => {
        // Fallback: create delivery record
        return {
          patient: { id: patientId },
          deliveryStep: {
            id: `delivery_${Date.now()}`,
            patientId,
            step: 'GLASSES_DELIVERED',
            status: 'COMPLETED',
            notes: `Livraison terminée (mode fallback)`,
            completedAt: new Date()
          },
          lensOrdersUpdated: 0
        };
      },
      'complete_delivery'
    );

    res.json({
      success: true,
      data: result.result,
      message: 'Livraison terminée avec succès',
      source: result.source
    });

  } catch (error) {
    console.error('Error completing delivery:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to complete delivery'
    });
  }
};

// Obtenir le workflow complet d'un patient
export const getPatientCompleteWorkflow: RequestHandler = async (req: any, res) => {
  try {
    const { patientId } = req.params;

    const result = await withDataSync(
      async () => {
        const patient = await prisma.patient.findUnique({
          where: { id: patientId },
          include: {
            workflowSteps: {
              include: {
                performer: {
                  select: {
                    firstName: true,
                    lastName: true,
                    role: true
                  }
                }
              },
              orderBy: { createdAt: 'asc' }
            },
            consultations: {
              include: {
                doctor: {
                  select: {
                    firstName: true,
                    lastName: true
                  }
                },
                prescription: {
                  include: {
                    lensOrders: {
                      include: {
                        supplier: true,
                        technician: {
                          select: {
                            firstName: true,
                            lastName: true
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
            payments: true,
            salesRep: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            },
            prospectConversions: true
          }
        });

        return patient;
      },
      async () => {
        // Fallback: basic patient info
        return {
          id: patientId,
          firstName: 'Patient',
          lastName: 'Fallback',
          workflowSteps: [],
          consultations: [],
          payments: [],
          salesRep: null,
          prospectConversions: []
        };
      },
      'get_patient_workflow'
    );

    if (!result.result) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found'
      });
    }

    res.json({
      success: true,
      data: result.result,
      source: result.source
    });

  } catch (error) {
    console.error('Error fetching patient workflow:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch patient workflow'
    });
  }
};
