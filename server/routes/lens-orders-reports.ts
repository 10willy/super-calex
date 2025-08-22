import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import prisma from "../lib/prisma";
import { withDataSync } from "../lib/data-sync";

// Get lens orders for a specific period
export const getLensOrdersByPeriod: RequestHandler = async (req: any, res) => {
  try {
    const { startDate, endDate, status, supplierId } = req.query;
    
    console.log(`📦 Fetching lens orders for period: ${startDate} to ${endDate}`);

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const result = await withDataSync(
      async () => {
        const whereClause: any = {
          orderDate: {
            gte: new Date(startDate as string),
            lte: new Date(endDate as string)
          }
        };

        if (status) {
          whereClause.status = status;
        }

        if (supplierId) {
          whereClause.supplierId = supplierId;
        }

        const lensOrders = await prisma.lensOrder.findMany({
          where: whereClause,
          include: {
            prescription: {
              include: {
                consultation: {
                  include: {
                    patient: {
                      include: {
                        salesRep: {
                          select: {
                            firstName: true,
                            lastName: true,
                            email: true
                          }
                        }
                      }
                    },
                    doctor: {
                      select: {
                        firstName: true,
                        lastName: true
                      }
                    }
                  }
                }
              }
            },
            supplier: true,
            technician: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: [
            { orderDate: 'desc' },
            { receivedDate: 'desc' }
          ]
        });

        // Get summary statistics
        const summary = {
          totalOrders: lensOrders.length,
          totalCost: lensOrders.reduce((sum, order) => sum + parseFloat(order.cost.toString()), 0),
          statusBreakdown: {},
          supplierBreakdown: {},
          receivedCount: lensOrders.filter(order => order.receivedDate).length,
          pendingCount: lensOrders.filter(order => !order.receivedDate).length
        };

        // Calculate status breakdown
        const statusCounts = {};
        lensOrders.forEach(order => {
          statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
        });
        summary.statusBreakdown = statusCounts;

        // Calculate supplier breakdown
        const supplierCounts = {};
        lensOrders.forEach(order => {
          const supplierName = order.supplier.name;
          supplierCounts[supplierName] = (supplierCounts[supplierName] || 0) + 1;
        });
        summary.supplierBreakdown = supplierCounts;

        return { lensOrders, summary };
      },
      async () => {
        // Fallback: mock data
        const mockOrders = [
          {
            id: '1',
            orderDate: new Date(),
            receivedDate: null,
            expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            cost: 125000,
            status: 'ORDERED',
            trackingNumber: 'TN123456',
            notes: 'Verres progressifs standard',
            prescription: {
              consultation: {
                patient: {
                  firstName: 'Jean',
                  lastName: 'Dupont',
                  phone: '+237612345678',
                  salesRep: {
                    firstName: 'Pierre',
                    lastName: 'Laurent',
                    email: 'pierre.laurent@calexoptic.com'
                  }
                },
                doctor: {
                  firstName: 'Dr. Marie',
                  lastName: 'Bernard'
                }
              },
              rightSphere: -2.50,
              rightCylinder: -0.50,
              rightAxis: 90,
              leftSphere: -2.25,
              leftCylinder: -0.75,
              leftAxis: 85,
              frameType: 'Progressif',
              lensType: 'Anti-reflet'
            },
            supplier: {
              name: 'Optique Fournisseur SA',
              contact: 'contact@optique-fournisseur.com'
            },
            technician: {
              firstName: 'Jean',
              lastName: 'Technicien'
            }
          }
        ];

        return {
          lensOrders: mockOrders,
          summary: {
            totalOrders: 1,
            totalCost: 125000,
            statusBreakdown: { 'ORDERED': 1 },
            supplierBreakdown: { 'Optique Fournisseur SA': 1 },
            receivedCount: 0,
            pendingCount: 1
          }
        };
      },
      'get_lens_orders_period'
    );

    res.json({
      success: true,
      data: result.result,
      source: result.source
    });

  } catch (error) {
    console.error('Error fetching lens orders:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lens orders'
    });
  }
};

