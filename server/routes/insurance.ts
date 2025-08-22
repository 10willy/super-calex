import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { ApiResponse, InsuranceClaim } from "@shared/api";

// Get all insurance claims
export const getInsuranceClaims: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const status = req.query.status as string;

    const skip = (page - 1) * limit;
    
    const where: Prisma.InsuranceClaimWhereInput = {};

    // Add search filter
    if (search) {
      where.OR = [
        { 
          patient: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search } }
            ]
          }
        },
        { approvalNumber: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Add status filter
    if (status) {
      where.status = status as any;
    }

    const [claims, total] = await Promise.all([
      prisma.insuranceClaim.findMany({
        where,
        skip,
        take: limit,
        include: {
          patient: {
            include: {
              insuranceInfo: true
            }
          },
          consultation: {
            include: {
              doctor: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true
                }
              },
              prescription: true,
              exams: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.insuranceClaim.count({ where })
    ]);

    const response: ApiResponse<typeof claims> = {
      success: true,
      data: claims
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
    console.error('Error fetching insurance claims:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch insurance claims'
    });
  }
};

// Get single insurance claim
export const getInsuranceClaim: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const claim = await prisma.insuranceClaim.findUnique({
      where: { id },
      include: {
        patient: {
          include: {
            insuranceInfo: true
          }
        },
        consultation: {
          include: {
            doctor: true,
            prescription: true,
            exams: true
          }
        }
      }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        error: 'Insurance claim not found'
      });
    }

    const response: ApiResponse<typeof claim> = {
      success: true,
      data: claim
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching insurance claim:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch insurance claim'
    });
  }
};

// Create new insurance claim
export const createInsuranceClaim: RequestHandler = async (req, res) => {
  try {
    const {
      patientId,
      consultationId,
      coverageAmount,
      notes
    } = req.body;

    // Validate required fields
    if (!patientId || !consultationId) {
      return res.status(400).json({
        success: false,
        error: 'Patient ID and Consultation ID are required'
      });
    }

    // Check if patient exists and is insured
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      include: { insuranceInfo: true }
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found'
      });
    }

    if (!patient.isInsured || !patient.insuranceInfo) {
      return res.status(400).json({
        success: false,
        error: 'Patient is not insured or insurance information is missing'
      });
    }

    // Check if consultation exists
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: { prescription: true, exams: true }
    });

    if (!consultation) {
      return res.status(404).json({
        success: false,
        error: 'Consultation not found'
      });
    }

    // Generate proforma URL placeholder
    const proformaUrl = `/proformas/claim-${Date.now()}.pdf`;

    const claim = await prisma.insuranceClaim.create({
      data: {
        patientId,
        consultationId,
        proformaUrl,
        coverageAmount: coverageAmount ? parseFloat(coverageAmount) : null,
        notes,
        status: 'SUBMITTED'
      },
      include: {
        patient: {
          include: { insuranceInfo: true }
        },
        consultation: {
          include: {
            doctor: true,
            prescription: true,
            exams: true
          }
        }
      }
    });

    const response: ApiResponse<typeof claim> = {
      success: true,
      data: claim,
      message: 'Insurance claim created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating insurance claim:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create insurance claim'
    });
  }
};

// Update insurance claim
export const updateInsuranceClaim: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert numeric fields
    if (updateData.coverageAmount) {
      updateData.coverageAmount = parseFloat(updateData.coverageAmount);
    }

    // Set processed date when status changes to approved/rejected
    if (updateData.status === 'APPROVED' || updateData.status === 'REJECTED') {
      updateData.processedDate = new Date();
    }

    const claim = await prisma.insuranceClaim.update({
      where: { id },
      data: updateData,
      include: {
        patient: {
          include: { insuranceInfo: true }
        },
        consultation: {
          include: {
            doctor: true,
            prescription: true,
            exams: true
          }
        }
      }
    });

    const response: ApiResponse<typeof claim> = {
      success: true,
      data: claim,
      message: 'Insurance claim updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating insurance claim:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Insurance claim not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update insurance claim'
    });
  }
};

// Delete insurance claim
export const deleteInsuranceClaim: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.insuranceClaim.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Insurance claim deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting insurance claim:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Insurance claim not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to delete insurance claim'
    });
  }
};

// Get insurance statistics
export const getInsuranceStats: RequestHandler = async (req, res) => {
  try {
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    const where: Prisma.InsuranceClaimWhereInput = {};
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [
      totalClaims,
      submittedClaims,
      approvedClaims,
      rejectedClaims,
      processingClaims,
      totalCoverageAmount,
      approvedCoverageAmount
    ] = await Promise.all([
      prisma.insuranceClaim.count({ where }),
      prisma.insuranceClaim.count({ 
        where: { ...where, status: 'SUBMITTED' } 
      }),
      prisma.insuranceClaim.count({ 
        where: { ...where, status: 'APPROVED' } 
      }),
      prisma.insuranceClaim.count({ 
        where: { ...where, status: 'REJECTED' } 
      }),
      prisma.insuranceClaim.count({ 
        where: { ...where, status: 'PROCESSING' } 
      }),
      prisma.insuranceClaim.aggregate({
        where,
        _sum: { coverageAmount: true }
      }),
      prisma.insuranceClaim.aggregate({
        where: { ...where, status: 'APPROVED' },
        _sum: { coverageAmount: true }
      })
    ]);

    const approvalRate = totalClaims > 0 ? 
      (approvedClaims / totalClaims) * 100 : 0;

    const stats = {
      totalClaims,
      submittedClaims,
      approvedClaims,
      rejectedClaims,
      processingClaims,
      approvalRate: Math.round(approvalRate * 100) / 100,
      totalCoverageAmount: totalCoverageAmount._sum.coverageAmount || 0,
      approvedCoverageAmount: approvedCoverageAmount._sum.coverageAmount || 0
    };

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching insurance stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch insurance statistics'
    });
  }
};
