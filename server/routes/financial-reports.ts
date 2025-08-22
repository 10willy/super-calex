import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import { dataSyncManager, withDataSync } from "../lib/data-sync";
import prisma from "../lib/prisma";
import { writeFileSync, existsSync, mkdirSync } from "fs";
import path from "path";

interface CommercialRevenue {
  commercialId: string;
  firstName: string;
  lastName: string;
  email: string;
  territory?: string;
  totalRevenue: number;
  directPayments: number;
  insuranceRevenue: number;
  totalPayments: number;
  totalInsuranceClaims: number;
  convertedPatients: number;
  averageTicket: number;
  conversionRate: number;
  monthlyObjective?: number;
  objectiveCompletion: number;
}

interface MonthlyFinancialReport {
  month: number;
  year: number;
  totalRevenue: number;
  directPaymentsRevenue: number;
  insuranceRevenue: number;
  totalPayments: number;
  totalInsuranceClaims: number;
  totalCommercials: number;
  averageRevenuePerCommercial: number;
  topCommercial: CommercialRevenue | null;
  commercialBreakdown: CommercialRevenue[];
  paymentsByType: { [key: string]: number };
  insuranceByType: { [key: string]: number };
  revenueByTerritory: { [key: string]: number };
}

/**
 * Calculate revenue by commercial for a specific month
 */
export const getCommercialRevenue: RequestHandler = async (req: any, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    console.log(`💰 Calculating commercial revenue for ${targetMonth}/${targetYear}`);

    const { result, source } = await withDataSync(
      // Database operation
      async () => {
        const startDate = new Date(targetYear, targetMonth - 1, 1);
        const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

        // Get all commercials
        const commercials = await prisma.user.findMany({
          where: { role: 'commercial', isActive: true },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        });

        const commercialRevenues: CommercialRevenue[] = [];

        for (const commercial of commercials) {
          // Get all revenue attributions for this commercial in the target month
          const revenueAttributions = await prisma.revenueAttribution.findMany({
            where: {
              salesRepId: commercial.id,
              attributionDate: {
                gte: startDate,
                lte: endDate
              },
              verificationStatus: 'VERIFIED'
            },
            include: {
              payment: {
                select: {
                  amount: true,
                  amountPaid: true,
                  type: true,
                  status: true,
                  paymentDate: true,
                  patient: {
                    select: {
                      firstName: true,
                      lastName: true,
                      salesRepId: true
                    }
                  }
                }
              },
              prospect: {
                select: {
                  estimatedValue: true,
                  isConverted: true,
                  conversionDate: true
                }
              }
            }
          });

          // Get approved insurance claims for patients converted by this commercial
          const insuranceClaims = await prisma.insuranceClaim.findMany({
            where: {
              status: 'APPROVED',
              processedDate: {
                gte: startDate,
                lte: endDate
              },
              patient: {
                salesRepId: commercial.id
              }
            },
            include: {
              patient: {
                select: {
                  firstName: true,
                  lastName: true,
                  salesRepId: true
                }
              },
              consultation: {
                select: {
                  id: true,
                  date: true
                }
              }
            }
          });

          // Calculate metrics for this commercial
          const directPaymentsRevenue = revenueAttributions.reduce((sum, attr) =>
            sum + Number(attr.attributedAmount), 0
          );

          const insuranceRevenue = insuranceClaims.reduce((sum, claim) =>
            sum + Number(claim.coverageAmount || 0), 0
          );

          const totalRevenue = directPaymentsRevenue + insuranceRevenue;

          const paidPayments = revenueAttributions.filter(attr =>
            attr.payment.status === 'COMPLETED' && attr.payment.paymentDate
          );

          const totalPayments = paidPayments.length;
          const totalInsuranceClaims = insuranceClaims.length;
          
          // Count converted patients attributed to this commercial
          const convertedProspects = await prisma.prospect.count({
            where: {
              commercialId: commercial.id,
              isConverted: true,
              conversionDate: {
                gte: startDate,
                lte: endDate
              }
            }
          });

          // Calculate conversion rate for this month
          const totalProspectsMonth = await prisma.prospect.count({
            where: {
              commercialId: commercial.id,
              createdAt: {
                gte: startDate,
                lte: endDate
              }
            }
          });

          const conversionRate = totalProspectsMonth > 0 ? 
            (convertedProspects / totalProspectsMonth) * 100 : 0;

          const totalTransactions = totalPayments + totalInsuranceClaims;
          const averageTicket = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

          // Get monthly objective from commercial performance
          const performance = await prisma.commercialPerformance.findFirst({
            where: {
              commercialId: commercial.id,
              month: targetMonth,
              year: targetYear
            }
          });

          const monthlyObjective = performance?.totalOrderedValue || 500000; // Default 500k FCFA
          const objectiveCompletion = monthlyObjective > 0 ? 
            (totalRevenue / Number(monthlyObjective)) * 100 : 0;

          commercialRevenues.push({
            commercialId: commercial.id,
            firstName: commercial.firstName,
            lastName: commercial.lastName,
            email: commercial.email,
            territory: '', // Will be filled from user data if available
            totalRevenue,
            directPayments: directPaymentsRevenue,
            insuranceRevenue,
            totalPayments,
            totalInsuranceClaims,
            convertedPatients: convertedProspects,
            averageTicket,
            conversionRate,
            monthlyObjective: Number(monthlyObjective),
            objectiveCompletion
          });
        }

        // Sort by total revenue descending
        commercialRevenues.sort((a, b) => b.totalRevenue - a.totalRevenue);

        return {
          month: targetMonth,
          year: targetYear,
          commercials: commercialRevenues,
          totalRevenue: commercialRevenues.reduce((sum, c) => sum + c.totalRevenue, 0),
          totalCommercials: commercials.length
        };
      },
      // Fallback operation
      async () => {
        // Return mock data for fallback
        const mockCommercials: CommercialRevenue[] = [
          {
            commercialId: 'mock_1',
            firstName: 'Jean',
            lastName: 'Dupont',
            email: 'jean.dupont@example.com',
            territory: 'YAOUNDÉ',
            totalRevenue: 850000,
            directPayments: 600000,
            insuranceRevenue: 250000,
            totalPayments: 12,
            totalInsuranceClaims: 5,
            convertedPatients: 8,
            averageTicket: 50000,
            conversionRate: 66.7,
            monthlyObjective: 500000,
            objectiveCompletion: 170
          },
          {
            commercialId: 'mock_2',
            firstName: 'Marie',
            lastName: 'Martin',
            email: 'marie.martin@example.com',
            territory: 'DOUALA',
            totalRevenue: 650000,
            directPayments: 450000,
            insuranceRevenue: 200000,
            totalPayments: 9,
            totalInsuranceClaims: 4,
            convertedPatients: 6,
            averageTicket: 50000,
            conversionRate: 60,
            monthlyObjective: 500000,
            objectiveCompletion: 130
          }
        ];

        return {
          month: targetMonth,
          year: targetYear,
          commercials: mockCommercials,
          totalRevenue: mockCommercials.reduce((sum, c) => sum + c.totalRevenue, 0),
          totalCommercials: mockCommercials.length
        };
      },
      'getCommercialRevenue'
    );

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      metadata: {
        dataSource: source,
        message: source === 'fallback' ? 'Données en mode hors ligne' : undefined
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error calculating commercial revenue:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate commercial revenue'
    });
  }
};

