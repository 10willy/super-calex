import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import { getMonthlyFinancialReport } from "./financial-reports";

/**
 * Generate PDF for monthly financial report
 */
export const generateMonthlyReportPDF: RequestHandler = async (req: any, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    console.log(`📄 Generating PDF financial report for ${targetMonth}/${targetYear}`);

    // Get the financial report data
    let reportData: any;
    
    // Create a mock request/response to get the data
    const mockReq = { ...req, query: { month: targetMonth, year: targetYear } };
    const mockRes = {
      json: (data: any) => {
        reportData = data.data;
      }
    };

    await getMonthlyFinancialReport(mockReq as any, mockRes as any);

    if (!reportData) {
      return res.status(500).json({
        success: false,
        error: 'Failed to generate report data'
      });
    }

    // Generate PDF content using simple HTML-to-PDF approach
    const pdfContent = generateFinancialReportHTML(reportData);
    
    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="rapport_financier_${targetMonth}_${targetYear}.pdf"`);
    
    // For now, return HTML content that can be converted to PDF by the client
    // In a production environment, you would use a library like puppeteer or jsPDF
    res.setHeader('Content-Type', 'text/html');
    res.send(pdfContent);

  } catch (error) {
    console.error('Error generating PDF report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate PDF report'
    });
  }
};

/**
 * Generate HTML content for financial report
 */
function generateFinancialReportHTML(reportData: any): string {
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport Financier Mensuel - ${monthNames[reportData.month - 1]} ${reportData.year}</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8f9fa;
            color: #333;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 10px;
        }
        .company-logo {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
        }
        .report-title {
            font-size: 20px;
            margin-bottom: 5px;
        }
        .report-subtitle {
            font-size: 14px;
            opacity: 0.9;
        }
        .summary-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .summary-card {
            background: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            text-align: center;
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
            color: #2c3e50;
            margin-bottom: 5px;
        }
        .summary-card .subtitle {
            font-size: 12px;
            color: #666;
        }
        .section {
            background: white;
            margin-bottom: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .section-header {
            background: #f1f3f4;
            padding: 15px 20px;
            border-bottom: 1px solid #e0e0e0;
        }
        .section-title {
            margin: 0;
            font-size: 18px;
            color: #2c3e50;
        }
        .section-content {
            padding: 20px;
        }
        .table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
        }
        .table th,
        .table td {
            padding: 12px 15px;
            text-align: left;
            border-bottom: 1px solid #e0e0e0;
        }
        .table th {
            background-color: #f8f9fa;
            font-weight: 600;
            color: #2c3e50;
            text-transform: uppercase;
            font-size: 12px;
            letter-spacing: 1px;
        }
        .table tr:hover {
            background-color: #f8f9fa;
        }
        .rank {
            display: inline-block;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: #007bff;
            color: white;
            text-align: center;
            line-height: 24px;
            font-size: 12px;
            font-weight: bold;
            margin-right: 10px;
        }
        .rank.gold { background: #ffd700; color: #333; }
        .rank.silver { background: #c0c0c0; color: #333; }
        .rank.bronze { background: #cd7f32; }
        .progress-bar {
            background: #e9ecef;
            height: 6px;
            border-radius: 3px;
            overflow: hidden;
            margin-top: 5px;
        }
        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #28a745, #20c997);
            transition: width 0.3s ease;
        }
        .payment-type-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-top: 15px;
        }
        .payment-type-item {
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            text-align: center;
        }
        .payment-type-item .type {
            font-weight: 600;
            color: #2c3e50;
            margin-bottom: 5px;
        }
        .payment-type-item .amount {
            font-size: 18px;
            font-weight: bold;
            color: #007bff;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding: 20px;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .footer-text {
            color: #666;
            font-size: 12px;
        }
        .highlight {
            background: linear-gradient(120deg, #a8edea 0%, #fed6e3 100%);
            padding: 2px 6px;
            border-radius: 4px;
        }
        @media print {
            body { background-color: white; }
            .summary-cards { grid-template-columns: repeat(2, 1fr); }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="company-logo">CALEX'OPTIC</div>
        <div class="report-title">Rapport Financier Mensuel</div>
        <div class="report-subtitle">
            ${monthNames[reportData.month - 1]} ${reportData.year} • 
            Généré le ${new Date().toLocaleDateString('fr-FR')}
        </div>
    </div>

    <div class="summary-cards">
        <div class="summary-card">
            <h3>Chiffre d'Affaires Total</h3>
            <div class="value">${formatCurrency(reportData.totalRevenue)}</div>
            <div class="subtitle">Revenus du mois</div>
        </div>
        <div class="summary-card">
            <h3>Paiements Directs</h3>
            <div class="value">${formatCurrency(reportData.directPaymentsRevenue)}</div>
            <div class="subtitle">${reportData.totalPayments} transactions</div>
        </div>
        <div class="summary-card">
            <h3>Revenus Assurance</h3>
            <div class="value">${formatCurrency(reportData.insuranceRevenue)}</div>
            <div class="subtitle">${reportData.totalInsuranceClaims} bons reçus</div>
        </div>
        <div class="summary-card">
            <h3>Commerciaux Actifs</h3>
            <div class="value">${reportData.totalCommercials}</div>
            <div class="subtitle">Équipe commerciale</div>
        </div>
        <div class="summary-card">
            <h3>Moyenne par Commercial</h3>
            <div class="value">${formatCurrency(reportData.averageRevenuePerCommercial)}</div>
            <div class="subtitle">CA moyen</div>
        </div>
    </div>

    <div class="section">
        <div class="section-header">
            <h2 class="section-title">🏆 Performance des Commerciaux</h2>
        </div>
        <div class="section-content">
            <table class="table">
                <thead>
                    <tr>
                        <th>Rang</th>
                        <th>Commercial</th>
                        <th>Email</th>
                        <th>CA Total</th>
                        <th>Paiements Directs</th>
                        <th>Assurance</th>
                        <th>Transactions</th>
                        <th>Objectif</th>
                        <th>Réalisation</th>
                    </tr>
                </thead>
                <tbody>
                    ${reportData.commercialBreakdown.map((commercial: any, index: number) => `
                        <tr>
                            <td>
                                <span class="rank ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}">${index + 1}</span>
                            </td>
                            <td><strong>${commercial.firstName} ${commercial.lastName}</strong></td>
                            <td>${commercial.email}</td>
                            <td><strong>${formatCurrency(commercial.totalRevenue)}</strong></td>
                            <td>${formatCurrency(commercial.directPayments)}<br><small>${commercial.totalPayments} pmt</small></td>
                            <td>${formatCurrency(commercial.insuranceRevenue)}<br><small>${commercial.totalInsuranceClaims} bons</small></td>
                            <td>${commercial.totalPayments + commercial.totalInsuranceClaims}</td>
                            <td>${formatCurrency(commercial.monthlyObjective)}</td>
                            <td>
                                <div>${formatPercentage(commercial.objectiveCompletion)}</div>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${Math.min(commercial.objectiveCompletion, 100)}%"></div>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    </div>

    ${reportData.topCommercial ? `
    <div class="section">
        <div class="section-header">
            <h2 class="section-title">⭐ Commercial du Mois</h2>
        </div>
        <div class="section-content">
            <div style="text-align: center; padding: 20px;">
                <h3 style="color: #2c3e50; margin-bottom: 10px;">
                    🎯 <span class="highlight">${reportData.topCommercial.firstName} ${reportData.topCommercial.lastName}</span>
                </h3>
                <p style="color: #666; margin-bottom: 20px;">${reportData.topCommercial.email}</p>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px; max-width: 700px; margin: 0 auto;">
                    <div style="text-align: center;">
                        <div style="font-size: 18px; font-weight: bold; color: #28a745;">${formatCurrency(reportData.topCommercial.totalRevenue)}</div>
                        <div style="font-size: 12px; color: #666;">CA Total</div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 18px; font-weight: bold; color: #007bff;">${formatCurrency(reportData.topCommercial.directPayments)}</div>
                        <div style="font-size: 12px; color: #666;">Paiements Directs</div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 18px; font-weight: bold; color: #6f42c1;">${formatCurrency(reportData.topCommercial.insuranceRevenue)}</div>
                        <div style="font-size: 12px; color: #666;">Assurance</div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 18px; font-weight: bold; color: #20c997;">${reportData.topCommercial.totalPayments + reportData.topCommercial.totalInsuranceClaims}</div>
                        <div style="font-size: 12px; color: #666;">Transactions</div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 18px; font-weight: bold; color: #ffc107;">${formatPercentage(reportData.topCommercial.objectiveCompletion)}</div>
                        <div style="font-size: 12px; color: #666;">Objectif Atteint</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    ` : ''}

    <div class="section">
        <div class="section-header">
            <h2 class="section-title">💳 Répartition par Type de Paiement Direct</h2>
        </div>
        <div class="section-content">
            <div style="text-align: center; margin-bottom: 20px; padding: 15px; background: linear-gradient(135deg, #e3f2fd, #bbdefb); border-radius: 10px;">
                <h4 style="margin: 0; color: #1976d2;">Total Paiements Directs: ${formatCurrency(reportData.directPaymentsRevenue)}</h4>
            </div>
            <div class="payment-type-grid">
                ${Object.entries(reportData.paymentsByType).map(([type, amount]: [string, any]) => `
                    <div class="payment-type-item">
                        <div class="type">${type}</div>
                        <div class="amount">${formatCurrency(amount)}</div>
                    </div>
                `).join('')}
            </div>
        </div>
    </div>

    <div class="section">
        <div class="section-header">
            <h2 class="section-title">🛡️ Revenus d'Assurance</h2>
        </div>
        <div class="section-content">
            <div style="text-align: center; margin-bottom: 20px; padding: 15px; background: linear-gradient(135deg, #f3e5f5, #e1bee7); border-radius: 10px;">
                <h4 style="margin: 0; color: #7b1fa2;">Total Assurance: ${formatCurrency(reportData.insuranceRevenue)}</h4>
                <p style="margin: 5px 0 0 0; color: #8e24aa; font-size: 14px;">${reportData.totalInsuranceClaims} bons reçus approuvés</p>
            </div>
            <div class="payment-type-grid">
                ${Object.entries(reportData.insuranceByType || {}).map(([type, amount]: [string, any]) => `
                    <div class="payment-type-item" style="background: linear-gradient(135deg, #f3e5f5, #e8eaf6);">
                        <div class="type">${type}</div>
                        <div class="amount" style="color: #7b1fa2;">${formatCurrency(amount)}</div>
                    </div>
                `).join('')}
                ${Object.keys(reportData.insuranceByType || {}).length === 0 ? `
                    <div style="text-align: center; padding: 30px; color: #666;">
                        <p>Aucun bon d'assurance traité ce mois</p>
                    </div>
                ` : ''}
            </div>

            <div style="margin-top: 20px; padding: 15px; background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px;">
                <h5 style="margin: 0 0 10px 0; color: #856404;">📋 Information Importante</h5>
                <p style="margin: 0; color: #856404; font-size: 14px;">
                    Les revenus d'assurance correspondent aux bons reçus approuvés et traités.
                    Ces montants sont attribués aux commerciaux qui ont converti les prospects initiaux en patients.
                    Le calcul du chiffre d'affaires total inclut les paiements directs ET les revenus d'assurance.
                </p>
            </div>
        </div>
    </div>

    <div class="footer">
        <div class="footer-text">
            <strong>CALEX'OPTIC</strong> • Rapport généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}
            <br>
            Ce rapport contient des informations confidentielles destinées à un usage interne uniquement.
        </div>
    </div>

    <script>
        // Auto-print when loaded (for PDF generation)
        window.onload = function() {
            setTimeout(function() {
                window.print();
            }, 1000);
        }
    </script>
</body>
</html>
  `;
}

/**
 * Generate PDF for commercial individual report
 */
export const generateCommercialReportPDF: RequestHandler = async (req: any, res) => {
  try {
    const { commercialId, month, year } = req.query;
    
    if (!commercialId) {
      return res.status(400).json({
        success: false,
        error: 'Commercial ID is required'
      });
    }

    console.log(`📊 Generating individual commercial report PDF for ${commercialId}`);

    // For now, return a simple HTML response
    // In production, you would generate a proper PDF
    res.setHeader('Content-Type', 'text/html');
    res.send(`
    <html>
      <head>
        <title>Rapport Commercial Individuel</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; margin-bottom: 30px; }
          .title { color: #2c3e50; font-size: 24px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">Rapport Commercial Individuel</h1>
          <p>Commercial ID: ${commercialId}</p>
          <p>Période: ${month}/${year}</p>
        </div>
        <p>Ce rapport détaillé sera disponible prochainement.</p>
      </body>
    </html>
    `);

  } catch (error) {
    console.error('Error generating commercial report PDF:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate commercial report PDF'
    });
  }
};
