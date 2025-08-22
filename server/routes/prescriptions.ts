import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { ApiResponse, Prescription } from "@shared/api";

// Get all prescriptions
export const getPrescriptions: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const doctorId = req.query.doctorId as string;

    // Try database first, fallback to mock data if unavailable
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PrescriptionWhereInput = {};

      // Add search filter
      if (search) {
        where.OR = [
          {
            consultation: {
              patient: {
                OR: [
                  { firstName: { contains: search, mode: 'insensitive' } },
                  { lastName: { contains: search, mode: 'insensitive' } },
                  { phone: { contains: search } }
                ]
              }
            }
          },
          { frameType: { contains: search, mode: 'insensitive' } },
          { lensType: { contains: search, mode: 'insensitive' } }
        ];
      }

      // Add doctor filter
      if (doctorId) {
        where.consultation = {
          doctorId: doctorId
        };
      }

      const [prescriptions, total] = await Promise.all([
        prisma.prescription.findMany({
          where,
          skip,
          take: limit,
          include: {
            consultation: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    phone: true,
                    age: true
                  }
                },
                doctor: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              }
            },
            lensOrders: {
              include: {
                supplier: {
                  select: {
                    id: true,
                    name: true
                  }
                }
              },
              orderBy: { orderDate: 'desc' }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.prescription.count({ where })
      ]);

      const response: ApiResponse<typeof prescriptions> = {
        success: true,
        data: prescriptions
      };

      res.json({
        ...response,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });

    } catch (dbError) {
      console.warn('Database not available, using fallback data for prescriptions');

      // Import mock data
      const { mockDatabase } = await import('../lib/database');

      // Create mock prescriptions with full patient and doctor data
      const mockPrescriptions = mockDatabase.prescriptions.map(prescription => {
        // Find the consultation for this prescription
        const consultation = mockDatabase.consultations.find(c => c.id === prescription.consultationId);
        if (!consultation) return null;

        // Find the patient and doctor
        const patient = mockDatabase.patients.find(p => p.id === consultation.patientId);
        const doctor = mockDatabase.users.find(u => u.id === consultation.doctorId);

        if (!patient || !doctor) return null;

        // Find any lens orders for this prescription
        const lensOrders = mockDatabase.lensOrders.filter(order => order.prescriptionId === prescription.id);

        return {
          ...prescription,
          rightSphere: prescription.rightEye?.sphere || 0,
          rightCylinder: prescription.rightEye?.cylinder || 0,
          rightAxis: prescription.rightEye?.axis || 0,
          rightAddition: prescription.rightEye?.addition || 0,
          rightPrism: 0,
          rightBase: '',
          leftSphere: prescription.leftEye?.sphere || 0,
          leftCylinder: prescription.leftEye?.cylinder || 0,
          leftAxis: prescription.leftEye?.axis || 0,
          leftAddition: prescription.leftEye?.addition || 0,
          leftPrism: 0,
          leftBase: '',
          consultation: {
            ...consultation,
            patient: {
              id: patient.id,
              firstName: patient.firstName,
              lastName: patient.lastName,
              phone: patient.phone,
              age: patient.age || null
            },
            doctor: {
              id: doctor.id,
              firstName: doctor.firstName,
              lastName: doctor.lastName
            }
          },
          lensOrders: lensOrders.map(order => ({
            ...order,
            supplier: mockDatabase.suppliers.find(s => s.id === order.supplierId) || null
          }))
        };
      }).filter(Boolean);

      // Apply search filter if needed
      let filteredPrescriptions = mockPrescriptions;
      if (search) {
        const searchLower = search.toLowerCase();
        filteredPrescriptions = mockPrescriptions.filter(prescription => {
          const patient = prescription.consultation.patient;
          const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase();
          const frameType = prescription.frameType?.toLowerCase() || '';
          const lensType = prescription.lensType?.toLowerCase() || '';

          return fullName.includes(searchLower) ||
                 patient.phone?.includes(search) ||
                 frameType.includes(searchLower) ||
                 lensType.includes(searchLower);
        });
      }

      // Apply doctor filter if needed
      if (doctorId) {
        filteredPrescriptions = filteredPrescriptions.filter(prescription =>
          prescription.consultation.doctorId === doctorId
        );
      }

      // Apply pagination
      const total = filteredPrescriptions.length;
      const skip = (page - 1) * limit;
      const paginatedPrescriptions = filteredPrescriptions.slice(skip, skip + limit);

      const response: ApiResponse<typeof paginatedPrescriptions> = {
        success: true,
        data: paginatedPrescriptions
      };

      res.json({
        ...response,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    }

  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prescriptions'
    });
  }
};