/**
 * Generate comprehensive monthly financial report
 */
export const getMonthlyFinancialReport: RequestHandler = async (req: any, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    console.log(`📊 Generating monthly financial report for ${targetMonth}/${targetYear}`);

    const { result, source } = await withDataSync(
      // Database operation
      async () => {
        const startDate = new Date(targetYear, targetMonth - 1, 1);
        const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

        // Get all payments for the month
        const payments = await prisma.payment.findMany({
          where: {
            paymentDate: {
              gte: startDate,
              lte: endDate
            },
            status: 'COMPLETED'
          },
          include: {
            patient: {
              include: {
                salesRep: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            },
            revenueAttributions: {
              where: {
                attributionDate: {
                  gte: startDate,
                  lte: endDate
                }
              },
              include: {
                salesRep: {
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

        // Get all approved insurance claims for the month
        const insuranceClaims = await prisma.insuranceClaim.findMany({
          where: {
            status: 'APPROVED',
            processedDate: {
              gte: startDate,
              lte: endDate
            }
          },
          include: {
            patient: {
              include: {
                salesRep: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            },
            consultation: {
              select: {
                id: true,
                date: true
              }
            }
          }
        });

        // Calculate total revenue including insurance
        const directPaymentsRevenue = payments.reduce((sum, p) => sum + Number(p.amountPaid), 0);
        const insuranceRevenue = insuranceClaims.reduce((sum, claim) => sum + Number(claim.coverageAmount || 0), 0);
        const totalRevenue = directPaymentsRevenue + insuranceRevenue;
        const totalPayments = payments.length;
        const totalInsuranceClaims = insuranceClaims.length;

        // Group payments by type
        const paymentsByType = payments.reduce((acc, payment) => {
          acc[payment.type] = (acc[payment.type] || 0) + Number(payment.amountPaid);
          return acc;
        }, {} as { [key: string]: number });

        // Group insurance claims by type (based on consultation type)
        const insuranceByType = insuranceClaims.reduce((acc, claim) => {
          const type = 'INSURANCE_CLAIM'; // Could be more specific based on consultation
          acc[type] = (acc[type] || 0) + Number(claim.coverageAmount || 0);
          return acc;
        }, {} as { [key: string]: number });

        // Get commercial revenue breakdown
        const commercialRevenueResponse = await getCommercialRevenue(
          { ...req, query: { month: targetMonth, year: targetYear } } as any,
          { json: (data: any) => data } as any
        );
        
        // For now, we'll calculate a simplified version
        const commercials = await prisma.user.findMany({
          where: { role: 'commercial', isActive: true }
        });

        const commercialBreakdown: CommercialRevenue[] = [];
        let revenueByTerritory: { [key: string]: number } = {};

        for (const commercial of commercials) {
          const commercialPayments = payments.filter(p =>
            p.patient.salesRepId === commercial.id
          );

          const commercialInsuranceClaims = insuranceClaims.filter(claim =>
            claim.patient.salesRepId === commercial.id
          );

          const directRevenue = commercialPayments.reduce((sum, p) =>
            sum + Number(p.amountPaid), 0
          );

          const insuranceRevenue = commercialInsuranceClaims.reduce((sum, claim) =>
            sum + Number(claim.coverageAmount || 0), 0
          );

          const totalRevenue = directRevenue + insuranceRevenue;
          const totalTransactions = commercialPayments.length + commercialInsuranceClaims.length;

          commercialBreakdown.push({
            commercialId: commercial.id,
            firstName: commercial.firstName,
            lastName: commercial.lastName,
            email: commercial.email,
            territory: '', // Territory info if available
            totalRevenue,
            directPayments: directRevenue,
            insuranceRevenue,
            totalPayments: commercialPayments.length,
            totalInsuranceClaims: commercialInsuranceClaims.length,
            convertedPatients: totalTransactions, // Simplified
            averageTicket: totalTransactions > 0 ? totalRevenue / totalTransactions : 0,
            conversionRate: 0, // Will be calculated properly
            monthlyObjective: 500000,
            objectiveCompletion: totalRevenue > 0 ? (totalRevenue / 500000) * 100 : 0
          });
        }

        // Sort by revenue
        commercialBreakdown.sort((a, b) => b.totalRevenue - a.totalRevenue);

        const report: MonthlyFinancialReport = {
          month: targetMonth,
          year: targetYear,
          totalRevenue,
          directPaymentsRevenue,
          insuranceRevenue,
          totalPayments,
          totalInsuranceClaims,
          totalCommercials: commercials.length,
          averageRevenuePerCommercial: commercials.length > 0 ?
            totalRevenue / commercials.length : 0,
          topCommercial: commercialBreakdown.length > 0 ? commercialBreakdown[0] : null,
          commercialBreakdown,
          paymentsByType,
          insuranceByType,
          revenueByTerritory
        };

        return report;
      },
      // Fallback operation
      async () => {
        const mockReport: MonthlyFinancialReport = {
          month: targetMonth,
          year: targetYear,
          totalRevenue: 2500000,
          directPaymentsRevenue: 1800000,
          insuranceRevenue: 700000,
          totalPayments: 35,
          totalInsuranceClaims: 12,
          totalCommercials: 3,
          averageRevenuePerCommercial: 833333,
          topCommercial: {
            commercialId: 'mock_1',
            firstName: 'Jean',
            lastName: 'Dupont',
            email: 'jean.dupont@example.com',
            territory: 'YAOUNDÉ',
            totalRevenue: 850000,
            directPayments: 600000,
            insuranceRevenue: 250000,
            totalPayments: 12,
            totalInsuranceClaims: 5,
            convertedPatients: 8,
            averageTicket: 50000,
            conversionRate: 66.7,
            monthlyObjective: 500000,
            objectiveCompletion: 170
          },
          commercialBreakdown: [
            {
              commercialId: 'mock_1',
              firstName: 'Jean',
              lastName: 'Dupont',
              email: 'jean.dupont@example.com',
              territory: 'YAOUNDÉ',
              totalRevenue: 850000,
              directPayments: 600000,
              insuranceRevenue: 250000,
              totalPayments: 12,
              totalInsuranceClaims: 5,
              convertedPatients: 8,
              averageTicket: 50000,
              conversionRate: 66.7,
              monthlyObjective: 500000,
              objectiveCompletion: 170
            }
          ],
          paymentsByType: {
            'CONSULTATION': 750000,
            'GLASSES': 1050000,
            'EXAM': 0
          },
          insuranceByType: {
            'INSURANCE_CLAIM': 700000
          },
          revenueByTerritory: {
            'YAOUNDÉ': 1200000,
            'DOUALA': 800000,
            'BAFOUSSAM': 500000
          }
        };

        return mockReport;
      },
      'getMonthlyFinancialReport'
    );

    const response: ApiResponse<MonthlyFinancialReport> = {
      success: true,
      data: result,
      metadata: {
        dataSource: source,
        generatedAt: new Date().toISOString(),
        message: source === 'fallback' ? 'Données en mode hors ligne' : undefined
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error generating monthly financial report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate monthly financial report'
    });
  }
};

/**
 * Get financial statistics for dashboard
 */
export const getFinancialStats: RequestHandler = async (req: any, res) => {
  try {
    console.log('📈 Fetching financial statistics');

    const { result, source } = await withDataSync(
      // Database operation
      async () => {
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth() + 1;
        const currentYear = currentDate.getFullYear();
        const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
        const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

        const [
          totalRevenue,
          totalPayments,
          pendingPayments,
          activeCommercials
        ] = await Promise.all([
          prisma.payment.aggregate({
            where: {
              status: 'COMPLETED',
              paymentDate: {
                gte: startOfMonth,
                lte: endOfMonth
              }
            },
            _sum: { amountPaid: true }
          }),
          prisma.payment.count({
            where: {
              status: 'COMPLETED',
              paymentDate: {
                gte: startOfMonth,
                lte: endOfMonth
              }
            }
          }),
          prisma.payment.count({
            where: {
              status: { in: ['PENDING', 'PARTIAL'] }
            }
          }),
          prisma.user.count({
            where: {
              role: 'commercial',
              isActive: true
            }
          })
        ]);

        return {
          monthlyRevenue: Number(totalRevenue._sum.amountPaid) || 0,
          totalPayments,
          pendingPayments,
          activeCommercials,
          averageTicket: totalPayments > 0 ? 
            (Number(totalRevenue._sum.amountPaid) || 0) / totalPayments : 0
        };
      },
      // Fallback operation
      async () => ({
        monthlyRevenue: 2500000,
        totalPayments: 35,
        pendingPayments: 8,
        activeCommercials: 3,
        averageTicket: 71428
      }),
      'getFinancialStats'
    );

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      metadata: {
        dataSource: source
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching financial stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch financial statistics'
    });
  }
};

/**
 * Archive monthly financial report for accounting purposes
 */
export const archiveMonthlyFinancialReport: RequestHandler = async (req: any, res) => {
  try {
    const { month, year } = req.query;
    const { reportData, period } = req.body;

    const targetMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    const targetYear = year ? parseInt(year) : new Date().getFullYear();

    console.log(`📁 Archiving financial report for ${targetMonth}/${targetYear}`);

    // Create archive directory if it doesn't exist
    const archiveDir = path.join(process.cwd(), 'archives', 'financial-reports');
    if (!existsSync(archiveDir)) {
      mkdirSync(archiveDir, { recursive: true });
    }

    // Generate archive filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `financial_report_${targetMonth}_${targetYear}_${timestamp}.json`;
    const filePath = path.join(archiveDir, filename);

    // Prepare archive data
    const archiveData = {
      reportId: `FR-${targetYear}-${targetMonth.toString().padStart(2, '0')}-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      period: {
        month: targetMonth,
        year: targetYear,
        label: period
      },
      reportData: reportData || {},
      metadata: {
        archivalDate: new Date().toISOString(),
        archivalReason: 'Monthly accounting archive',
        retentionPeriod: '7 years', // Standard accounting retention
        format: 'JSON',
        version: '1.0'
      },
      signatures: {
        system: 'CALEX-OPTIC-FINANCIAL-SYSTEM',
        timestamp: Date.now(),
        hash: Buffer.from(JSON.stringify(reportData || {})).toString('base64')
      }
    };

    // Save archive to file system
    writeFileSync(filePath, JSON.stringify(archiveData, null, 2), 'utf8');

    // Optional: Save archive record to database for tracking
    try {
      await prisma.archivedReport.create({
        data: {
          reportId: archiveData.reportId,
          reportType: 'FINANCIAL_MONTHLY',
          periodMonth: targetMonth,
          periodYear: targetYear,
          filePath: filePath,
          archiveDate: new Date(),
          metadata: archiveData.metadata
        }
      });
    } catch (dbError) {
      console.warn('Could not save archive record to database (table may not exist yet):', dbError);
      // Continue with file-based archival even if DB fails
    }

    const response: ApiResponse<any> = {
      success: true,
      data: {
        archiveId: archiveData.reportId,
        filename,
        archivedAt: archiveData.metadata.archivalDate,
        filePath: filePath,
        period: archiveData.period
      },
      metadata: {
        message: 'Rapport archivé avec succès pour la comptabilité'
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error archiving financial report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to archive financial report'
    });
  }
};