// Generate PDF report for lens orders
export const generateLensOrdersPDF: RequestHandler = async (req: any, res) => {
  try {
    const { startDate, endDate, status, supplierId } = req.query;
    
    console.log(`📄 Generating lens orders PDF report for period: ${startDate} to ${endDate}`);

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const result = await withDataSync(
      async () => {
        const whereClause: any = {
          orderDate: {
            gte: new Date(startDate as string),
            lte: new Date(endDate as string)
          }
        };

        if (status) {
          whereClause.status = status;
        }

        if (supplierId) {
          whereClause.supplierId = supplierId;
        }

        const lensOrders = await prisma.lensOrder.findMany({
          where: whereClause,
          include: {
            prescription: {
              include: {
                consultation: {
                  include: {
                    patient: {
                      include: {
                        salesRep: {
                          select: {
                            firstName: true,
                            lastName: true,
                            email: true
                          }
                        }
                      }
                    },
                    doctor: {
                      select: {
                        firstName: true,
                        lastName: true
                      }
                    }
                  }
                }
              }
            },
            supplier: true,
            technician: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: [
            { orderDate: 'desc' },
            { receivedDate: 'desc' }
          ]
        });

        return lensOrders;
      },
      async () => {
        // Fallback: mock data for PDF
        return [
          {
            id: '1',
            orderDate: new Date(),
            receivedDate: null,
            expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            cost: 125000,
            status: 'ORDERED',
            trackingNumber: 'TN123456',
            notes: 'Verres progressifs standard',
            prescription: {
              consultation: {
                patient: {
                  firstName: 'Jean',
                  lastName: 'Dupont',
                  phone: '+237612345678',
                  salesRep: {
                    firstName: 'Pierre',
                    lastName: 'Laurent',
                    email: 'pierre.laurent@calexoptic.com'
                  }
                },
                doctor: {
                  firstName: 'Dr. Marie',
                  lastName: 'Bernard'
                }
              },
              rightSphere: -2.50,
              rightCylinder: -0.50,
              rightAxis: 90,
              leftSphere: -2.25,
              leftCylinder: -0.75,
              leftAxis: 85,
              frameType: 'Progressif',
              lensType: 'Anti-reflet'
            },
            supplier: {
              name: 'Optique Fournisseur SA',
              contact: 'contact@optique-fournisseur.com'
            },
            technician: {
              firstName: 'Jean',
              lastName: 'Technicien'
            }
          }
        ];
      },
      'generate_lens_orders_pdf'
    );

    // Calculate totals and statistics
    const totalOrders = result.result.length;
    const totalCost = result.result.reduce((sum: number, order: any) => sum + parseFloat(order.cost.toString()), 0);
    const receivedOrders = result.result.filter((order: any) => order.receivedDate).length;
    const pendingOrders = totalOrders - receivedOrders;

    // Create HTML content for PDF
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Rapport Commandes de Verres - CALEX'OPTIC</title>
        <style>
            body {
                font-family: 'Arial', sans-serif;
                margin: 0;
                padding: 20px;
                background-color: #f8f9fa;
                color: #333;
                line-height: 1.4;
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
                border-bottom: 3px solid #007bff;
                padding-bottom: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border-radius: 8px;
                padding: 20px;
                margin: -20px -20px 30px -20px;
            }
            .header h1 {
                margin: 0;
                font-size: 28px;
                font-weight: bold;
            }
            .header h2 {
                margin: 5px 0 0 0;
                font-size: 18px;
                font-weight: normal;
                opacity: 0.9;
            }
            .period-info {
                background-color: #e3f2fd;
                padding: 15px;
                border-radius: 8px;
                margin-bottom: 20px;
                border-left: 4px solid #2196f3;
            }
            .summary-cards {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                margin-bottom: 30px;
            }
            .summary-card {
                background: white;
                padding: 20px;
                border-radius: 8px;
                text-align: center;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                border-top: 3px solid #007bff;
            }
            .summary-card h3 {
                margin: 0 0 10px 0;
                color: #666;
                font-size: 14px;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .summary-card .value {
                font-size: 24px;
                font-weight: bold;
                color: #007bff;
            }
            .table-container {
                background: white;
                border-radius: 8px;
                overflow: hidden;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                margin-bottom: 20px;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin: 0;
            }
            th, td {
                padding: 12px 8px;
                text-align: left;
                border-bottom: 1px solid #eee;
                font-size: 11px;
            }
            th {
                background-color: #f8f9fa;
                font-weight: bold;
                color: #495057;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                font-size: 10px;
            }
            tr:hover {
                background-color: #f5f5f5;
            }
            .status {
                padding: 4px 8px;
                border-radius: 12px;
                font-size: 10px;
                font-weight: bold;
                text-transform: uppercase;
            }
            .status.ordered { background: #ffeaa7; color: #2d3436; }
            .status.in_production { background: #74b9ff; color: white; }
            .status.shipped { background: #fd79a8; color: white; }
            .status.received { background: #00b894; color: white; }
            .status.verified { background: #6c5ce7; color: white; }
            .status.ready { background: #fdcb6e; color: #2d3436; }
            .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #ddd;
                font-size: 12px;
                color: #666;
            }
            .prescription-info {
                font-size: 9px;
                color: #666;
                line-height: 1.2;
            }
            .patient-info {
                font-weight: bold;
                color: #333;
            }
            .amount {
                font-weight: bold;
                color: #28a745;
            }
            .page-break {
                page-break-before: always;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🏥 CALEX'OPTIC</h1>
            <h2>Rapport des Commandes de Verres</h2>
        </div>

        <div class="period-info">
            <strong>📅 Période du rapport:</strong> ${new Date(startDate as string).toLocaleDateString('fr-FR')} au ${new Date(endDate as string).toLocaleDateString('fr-FR')}
            ${status ? `<br><strong>🔍 Statut filtré:</strong> ${status}` : ''}
            <br><strong>📊 Généré le:</strong> ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}
            <br><strong>👤 Généré par:</strong> ${req.user.firstName} ${req.user.lastName} (${req.user.email})
        </div>

        <div class="summary-cards">
            <div class="summary-card">
                <h3>Total Commandes</h3>
                <div class="value">${totalOrders}</div>
            </div>
            <div class="summary-card">
                <h3>Coût Total</h3>
                <div class="value">${totalCost.toLocaleString()} FCFA</div>
            </div>
            <div class="summary-card">
                <h3>Reçues</h3>
                <div class="value">${receivedOrders}</div>
            </div>
            <div class="summary-card">
                <h3>En Attente</h3>
                <div class="value">${pendingOrders}</div>
            </div>
        </div>

        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Patient</th>
                        <th>Commercial</th>
                        <th>Prescription</th>
                        <th>Fournisseur</th>
                        <th>Date Commande</th>
                        <th>Date Prévue</th>
                        <th>Date Reçue</th>
                        <th>Coût</th>
                        <th>Statut</th>
                        <th>Notes</th>
                    </tr>
                </thead>
                <tbody>
                    ${result.result.map((order: any) => {
                      const patient = order.prescription.consultation.patient;
                      const salesRep = patient.salesRep;
                      const prescription = order.prescription;
                      
                      return `
                        <tr>
                            <td class="patient-info">
                                ${patient.firstName} ${patient.lastName}<br>
                                <small style="color: #666;">${patient.phone}</small>
                            </td>
                            <td>
                                ${salesRep ? `${salesRep.firstName} ${salesRep.lastName}` : 'Non assigné'}
                            </td>
                            <td class="prescription-info">
                                OD: ${prescription.rightSphere || 'N/A'} ${prescription.rightCylinder || ''} ${prescription.rightAxis || ''}<br>
                                OG: ${prescription.leftSphere || 'N/A'} ${prescription.leftCylinder || ''} ${prescription.leftAxis || ''}<br>
                                <small>${prescription.frameType || ''} ${prescription.lensType || ''}</small>
                            </td>
                            <td>
                                ${order.supplier.name}<br>
                                <small style="color: #666;">${order.supplier.contact || ''}</small>
                            </td>
                            <td>${new Date(order.orderDate).toLocaleDateString('fr-FR')}</td>
                            <td>${order.expectedDelivery ? new Date(order.expectedDelivery).toLocaleDateString('fr-FR') : 'Non définie'}</td>
                            <td>${order.receivedDate ? new Date(order.receivedDate).toLocaleDateString('fr-FR') : 'Non reçue'}</td>
                            <td class="amount">${parseFloat(order.cost.toString()).toLocaleString()} FCFA</td>
                            <td><span class="status ${order.status.toLowerCase()}">${order.status}</span></td>
                            <td style="max-width: 120px; word-wrap: break-word;">
                                ${order.notes || 'Aucune note'}
                                ${order.trackingNumber ? `<br><small>Suivi: ${order.trackingNumber}</small>` : ''}
                            </td>
                        </tr>
                      `;
                    }).join('')}
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p><strong>CALEX'OPTIC</strong> - Système de Gestion Optique</p>
            <p>Ce rapport contient ${totalOrders} commande(s) de verres pour un montant total de ${totalCost.toLocaleString()} FCFA</p>
            <p style="font-size: 10px; color: #999;">
                Document confidentiel - Usage interne uniquement<br>
                Généré automatiquement le ${new Date().toLocaleString('fr-FR')}
            </p>
        </div>
    </body>
    </html>
    `;

    // Convert HTML to PDF using a simple approach
    // Note: In production, you might want to use puppeteer or similar for better PDF generation
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="rapport_verres_${new Date().toISOString().split('T')[0]}.pdf"`);
    
    // For now, we'll return the HTML content as a downloadable file
    // In a full implementation, you would use a library like puppeteer to convert HTML to PDF
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="rapport_verres_${new Date().toISOString().split('T')[0]}.html"`);
    
    console.log(`✅ Lens orders report generated for ${totalOrders} orders`);
    
    res.send(htmlContent);

  } catch (error) {
    console.error('Error generating lens orders PDF:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate lens orders PDF'
    });
  }
};

// Get lens orders statistics
export const getLensOrdersStats: RequestHandler = async (req: any, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    console.log(`📈 Fetching lens orders statistics`);

    const result = await withDataSync(
      async () => {
        let whereClause = {};
        
        if (startDate && endDate) {
          whereClause = {
            orderDate: {
              gte: new Date(startDate as string),
              lte: new Date(endDate as string)
            }
          };
        }

        const [
          totalOrders,
          ordersByStatus,
          ordersBySupplier,
          totalCost,
          averageDeliveryTime
        ] = await Promise.all([
          prisma.lensOrder.count({ where: whereClause }),
          prisma.lensOrder.groupBy({
            by: ['status'],
            where: whereClause,
            _count: { id: true },
            _sum: { cost: true }
          }),
          prisma.lensOrder.groupBy({
            by: ['supplierId'],
            where: whereClause,
            _count: { id: true },
            _sum: { cost: true },
            include: {
              supplier: {
                select: { name: true }
              }
            }
          }),
          prisma.lensOrder.aggregate({
            where: whereClause,
            _sum: { cost: true },
            _avg: { cost: true }
          }),
          prisma.$queryRaw`
            SELECT AVG(DATEDIFF(received_date, order_date)) as avg_delivery_days
            FROM lens_orders 
            WHERE received_date IS NOT NULL
            ${startDate && endDate ? `AND order_date BETWEEN ${startDate} AND ${endDate}` : ''}
          `
        ]);

        return {
          totalOrders,
          ordersByStatus,
          ordersBySupplier,
          totalCost: totalCost._sum.cost || 0,
          averageCost: totalCost._avg.cost || 0,
          averageDeliveryTime: averageDeliveryTime[0]?.avg_delivery_days || 0
        };
      },
      async () => {
        // Fallback: mock statistics
        return {
          totalOrders: 25,
          ordersByStatus: [
            { status: 'ORDERED', _count: { id: 10 }, _sum: { cost: 1250000 } },
            { status: 'RECEIVED', _count: { id: 8 }, _sum: { cost: 1000000 } },
            { status: 'IN_PRODUCTION', _count: { id: 5 }, _sum: { cost: 625000 } },
            { status: 'READY', _count: { id: 2 }, _sum: { cost: 250000 } }
          ],
          ordersBySupplier: [
            { supplierId: '1', _count: { id: 15 }, _sum: { cost: 1875000 } },
            { supplierId: '2', _count: { id: 10 }, _sum: { cost: 1250000 } }
          ],
          totalCost: 3125000,
          averageCost: 125000,
          averageDeliveryTime: 7.5
        };
      },
      'get_lens_orders_stats'
    );

    res.json({
      success: true,
      data: result.result,
      source: result.source
    });

  } catch (error) {
    console.error('Error fetching lens orders statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lens orders statistics'
    });
  }
};
