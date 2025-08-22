import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { ApiResponse, Exam } from "@shared/api";

// Get all exams
export const getExams: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const status = req.query.status as string;
    const type = req.query.type as string;

    const skip = (page - 1) * limit;
    
    const where: Prisma.ExamWhereInput = {};

    // Add search filter
    if (search) {
      where.OR = [
        { type: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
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
        }
      ];
    }

    // Add status filter
    if (status) {
      where.status = status as any;
    }

    // Add type filter
    if (type) {
      where.type = { contains: type, mode: 'insensitive' };
    }

    const [exams, total] = await Promise.all([
      prisma.exam.findMany({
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
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.exam.count({ where })
    ]);

    const response: ApiResponse<typeof exams> = {
      success: true,
      data: exams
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
    console.error('Error fetching exams:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch exams'
    });
  }
};

// Get single exam
export const getExam: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const exam = await prisma.exam.findUnique({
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
            prescription: true
          }
        }
      }
    });

    if (!exam) {
      return res.status(404).json({
        success: false,
        error: 'Exam not found'
      });
    }

    const response: ApiResponse<typeof exam> = {
      success: true,
      data: exam
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching exam:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch exam'
    });
  }
};

// Create new exam
export const createExam: RequestHandler = async (req, res) => {
  try {
    const {
      consultationId,
      type,
      description,
      cost
    } = req.body;

    // Validate required fields
    if (!consultationId || !type || !description || !cost) {
      return res.status(400).json({
        success: false,
        error: 'Consultation ID, type, description, and cost are required'
      });
    }

    // Check if consultation exists
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: {
        patient: true,
        doctor: true
      }
    });

    if (!consultation) {
      return res.status(404).json({
        success: false,
        error: 'Consultation not found'
      });
    }

    const exam = await prisma.exam.create({
      data: {
        consultationId,
        type,
        description,
        cost: parseFloat(cost),
        status: 'ORDERED'
      },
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

    const response: ApiResponse<typeof exam> = {
      success: true,
      data: exam,
      message: 'Exam created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating exam:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create exam'
    });
  }
};

// Update exam
export const updateExam: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert cost to number if provided
    if (updateData.cost) {
      updateData.cost = parseFloat(updateData.cost);
    }

    const exam = await prisma.exam.update({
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
                phone: true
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

    const response: ApiResponse<typeof exam> = {
      success: true,
      data: exam,
      message: 'Exam updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating exam:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Exam not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update exam'
    });
  }
};

// Delete exam
export const deleteExam: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if exam is already paid
    const exam = await prisma.exam.findUnique({
      where: { id },
      select: { status: true }
    });

    if (!exam) {
      return res.status(404).json({
        success: false,
        error: 'Exam not found'
      });
    }

    if (exam.status === 'PAID') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete exam that has been paid'
      });
    }

    await prisma.exam.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Exam deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting exam:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Exam not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to delete exam'
    });
  }
};

// Get exams by consultation
export const getExamsByConsultation: RequestHandler = async (req, res) => {
  try {
    const { consultationId } = req.params;

    const exams = await prisma.exam.findMany({
      where: { consultationId },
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
      },
      orderBy: { createdAt: 'desc' }
    });

    const response: ApiResponse<typeof exams> = {
      success: true,
      data: exams
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching exams by consultation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch exams by consultation'
    });
  }
};

// Update exam status
export const updateExamStatus: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required'
      });
    }

    const validStatuses = ['ORDERED', 'COMPLETED', 'PAID'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be one of: ORDERED, COMPLETED, PAID'
      });
    }

    const exam = await prisma.exam.update({
      where: { id },
      data: { status: status as any },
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

    const response: ApiResponse<typeof exam> = {
      success: true,
      data: exam,
      message: 'Exam status updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating exam status:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Exam not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update exam status'
    });
  }
};

// Get exam statistics
export const getExamStats: RequestHandler = async (req, res) => {
  try {
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    const where: Prisma.ExamWhereInput = {};
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [
      totalExams,
      orderedExams,
      completedExams,
      paidExams,
      totalRevenue,
      examTypeStats,
      averageExamCost
    ] = await Promise.all([
      prisma.exam.count({ where }),
      prisma.exam.count({ where: { ...where, status: 'ORDERED' } }),
      prisma.exam.count({ where: { ...where, status: 'COMPLETED' } }),
      prisma.exam.count({ where: { ...where, status: 'PAID' } }),
      prisma.exam.aggregate({
        where: { ...where, status: 'PAID' },
        _sum: { cost: true }
      }),
      prisma.exam.groupBy({
        by: ['type'],
        where,
        _count: { type: true },
        _sum: { cost: true },
        orderBy: { _count: { type: 'desc' } }
      }),
      prisma.exam.aggregate({
        where,
        _avg: { cost: true }
      })
    ]);

    const completionRate = totalExams > 0 ? 
      (completedExams / totalExams) * 100 : 0;

    const paymentRate = totalExams > 0 ? 
      (paidExams / totalExams) * 100 : 0;

    const stats = {
      totalExams,
      examsByStatus: {
        ordered: orderedExams,
        completed: completedExams,
        paid: paidExams
      },
      totalRevenue: totalRevenue._sum.cost || 0,
      averageExamCost: averageExamCost._avg.cost || 0,
      completionRate: Math.round(completionRate * 100) / 100,
      paymentRate: Math.round(paymentRate * 100) / 100,
      popularExamTypes: examTypeStats.map(stat => ({
        type: stat.type,
        count: stat._count.type,
        totalRevenue: stat._sum.cost || 0
      }))
    };

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching exam stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch exam statistics'
    });
  }
};

// Get pending exams (ordered but not completed)
export const getPendingExams: RequestHandler = async (req, res) => {
  try {
    const exams = await prisma.exam.findMany({
      where: { status: 'ORDERED' },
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
      },
      orderBy: { createdAt: 'asc' }
    });

    const response: ApiResponse<typeof exams> = {
      success: true,
      data: exams
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching pending exams:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending exams'
    });
  }
};

// Get exam types (distinct list)
export const getExamTypes: RequestHandler = async (req, res) => {
  try {
    const examTypes = await prisma.exam.findMany({
      select: { type: true },
      distinct: ['type'],
      orderBy: { type: 'asc' }
    });

    const types = examTypes.map(exam => exam.type).filter(Boolean);

    const response: ApiResponse<string[]> = {
      success: true,
      data: types
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching exam types:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch exam types'
    });
  }
};
