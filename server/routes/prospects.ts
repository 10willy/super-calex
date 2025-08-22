import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { ApiResponse, Prospect, ProspectConversion } from "@shared/api";

// Get all prospects with conversion status
export const getProspects: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const status = req.query.status as string;
    const salesRepId = req.query.salesRepId as string;

    const skip = (page - 1) * limit;
    
    const where: Prisma.ProspectWhereInput = {};

    // Add search filter
    if (search) {
      where.OR = [
        { clientName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Add status filter
    if (status) {
      where.status = status as any;
    }

    // Add sales rep filter
    if (salesRepId) {
      where.commercialId = salesRepId;
    }

    const [prospects, total] = await Promise.all([
      prisma.prospect.findMany({
        where,
        skip,
        take: limit,
        include: {
          commercial: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          conversion: {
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
          salesActivities: {
            orderBy: { completedDate: 'desc' },
            take: 3
          },
          revenueAttributions: {
            include: {
              payment: {
                select: {
                  amount: true,
                  status: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.prospect.count({ where })
    ]);

    const response: ApiResponse<typeof prospects> = {
      success: true,
      data: prospects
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
    console.error('Error fetching prospects:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prospects'
    });
  }
};

// Get single prospect with full details
export const getProspect: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const prospect = await prisma.prospect.findUnique({
      where: { id },
      include: {
        commercial: true,
        salesActivities: {
          orderBy: { completedDate: 'desc' }
        },
        conversion: {
          include: {
            patient: true,
            consultation: true,
            payment: true
          }
        },
        revenueAttributions: {
          include: {
            payment: true,
            salesActivity: true
          }
        }
      }
    });

    if (!prospect) {
      return res.status(404).json({
        success: false,
        error: 'Prospect not found'
      });
    }

    const response: ApiResponse<typeof prospect> = {
      success: true,
      data: prospect
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching prospect:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prospect'
    });
  }
};

// Create new prospect
export const createProspect: RequestHandler = async (req, res) => {
  try {
    const {
      clientName,
      commercialId,
      company,
      insurance,
      appointmentDate,
      phone,
      email,
      address,
      city,
      observations,
      estimatedValue
    } = req.body;

    const prospect = await prisma.prospect.create({
      data: {
        clientName,
        commercialId,
        company,
        insurance,
        appointmentDate: new Date(appointmentDate),
        phone,
        email,
        address,
        city,
        observations,
        estimatedValue: estimatedValue ? parseFloat(estimatedValue) : null,
        status: 'SCHEDULED'
      },
      include: {
        commercial: true
      }
    });

    const response: ApiResponse<typeof prospect> = {
      success: true,
      data: prospect,
      message: 'Prospect created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating prospect:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create prospect'
    });
  }
};

// Update prospect
export const updateProspect: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert appointmentDate to Date if provided
    if (updateData.appointmentDate) {
      updateData.appointmentDate = new Date(updateData.appointmentDate);
    }

    // Convert estimatedValue to Decimal if provided
    if (updateData.estimatedValue) {
      updateData.estimatedValue = parseFloat(updateData.estimatedValue);
    }

    const prospect = await prisma.prospect.update({
      where: { id },
      data: updateData,
      include: {
        commercial: true,
        conversion: true
      }
    });

    const response: ApiResponse<typeof prospect> = {
      success: true,
      data: prospect,
      message: 'Prospect updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating prospect:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Prospect not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update prospect'
    });
  }
};

// Convert prospect to patient
export const convertProspectToPatient: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { conversionType = 'DIRECT_PATIENT', conversionNotes } = req.body;

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Get the prospect
      const prospect = await tx.prospect.findUnique({
        where: { id },
        include: { commercial: true }
      });

      if (!prospect) {
        throw new Error('Prospect not found');
      }

      if (prospect.isConverted) {
        throw new Error('Prospect already converted');
      }

      // Parse name
      const nameParts = prospect.clientName.trim().split(' ');
      const firstName = nameParts[0] || 'Unknown';
      const lastName = nameParts.slice(1).join(' ') || 'Unknown';

      // Create patient
      const patient = await tx.patient.create({
        data: {
          firstName,
          lastName,
          email: prospect.email,
          phone: prospect.phone,
          address: prospect.address,
          city: prospect.city || 'Unknown',
          company: prospect.company,
          observations: prospect.observations,
          prospectId: prospect.id,
          salesRepId: prospect.commercialId,
          conversionDate: new Date(),
          acquisitionSource: 'PROSPECT_CONVERSION',
          isInsured: !!prospect.insurance,
          isActive: true
        }
      });

      // Create insurance info if needed
      if (prospect.insurance) {
        await tx.insuranceInfo.create({
          data: {
            patientId: patient.id,
            company: prospect.insurance,
            employerCompany: null, // Will be updated later if needed
            membershipNumber: 'TBD',
            principalInsuredName: `${firstName} ${lastName}`
          }
        });
      }

      // Create conversion record
      const conversion = await tx.prospectConversion.create({
        data: {
          prospectId: prospect.id,
          patientId: patient.id,
          conversionType: conversionType as any,
          conversionDate: new Date(),
          salesRepId: prospect.commercialId,
          estimatedValue: prospect.estimatedValue,
          conversionNotes: conversionNotes || `Converted to patient from prospect system`,
          status: 'COMPLETED'
        }
      });

      // Update prospect
      await tx.prospect.update({
        where: { id },
        data: {
          isConverted: true,
          convertedPatientId: patient.id,
          conversionDate: new Date(),
          status: 'COMPLETED'
        }
      });

      return { patient, conversion, prospect };
    });

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
      message: 'Prospect converted to patient successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error converting prospect:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to convert prospect'
    });
  }
};

