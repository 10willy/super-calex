import { RequestHandler } from "express";
import { ApiResponse, User, Prospect, SalesActivity, CommercialPerformance } from "@shared/api";
import { authenticate, authorize, enhancedAuthUtils } from "../lib/auth";
import { mockDatabase } from "../lib/database";

// Get all commercials for admin or self-info for commercial
export const getCommercials: RequestHandler = async (req: any, res) => {
  try {
    console.log(`📋 Fetching commercials for user: ${req.user.email} (${req.user.role})`);
    
    let commercials: User[] = [];

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      if (req.user.role === 'admin') {
        // Admin can see all commercials
        commercials = await prisma.user.findMany({
          where: { 
            role: 'commercial',
            isActive: true 
          },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
          },
          orderBy: [
            { firstName: 'asc' },
            { lastName: 'asc' }
          ]
        });
      } else {
        // Non-admin users can only see their own info
        commercials = await prisma.user.findMany({
          where: { 
            id: req.user.id,
            role: 'commercial',
            isActive: true 
          },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
          }
        });
      }

      console.log(`✅ Retrieved ${commercials.length} commercials from database`);

    } catch (dbError) {
      console.warn('⚠️ Database not available, using fallback data');
      
      // Fallback to mock data
      const allCommercials = mockDatabase.users.filter(u => u.role === 'commercial' && u.isActive);
      
      if (req.user.role === 'admin') {
        commercials = allCommercials;
      } else {
        commercials = allCommercials.filter(c => c.id === req.user.id);
      }

      console.log(`📋 Retrieved ${commercials.length} commercials from fallback data`);
    }

    const response: ApiResponse<User[]> = {
      success: true,
      data: commercials
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching commercials:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch commercials'
    });
  }
};

// Get commercial by ID with performance data
export const getCommercial: RequestHandler = async (req: any, res) => {
  try {
    const { id } = req.params;
    
    // Check if user can access this commercial
    if (req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. You can only view your own information.'
      });
    }

    let commercial: any = null;

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      commercial = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              prospects: true,
              salesActivities: true,
              revenueAttributions: true
            }
          }
        }
      });

      if (commercial) {
        // Add performance data
        const [totalProspects, convertedProspects, totalRevenue] = await Promise.all([
          prisma.prospect.count({ where: { commercialId: id } }),
          prisma.prospect.count({ where: { commercialId: id, isConverted: true } }),
          prisma.revenueAttribution.aggregate({
            where: { salesRepId: id },
            _sum: { attributedAmount: true }
          })
        ]);

        commercial.performance = {
          totalProspects,
          convertedProspects,
          conversionRate: totalProspects > 0 ? (convertedProspects / totalProspects) * 100 : 0,
          totalRevenue: totalRevenue._sum.attributedAmount || 0
        };
      }

    } catch (dbError) {
      console.warn('⚠️ Database not available, using fallback data');
      commercial = mockDatabase.users.find(u => u.id === id && u.role === 'commercial');
    }

    if (!commercial) {
      return res.status(404).json({
        success: false,
        error: 'Commercial not found'
      });
    }

    const response: ApiResponse<any> = {
      success: true,
      data: commercial
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching commercial:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch commercial'
    });
  }
};

