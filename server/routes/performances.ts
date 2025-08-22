import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import prisma from "../lib/prisma";

// Get performances data for analytics (filtered by month/year)
export const getPerformances: RequestHandler = async (req, res) => {
  try {
    const { month, year } = req.query;
    const targetMonth = month ? parseInt(month as string) : new Date().getMonth() + 1;
    const targetYear = year ? parseInt(year as string) : new Date().getFullYear();

    // Check database connection first
    let isDatabaseAvailable = false;
    try {
      await prisma.$connect();
      isDatabaseAvailable = true;
    } catch (dbError) {
      console.warn('⚠️  Database not available for performances, using mock data');
      isDatabaseAvailable = false;
    }

    if (!isDatabaseAvailable) {
      // Mock performances data
      const mockPerformances = [
        {
          id: 'perf_1',
          commercialId: 'comm_1',
          month: targetMonth,
          year: targetYear,
          totalProspects: 25,
          scheduledMeetings: 20,
          completedConsultations: 15,
          quotesGenerated: 12,
          ordersReceived: 8,
          deliveredOrders: 6,
          totalQuotedValue: 1500000,
          totalOrderedValue: 1200000,
          totalDeliveredValue: 900000,
          commission: 45000,
          meetingConversionRate: 80.0,
          consultationConversionRate: 75.0,
          orderConversionRate: 66.7,
          deliveryCompletionRate: 75.0,
          createdAt: new Date(),
          updatedAt: new Date(),
          commercial: {
            id: 'comm_1',
            firstName: 'Jean',
            lastName: 'Dupont',
            email: 'jean.dupont@calexoptic.com',
            role: 'commercial',
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        },
        {
          id: 'perf_2',
          commercialId: 'comm_2',
          month: targetMonth,
          year: targetYear,
          totalProspects: 32,
          scheduledMeetings: 28,
          completedConsultations: 22,
          quotesGenerated: 18,
          ordersReceived: 14,
          deliveredOrders: 12,
          totalQuotedValue: 2100000,
          totalOrderedValue: 1800000,
          totalDeliveredValue: 1500000,
          commission: 75000,
          meetingConversionRate: 87.5,
          consultationConversionRate: 78.6,
          orderConversionRate: 77.8,
          deliveryCompletionRate: 85.7,
          createdAt: new Date(),
          updatedAt: new Date(),
          commercial: {
            id: 'comm_2',
            firstName: 'Marie',
            lastName: 'Kouam',
            email: 'marie.kouam@calexoptic.com',
            role: 'commercial',
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        },
        {
          id: 'perf_3',
          commercialId: 'comm_3',
          month: targetMonth,
          year: targetYear,
          totalProspects: 18,
          scheduledMeetings: 15,
          completedConsultations: 12,
          quotesGenerated: 10,
          ordersReceived: 6,
          deliveredOrders: 4,
          totalQuotedValue: 950000,
          totalOrderedValue: 750000,
          totalDeliveredValue: 500000,
          commission: 25000,
          meetingConversionRate: 83.3,
          consultationConversionRate: 80.0,
          orderConversionRate: 60.0,
          deliveryCompletionRate: 66.7,
          createdAt: new Date(),
          updatedAt: new Date(),
          commercial: {
            id: 'comm_3',
            firstName: 'Paul',
            lastName: 'Mbarga',
            email: 'paul.mbarga@calexoptic.com',
            role: 'commercial',
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        }
      ];

      return res.json({
        success: true,
        data: mockPerformances,
        message: `Performances pour ${targetMonth}/${targetYear} (mode hors ligne)`
      });
    }

    // Database is available - fetch real data
    const performances = await prisma.commercialPerformance.findMany({
      where: {
        month: targetMonth,
        year: targetYear
      },
      include: {
        commercial: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
          }
        }
      },
      orderBy: {
        totalDeliveredValue: 'desc'
      }
    });

    res.json({
      success: true,
      data: performances,
      message: `Performances pour ${targetMonth}/${targetYear}`
    });

  } catch (error) {
    console.error('Error fetching performances:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performances data'
    });
  }
};

// Get performance statistics and aggregations
export const getPerformanceStats: RequestHandler = async (req, res) => {
  try {
    const { month, year } = req.query;
    const targetMonth = month ? parseInt(month as string) : new Date().getMonth() + 1;
    const targetYear = year ? parseInt(year as string) : new Date().getFullYear();

    // Check database connection first
    let isDatabaseAvailable = false;
    try {
      await prisma.$connect();
      isDatabaseAvailable = true;
    } catch (dbError) {
      console.warn('⚠️  Database not available for performance stats, using mock data');
      isDatabaseAvailable = false;
    }

    if (!isDatabaseAvailable) {
      // Mock performance statistics
      return res.json({
        success: true,
        data: {
          totalProspects: 75,
          totalRevenue: 2900000,
          averageConversionRate: 69.4,
          totalCommissions: 145000,
          activeCommercials: 3,
          bestPerformer: {
            name: 'Marie Kouam',
            revenue: 1500000,
            conversionRate: 77.8
          },
          monthlyGrowth: 15.5
        },
        message: `Statistiques pour ${targetMonth}/${targetYear} (mode hors ligne)`
      });
    }

    // Database is available - calculate real stats
    const performances = await prisma.commercialPerformance.findMany({
      where: {
        month: targetMonth,
        year: targetYear
      },
      include: {
        commercial: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    const stats = {
      totalProspects: performances.reduce((sum, p) => sum + p.totalProspects, 0),
      totalRevenue: performances.reduce((sum, p) => sum + p.totalDeliveredValue, 0),
      averageConversionRate: performances.length > 0 
        ? performances.reduce((sum, p) => sum + (p.orderConversionRate || 0), 0) / performances.length 
        : 0,
      totalCommissions: performances.reduce((sum, p) => sum + p.commission, 0),
      activeCommercials: performances.length,
      bestPerformer: performances.length > 0 
        ? performances.reduce((best, current) => 
            (current.totalDeliveredValue > best.totalDeliveredValue) ? current : best
          )
        : null,
      monthlyGrowth: 0 // Would require previous month data to calculate
    };

    // Transform best performer
    if (stats.bestPerformer) {
      stats.bestPerformer = {
        name: `${stats.bestPerformer.commercial?.firstName} ${stats.bestPerformer.commercial?.lastName}`,
        revenue: stats.bestPerformer.totalDeliveredValue,
        conversionRate: stats.bestPerformer.orderConversionRate || 0
      };
    }

    res.json({
      success: true,
      data: stats,
      message: `Statistiques pour ${targetMonth}/${targetYear}`
    });

  } catch (error) {
    console.error('Error fetching performance stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance statistics'
    });
  }
};