// Get prospect conversion statistics
export const getProspectStats: RequestHandler = async (req, res) => {
  try {
    const salesRepId = req.query.salesRepId as string;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    const where: Prisma.ProspectWhereInput = {};
    
    if (salesRepId) {
      where.commercialId = salesRepId;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [
      totalProspects,
      convertedProspects,
      scheduledProspects,
      completedProspects,
      cancelledProspects,
      totalEstimatedValue,
      totalActualValue
    ] = await Promise.all([
      prisma.prospect.count({ where }),
      prisma.prospect.count({ 
        where: { ...where, isConverted: true } 
      }),
      prisma.prospect.count({ 
        where: { ...where, status: 'SCHEDULED' } 
      }),
      prisma.prospect.count({ 
        where: { ...where, status: 'COMPLETED' } 
      }),
      prisma.prospect.count({ 
        where: { ...where, status: 'CANCELLED' } 
      }),
      prisma.prospect.aggregate({
        where,
        _sum: { estimatedValue: true }
      }),
      prisma.prospectConversion.aggregate({
        where: {
          prospect: where
        },
        _sum: { actualValue: true }
      })
    ]);

    const conversionRate = totalProspects > 0 ? 
      (convertedProspects / totalProspects) * 100 : 0;

    const stats = {
      totalProspects,
      convertedProspects,
      scheduledProspects,
      completedProspects,
      cancelledProspects,
      conversionRate: Math.round(conversionRate * 100) / 100,
      totalEstimatedValue: totalEstimatedValue._sum.estimatedValue || 0,
      totalActualValue: totalActualValue._sum.actualValue || 0
    };

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching prospect stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prospect statistics'
    });
  }
};

// Delete prospect (admin only)
export const deleteProspect: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if prospect is converted
    const prospect = await prisma.prospect.findUnique({
      where: { id },
      select: { isConverted: true, convertedPatientId: true }
    });

    if (!prospect) {
      return res.status(404).json({
        success: false,
        error: 'Prospect not found'
      });
    }

    if (prospect.isConverted) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete converted prospect. Delete the associated patient record first.'
      });
    }

    await prisma.prospect.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Prospect deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting prospect:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete prospect'
    });
  }
};