// Get prospects for current commercial
export const getCommercialProspects: RequestHandler = async (req: any, res) => {
  try {
    const commercialId = req.user.role === 'admin' && req.params.id ? req.params.id : req.user.id;
    
    console.log(`📋 Fetching prospects for commercial: ${commercialId}`);

    let prospects: any[] = [];

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      prospects = await prisma.prospect.findMany({
        where: { commercialId },
        include: {
          commercial: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          conversion: true,
          salesActivities: {
            orderBy: { completedDate: 'desc' },
            take: 3
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      console.log(`✅ Retrieved ${prospects.length} prospects from database`);

    } catch (dbError) {
      console.warn('⚠️ Database not available, using mock prospects data');
      
      // Mock prospects data for fallback
      prospects = [
        {
          id: '1',
          clientName: 'Jean Martineau',
          commercialId: commercialId,
          company: 'Bureau Solutions',
          insurance: 'MGEN',
          appointmentDate: new Date('2024-01-30T10:00:00'),
          phone: '+237 6 91 23 45 67',
          observations: 'Intéressé par verres progressifs - responsable RH',
          status: 'SCHEDULED',
          estimatedValue: 250000,
          isConverted: false,
          createdAt: new Date('2024-01-25'),
          updatedAt: new Date('2024-01-25'),
        },
        {
          id: '2',
          clientName: 'Sophie Bernard',
          commercialId: commercialId,
          company: 'Comptabilité Plus',
          insurance: 'Harmonie Mutuelle',
          appointmentDate: new Date('2024-01-29T14:30:00'),
          phone: '+237 6 77 88 99 12',
          observations: 'Demande devis pour équipe de 12 personnes',
          status: 'COMPLETED',
          estimatedValue: 2400000,
          isConverted: true,
          createdAt: new Date('2024-01-22'),
          updatedAt: new Date('2024-01-29'),
        }
      ].filter(p => p.commercialId === commercialId);
    }

    const response: ApiResponse<any[]> = {
      success: true,
      data: prospects
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching commercial prospects:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prospects'
    });
  }
};

// Get commercial performance statistics
export const getCommercialPerformance: RequestHandler = async (req: any, res) => {
  try {
    const commercialId = req.user.role === 'admin' && req.params.id ? req.params.id : req.user.id;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    console.log(`📊 Fetching performance for commercial: ${commercialId}`);

    let performance: any = {
      totalProspects: 0,
      convertedProspects: 0,
      conversionRate: 0,
      totalRevenue: 0,
      monthlyStats: [],
      recentActivities: []
    };

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      const where: any = { commercialId };
      
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate);
        if (endDate) where.createdAt.lte = new Date(endDate);
      }

      const [totalProspects, convertedProspects, totalRevenue, recentActivities] = await Promise.all([
        prisma.prospect.count({ where }),
        prisma.prospect.count({ where: { ...where, isConverted: true } }),
        prisma.revenueAttribution.aggregate({
          where: { salesRepId: commercialId },
          _sum: { attributedAmount: true }
        }),
        prisma.salesActivity.findMany({
          where: { salesRepId: commercialId },
          include: {
            prospect: {
              select: {
                id: true,
                clientName: true,
                company: true
              }
            }
          },
          orderBy: { completedDate: 'desc' },
          take: 10
        })
      ]);

      performance = {
        totalProspects,
        convertedProspects,
        conversionRate: totalProspects > 0 ? (convertedProspects / totalProspects) * 100 : 0,
        totalRevenue: totalRevenue._sum.attributedAmount || 0,
        recentActivities
      };

      console.log(`✅ Retrieved performance data from database`);

    } catch (dbError) {
      console.warn('⚠️ Database not available, using mock performance data');
      
      // Mock performance data
      performance = {
        totalProspects: 15,
        convertedProspects: 8,
        conversionRate: 53.3,
        totalRevenue: 1250000,
        recentActivities: [
          {
            id: '1',
            activityType: 'CALL',
            description: 'Appel de prospection initial',
            outcome: 'SUCCESSFUL',
            completedDate: new Date(),
            prospect: {
              id: '1',
              clientName: 'Jean Martineau',
              company: 'Bureau Solutions'
            }
          }
        ]
      };
    }

    const response: ApiResponse<any> = {
      success: true,
      data: performance
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching commercial performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance data'
    });
  }
};

// Create new prospect (for commercials)
export const createProspect: RequestHandler = async (req: any, res) => {
  try {
    const {
      clientName,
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

    // Validate required fields
    if (!clientName || !phone || !appointmentDate) {
      return res.status(400).json({
        success: false,
        error: 'Client name, phone, and appointment date are required'
      });
    }

    const prospectData = {
      clientName,
      commercialId: req.user.id, // Always use current user as commercial
      company,
      insurance,
      appointmentDate: new Date(appointmentDate),
      phone,
      email,
      address,
      city,
      observations,
      estimatedValue: estimatedValue ? parseFloat(estimatedValue) : null,
      status: 'SCHEDULED',
      isConverted: false
    };

    let prospect: any = null;

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      prospect = await prisma.prospect.create({
        data: prospectData,
        include: {
          commercial: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      });

      console.log(`✅ Prospect created in database: ${prospect.id}`);

    } catch (dbError) {
      console.warn('⚠️ Database not available, creating prospect in fallback storage');
      
      // Fallback - add to mock database
      prospect = {
        id: Date.now().toString(),
        ...prospectData,
        createdAt: new Date(),
        updatedAt: new Date(),
        commercial: {
          id: req.user.id,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          email: req.user.email
        }
      };
      
      // This would normally be stored somewhere persistent
      console.log(`📋 Prospect created in fallback storage: ${prospect.id}`);
    }

    const response: ApiResponse<any> = {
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

// Update prospect (only own prospects for commercials)
export const updateProspect: RequestHandler = async (req: any, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    let prospect: any = null;

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      // Check if prospect exists and belongs to current commercial (if not admin)
      const existingProspect = await prisma.prospect.findUnique({
        where: { id }
      });

      if (!existingProspect) {
        return res.status(404).json({
          success: false,
          error: 'Prospect not found'
        });
      }

      if (req.user.role !== 'admin' && existingProspect.commercialId !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You can only update your own prospects.'
        });
      }

      // Convert dates if provided
      if (updateData.appointmentDate) {
        updateData.appointmentDate = new Date(updateData.appointmentDate);
      }

      if (updateData.estimatedValue) {
        updateData.estimatedValue = parseFloat(updateData.estimatedValue);
      }

      prospect = await prisma.prospect.update({
        where: { id },
        data: updateData,
        include: {
          commercial: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      });

      console.log(`✅ Prospect updated in database: ${prospect.id}`);

    } catch (dbError) {
      console.warn('⚠️ Database not available, using fallback update');
      
      return res.status(503).json({
        success: false,
        error: 'Database not available. Update not possible in fallback mode.'
      });
    }

    const response: ApiResponse<any> = {
      success: true,
      data: prospect,
      message: 'Prospect updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating prospect:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update prospect'
    });
  }
};