// Get single prescription
export const getPrescription: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const prescription = await prisma.prescription.findUnique({
      where: { id },
      include: {
        consultation: {
          include: {
            patient: {
              include: {
                insuranceInfo: true
              }
            },
            doctor: true,
            exams: true
          }
        },
        lensOrders: {
          include: {
            supplier: true,
            technician: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { orderDate: 'desc' }
        }
      }
    });

    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    const response: ApiResponse<typeof prescription> = {
      success: true,
      data: prescription
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching prescription:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prescription'
    });
  }
};

// Create new prescription
export const createPrescription: RequestHandler = async (req, res) => {
  try {
    const {
      consultationId,
      rightSphere,
      rightCylinder,
      rightAxis,
      rightAddition,
      rightPrism,
      rightBase,
      leftSphere,
      leftCylinder,
      leftAxis,
      leftAddition,
      leftPrism,
      leftBase,
      frameType,
      lensType,
      specialNotes
    } = req.body;

    // Validate required fields
    if (!consultationId) {
      return res.status(400).json({
        success: false,
        error: 'Consultation ID is required'
      });
    }

    // Check if consultation exists
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: {
        patient: true,
        prescription: true
      }
    });

    if (!consultation) {
      return res.status(404).json({
        success: false,
        error: 'Consultation not found'
      });
    }

    // Check if prescription already exists for this consultation
    if (consultation.prescription) {
      return res.status(400).json({
        success: false,
        error: 'Prescription already exists for this consultation'
      });
    }

    // Convert string numbers to Decimal
    const convertToDecimal = (value: any) => {
      if (value === null || value === undefined || value === '') return null;
      return parseFloat(value);
    };

    const prescription = await prisma.prescription.create({
      data: {
        consultationId,
        rightSphere: convertToDecimal(rightSphere),
        rightCylinder: convertToDecimal(rightCylinder),
        rightAxis: rightAxis ? parseInt(rightAxis) : null,
        rightAddition: convertToDecimal(rightAddition),
        rightPrism: convertToDecimal(rightPrism),
        rightBase,
        leftSphere: convertToDecimal(leftSphere),
        leftCylinder: convertToDecimal(leftCylinder),
        leftAxis: leftAxis ? parseInt(leftAxis) : null,
        leftAddition: convertToDecimal(leftAddition),
        leftPrism: convertToDecimal(leftPrism),
        leftBase,
        frameType,
        lensType,
        specialNotes
      },
      include: {
        consultation: {
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                age: true
              }
            },
            doctor: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    const response: ApiResponse<typeof prescription> = {
      success: true,
      data: prescription,
      message: 'Prescription created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating prescription:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create prescription'
    });
  }
};

// Update prescription
export const updatePrescription: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert string numbers to Decimal for numeric fields
    const convertToDecimal = (value: any) => {
      if (value === null || value === undefined || value === '') return null;
      return parseFloat(value);
    };

    // Process numeric fields
    if (updateData.rightSphere !== undefined) {
      updateData.rightSphere = convertToDecimal(updateData.rightSphere);
    }
    if (updateData.rightCylinder !== undefined) {
      updateData.rightCylinder = convertToDecimal(updateData.rightCylinder);
    }
    if (updateData.rightAxis !== undefined) {
      updateData.rightAxis = updateData.rightAxis ? parseInt(updateData.rightAxis) : null;
    }
    if (updateData.rightAddition !== undefined) {
      updateData.rightAddition = convertToDecimal(updateData.rightAddition);
    }
    if (updateData.rightPrism !== undefined) {
      updateData.rightPrism = convertToDecimal(updateData.rightPrism);
    }
    if (updateData.leftSphere !== undefined) {
      updateData.leftSphere = convertToDecimal(updateData.leftSphere);
    }
    if (updateData.leftCylinder !== undefined) {
      updateData.leftCylinder = convertToDecimal(updateData.leftCylinder);
    }
    if (updateData.leftAxis !== undefined) {
      updateData.leftAxis = updateData.leftAxis ? parseInt(updateData.leftAxis) : null;
    }
    if (updateData.leftAddition !== undefined) {
      updateData.leftAddition = convertToDecimal(updateData.leftAddition);
    }
    if (updateData.leftPrism !== undefined) {
      updateData.leftPrism = convertToDecimal(updateData.leftPrism);
    }

    const prescription = await prisma.prescription.update({
      where: { id },
      data: updateData,
      include: {
        consultation: {
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                age: true
              }
            },
            doctor: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          }
        },
        lensOrders: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    const response: ApiResponse<typeof prescription> = {
      success: true,
      data: prescription,
      message: 'Prescription updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating prescription:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update prescription'
    });
  }
};