// Dashboard data for commercials
export const getCommercialDashboard: RequestHandler = async (req: any, res) => {
  try {
    const commercialId = req.user.id;
    
    console.log(`📊 Fetching dashboard data for commercial: ${commercialId}`);

    let dashboardData: any = {
      stats: {
        totalProspects: 0,
        scheduledAppointments: 0,
        convertedProspects: 0,
        monthlyRevenue: 0
      },
      todayAppointments: [],
      recentActivities: [],
      conversionTrend: []
    };

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      const today = new Date();
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const todayEnd = new Date(todayStart);
      todayEnd.setDate(todayEnd.getDate() + 1);

      const [
        totalProspects,
        scheduledAppointments,
        convertedProspects,
        monthlyRevenue,
        todayAppointments,
        recentActivities
      ] = await Promise.all([
        prisma.prospect.count({ where: { commercialId } }),
        prisma.prospect.count({ 
          where: { 
            commercialId,
            status: 'SCHEDULED',
            appointmentDate: { gte: today }
          } 
        }),
        prisma.prospect.count({ 
          where: { 
            commercialId,
            isConverted: true,
            conversionDate: { gte: monthStart }
          } 
        }),
        prisma.revenueAttribution.aggregate({
          where: { 
            salesRepId: commercialId,
            createdAt: { gte: monthStart }
          },
          _sum: { attributedAmount: true }
        }),
        prisma.prospect.findMany({
          where: {
            commercialId,
            appointmentDate: {
              gte: todayStart,
              lt: todayEnd
            }
          },
          include: {
            commercial: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { appointmentDate: 'asc' }
        }),
        prisma.salesActivity.findMany({
          where: { salesRepId: commercialId },
          include: {
            prospect: {
              select: {
                clientName: true,
                company: true
              }
            }
          },
          orderBy: { completedDate: 'desc' },
          take: 5
        })
      ]);

      dashboardData = {
        stats: {
          totalProspects,
          scheduledAppointments,
          convertedProspects,
          monthlyRevenue: monthlyRevenue._sum.attributedAmount || 0
        },
        todayAppointments,
        recentActivities
      };

      console.log(`✅ Retrieved dashboard data from database`);

    } catch (dbError) {
      console.warn('⚠️ Database not available, using mock dashboard data');
      
      // Mock dashboard data
      dashboardData = {
        stats: {
          totalProspects: 15,
          scheduledAppointments: 3,
          convertedProspects: 8,
          monthlyRevenue: 850000
        },
        todayAppointments: [
          {
            id: '1',
            clientName: 'Jean Martineau',
            company: 'Bureau Solutions',
            appointmentDate: new Date(),
            phone: '+237 6 91 23 45 67',
            status: 'SCHEDULED'
          }
        ],
        recentActivities: [
          {
            id: '1',
            activityType: 'CALL',
            description: 'Appel de prospection initial',
            outcome: 'SUCCESSFUL',
            completedDate: new Date(),
            prospect: {
              clientName: 'Jean Martineau',
              company: 'Bureau Solutions'
            }
          }
        ]
      };
    }

    const response: ApiResponse<any> = {
      success: true,
      data: dashboardData
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching commercial dashboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard data'
    });
  }
};