// Delete prescription
export const deletePrescription: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if prescription has associated lens orders
    const orderCount = await prisma.lensOrder.count({
      where: { prescriptionId: id }
    });

    if (orderCount > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete prescription with existing lens orders'
      });
    }

    await prisma.prescription.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Prescription deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting prescription:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to delete prescription'
    });
  }
};

// Get prescription by consultation ID
export const getPrescriptionByConsultation: RequestHandler = async (req, res) => {
  try {
    const { consultationId } = req.params;

    const prescription = await prisma.prescription.findUnique({
      where: { consultationId },
      include: {
        consultation: {
          include: {
            patient: {
              include: {
                insuranceInfo: true
              }
            },
            doctor: true,
            exams: true
          }
        },
        lensOrders: {
          include: {
            supplier: true,
            technician: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { orderDate: 'desc' }
        }
      }
    });

    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'No prescription found for this consultation'
      });
    }

    const response: ApiResponse<typeof prescription> = {
      success: true,
      data: prescription
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching prescription by consultation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prescription'
    });
  }
};

// Get prescription statistics
export const getPrescriptionStats: RequestHandler = async (req, res) => {
  try {
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const doctorId = req.query.doctorId as string;

    const where: Prisma.PrescriptionWhereInput = {};
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (doctorId) {
      where.consultation = {
        doctorId: doctorId
      };
    }

    const [
      totalPrescriptions,
      prescriptionsWithOrders,
      frameTypeStats,
      lensTypeStats
    ] = await Promise.all([
      prisma.prescription.count({ where }),
      prisma.prescription.count({
        where: {
          ...where,
          lensOrders: {
            some: {}
          }
        }
      }),
      prisma.prescription.groupBy({
        by: ['frameType'],
        where: {
          ...where,
          frameType: { not: null }
        },
        _count: { frameType: true },
        orderBy: { _count: { frameType: 'desc' } }
      }),
      prisma.prescription.groupBy({
        by: ['lensType'],
        where: {
          ...where,
          lensType: { not: null }
        },
        _count: { lensType: true },
        orderBy: { _count: { lensType: 'desc' } }
      })
    ]);

    const orderRate = totalPrescriptions > 0 ? 
      (prescriptionsWithOrders / totalPrescriptions) * 100 : 0;

    const stats = {
      totalPrescriptions,
      prescriptionsWithOrders,
      orderRate: Math.round(orderRate * 100) / 100,
      popularFrameTypes: frameTypeStats.map(stat => ({
        type: stat.frameType,
        count: stat._count.frameType
      })),
      popularLensTypes: lensTypeStats.map(stat => ({
        type: stat.lensType,
        count: stat._count.lensType
      }))
    };

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching prescription stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prescription statistics'
    });
  }
};

// Get prescriptions by doctor
export const getPrescriptionsByDoctor: RequestHandler = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PrescriptionWhereInput = {
      consultation: {
        doctorId: doctorId
      }
    };

    const [prescriptions, total] = await Promise.all([
      prisma.prescription.findMany({
        where,
        skip,
        take: limit,
        include: {
          consultation: {
            include: {
              patient: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true
                }
              }
            }
          },
          lensOrders: {
            select: {
              id: true,
              status: true,
              supplier: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.prescription.count({ where })
    ]);

    const response: ApiResponse<typeof prescriptions> = {
      success: true,
      data: prescriptions
    };

    res.json({
      ...response,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching prescriptions by doctor:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prescriptions by doctor'
    });
  }
};
