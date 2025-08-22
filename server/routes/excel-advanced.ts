import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import ExcelJS from 'exceljs';
import prisma from "../lib/prisma";
import { withDataSync } from "../lib/data-sync";

// Export patients to Excel with ExcelJS
export const exportPatientsToExcelAdvanced: RequestHandler = async (req: any, res) => {
  try {
    console.log('📊 Exporting patients to Excel with ExcelJS');

    const result = await withDataSync(
      async () => {
        // Get patients from database
        const patients = await prisma.patient.findMany({
          include: {
            insuranceInfo: true,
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
                        supplier: true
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
            workflowSteps: {
              orderBy: { createdAt: 'desc' },
              take: 1
            }
          },
          orderBy: { createdAt: 'desc' }
        });

        return patients;
      },
      async () => {
        // Fallback: mock data
        return [
          {
            id: '1',
            firstName: 'Jean',
            lastName: 'Dupont',
            email: 'jean.dupont@email.com',
            phone: '+237612345678',
            city: 'Douala',
            isInsured: true,
            createdAt: new Date(),
            insuranceInfo: {
              company: 'MGEN',
              membershipNumber: 'MG123456'
            },
            consultations: [],
            payments: [],
            salesRep: null,
            workflowSteps: []
          }
        ];
      },
      'export_patients_excel'
    );

    // Create workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CALEX\'OPTIC';
    workbook.lastModifiedBy = req.user.email;
    workbook.created = new Date();

    // Main patients sheet
    const patientsSheet = workbook.addWorksheet('Patients', {
      properties: {
        tabColor: { argb: 'FF0000FF' }
      }
    });

    // Define columns for patients sheet
    patientsSheet.columns = [
      { header: 'ID', key: 'id', width: 15 },
      { header: 'Prénom', key: 'firstName', width: 15 },
      { header: 'Nom', key: 'lastName', width: 15 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Téléphone', key: 'phone', width: 15 },
      { header: 'Date de naissance', key: 'dateOfBirth', width: 15 },
      { header: 'Âge', key: 'age', width: 10 },
      { header: 'Ville', key: 'city', width: 15 },
      { header: 'Quartier', key: 'neighborhood', width: 15 },
      { header: 'Assuré', key: 'isInsured', width: 10 },
      { header: 'Compagnie Assurance', key: 'insuranceCompany', width: 20 },
      { header: 'N° Adhérent', key: 'membershipNumber', width: 15 },
      { header: 'Commercial', key: 'salesRep', width: 20 },
      { header: 'Dernière consultation', key: 'lastConsultation', width: 18 },
      { header: 'Statut workflow', key: 'workflowStatus', width: 15 },
      { header: 'Total paiements', key: 'totalPayments', width: 15 },
      { header: 'Date création', key: 'createdAt', width: 15 }
    ];

    // Style header row
    const headerRow = patientsSheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF366092' }
    };
    headerRow.alignment = { horizontal: 'center' };

    // Add patient data
    result.result.forEach((patient: any) => {
      const lastConsultation = patient.consultations.length > 0 
        ? patient.consultations[patient.consultations.length - 1].date
        : null;
      
      const lastWorkflowStep = patient.workflowSteps.length > 0
        ? patient.workflowSteps[0].step
        : 'NON_DÉFINI';

      const totalPayments = patient.payments.reduce((sum: number, payment: any) => 
        sum + parseFloat(payment.amountPaid || 0), 0);

      patientsSheet.addRow({
        id: patient.id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email || '',
        phone: patient.phone,
        dateOfBirth: patient.dateOfBirth ? new Date(patient.dateOfBirth) : '',
        age: patient.age || '',
        city: patient.city,
        neighborhood: patient.neighborhood || '',
        isInsured: patient.isInsured ? 'Oui' : 'Non',
        insuranceCompany: patient.insuranceInfo?.company || '',
        membershipNumber: patient.insuranceInfo?.membershipNumber || '',
        salesRep: patient.salesRep ? `${patient.salesRep.firstName} ${patient.salesRep.lastName}` : '',
        lastConsultation: lastConsultation ? new Date(lastConsultation) : '',
        workflowStatus: lastWorkflowStep,
        totalPayments: totalPayments,
        createdAt: new Date(patient.createdAt)
      });
    });

    // Auto-fit columns
    patientsSheet.columns.forEach(column => {
      if (column.header === 'Email') column.width = 30;
      if (column.header === 'Date de naissance' || column.header === 'Date création' || column.header === 'Dernière consultation') {
        // Format date columns
        const colLetter = column.letter;
        if (colLetter) {
          patientsSheet.getColumn(colLetter).numFmt = 'dd/mm/yyyy';
        }
      }
    });

    // Add consultations sheet
    const consultationsSheet = workbook.addWorksheet('Consultations');
    consultationsSheet.columns = [
      { header: 'ID Consultation', key: 'consultationId', width: 15 },
      { header: 'Patient', key: 'patientName', width: 25 },
      { header: 'Médecin', key: 'doctorName', width: 20 },
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Statut', key: 'status', width: 15 },
      { header: 'Notes médicales', key: 'medicalNotes', width: 40 }
    ];

    // Style consultations header
    const consultHeaderRow = consultationsSheet.getRow(1);
    consultHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    consultHeaderRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF28a745' }
    };

    // Add consultation data
    result.result.forEach((patient: any) => {
      patient.consultations.forEach((consultation: any) => {
        consultationsSheet.addRow({
          consultationId: consultation.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          doctorName: `${consultation.doctor.firstName} ${consultation.doctor.lastName}`,
          date: new Date(consultation.date),
          status: consultation.status,
          medicalNotes: consultation.medicalNotes || ''
        });
      });
    });

    // Add payments sheet
    const paymentsSheet = workbook.addWorksheet('Paiements');
    paymentsSheet.columns = [
      { header: 'ID Paiement', key: 'paymentId', width: 15 },
      { header: 'Patient', key: 'patientName', width: 25 },
      { header: 'Montant total', key: 'amount', width: 15 },
      { header: 'Montant payé', key: 'amountPaid', width: 15 },
      { header: 'Reste à payer', key: 'remainingAmount', width: 15 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Statut', key: 'status', width: 15 },
      { header: 'Date paiement', key: 'paymentDate', width: 15 }
    ];

    // Style payments header
    const paymentHeaderRow = paymentsSheet.getRow(1);
    paymentHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    paymentHeaderRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF17a2b8' }
    };

    // Add payment data
    result.result.forEach((patient: any) => {
      patient.payments.forEach((payment: any) => {
        paymentsSheet.addRow({
          paymentId: payment.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          amount: parseFloat(payment.amount),
          amountPaid: parseFloat(payment.amountPaid || 0),
          remainingAmount: parseFloat(payment.remainingAmount || 0),
          type: payment.type,
          status: payment.status,
          paymentDate: payment.paymentDate ? new Date(payment.paymentDate) : ''
        });
      });
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Set response headers
    const fileName = `patients_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', buffer.length);

    console.log(`✅ Excel export generated: ${fileName} (${buffer.length} bytes)`);

    res.send(buffer);

  } catch (error) {
    console.error('Error exporting to Excel:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export to Excel'
    });
  }
};

// Import patients from Excel with ExcelJS
export const importPatientsFromExcelAdvanced: RequestHandler = async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    console.log('📥 Importing patients from Excel with ExcelJS');

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);

    const worksheet = workbook.getWorksheet('Patients') || workbook.getWorksheet(1);

    if (!worksheet) {
      return res.status(400).json({
        success: false,
        error: 'No valid worksheet found'
      });
    }

    const patients: any[] = [];
    const errors: string[] = [];
    let processedRows = 0;

    // Process each row (skip header)
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header

      try {
        const patientData = {
          firstName: row.getCell(2).text?.trim(),
          lastName: row.getCell(3).text?.trim(),
          email: row.getCell(4).text?.trim() || null,
          phone: row.getCell(5).text?.trim(),
          dateOfBirth: row.getCell(6).value ? new Date(row.getCell(6).value as string) : null,
          age: row.getCell(7).value ? parseInt(row.getCell(7).text) : null,
          city: row.getCell(8).text?.trim(),
          neighborhood: row.getCell(9).text?.trim() || null,
          isInsured: row.getCell(10).text?.toLowerCase() === 'oui',
          insuranceCompany: row.getCell(11).text?.trim() || null,
          membershipNumber: row.getCell(12).text?.trim() || null
        };

        // Validate required fields
        if (!patientData.firstName || !patientData.lastName || !patientData.phone) {
          errors.push(`Ligne ${rowNumber}: Prénom, nom et téléphone sont requis`);
          return;
        }

        // Validate phone format
        if (!/^\+?[0-9\s-]{8,}$/.test(patientData.phone)) {
          errors.push(`Ligne ${rowNumber}: Format de téléphone invalide`);
          return;
        }

        patients.push(patientData);
        processedRows++;

      } catch (error) {
        errors.push(`Ligne ${rowNumber}: Erreur de traitement - ${error.message}`);
      }
    });

    if (errors.length > 0 && patients.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Aucune donnée valide trouvée',
        details: errors.slice(0, 10) // Limit to first 10 errors
      });
    }

    // Import patients to database
    const result = await withDataSync(
      async () => {
        const createdPatients = [];
        const importErrors = [];

        for (const patientData of patients) {
          try {
            // Check if patient already exists
            const existingPatient = await prisma.patient.findFirst({
              where: {
                OR: [
                  { 
                    AND: [
                      { firstName: patientData.firstName },
                      { lastName: patientData.lastName },
                      { phone: patientData.phone }
                    ]
                  },
                  { email: patientData.email }
                ].filter(condition => condition !== null)
              }
            });

            if (existingPatient) {
              importErrors.push(`Patient ${patientData.firstName} ${patientData.lastName} existe déjà`);
              continue;
            }

            // Create patient
            const patient = await prisma.patient.create({
              data: {
                firstName: patientData.firstName,
                lastName: patientData.lastName,
                email: patientData.email,
                phone: patientData.phone,
                dateOfBirth: patientData.dateOfBirth,
                age: patientData.age,
                city: patientData.city,
                neighborhood: patientData.neighborhood,
                isInsured: patientData.isInsured,
                acquisitionSource: 'DIRECT',
                isActive: true
              }
            });

            // Create insurance info if provided
            if (patientData.isInsured && (patientData.insuranceCompany || patientData.membershipNumber)) {
              await prisma.insuranceInfo.create({
                data: {
                  patientId: patient.id,
                  company: patientData.insuranceCompany || 'Non spécifié',
                  employerCompany: patientData.employerCompany || null,
                  membershipNumber: patientData.membershipNumber || '',
                  principalInsuredName: `${patientData.firstName} ${patientData.lastName}`
                }
              });
            }

            // Create initial workflow step
            await prisma.patientWorkflowStep.create({
              data: {
                patientId: patient.id,
                step: 'PATIENT_CREATED',
                status: 'COMPLETED',
                notes: 'Patient importé depuis Excel',
                performedBy: req.user.id,
                completedAt: new Date()
              }
            });

            createdPatients.push(patient);

          } catch (error) {
            importErrors.push(`Erreur lors de la création de ${patientData.firstName} ${patientData.lastName}: ${error.message}`);
          }
        }

        return { createdPatients, importErrors };
      },
      async () => {
        // Fallback: simulate import
        return {
          createdPatients: patients.map((p, index) => ({
            id: `fallback_${Date.now()}_${index}`,
            ...p,
            createdAt: new Date()
          })),
          importErrors: []
        };
      },
      'import_patients_excel'
    );

    console.log(`✅ Excel import completed: ${result.result.createdPatients.length} patients created`);

    res.json({
      success: true,
      data: {
        imported: result.result.createdPatients.length,
        errors: [...errors, ...result.result.importErrors],
        patients: result.result.createdPatients
      },
      message: `${result.result.createdPatients.length} patients importés avec succès`,
      source: result.source
    });

  } catch (error) {
    console.error('Error importing from Excel:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to import from Excel'
    });
  }
};

// Generate Excel template for import
export const generateExcelTemplate: RequestHandler = async (req: any, res) => {
  try {
    console.log('📋 Generating Excel template');

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CALEX\'OPTIC';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Modèle Patients');

    // Define columns
    worksheet.columns = [
      { header: 'ID (à ignorer)', key: 'id', width: 15 },
      { header: 'Prénom *', key: 'firstName', width: 15 },
      { header: 'Nom *', key: 'lastName', width: 15 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Téléphone *', key: 'phone', width: 15 },
      { header: 'Date de naissance', key: 'dateOfBirth', width: 15 },
      { header: 'Âge', key: 'age', width: 10 },
      { header: 'Ville', key: 'city', width: 15 },
      { header: 'Quartier', key: 'neighborhood', width: 15 },
      { header: 'Assuré (Oui/Non)', key: 'isInsured', width: 15 },
      { header: 'Compagnie Assurance', key: 'insuranceCompany', width: 20 },
      { header: 'N° Adhérent', key: 'membershipNumber', width: 15 }
    ];

    // Style header
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF366092' }
    };
    headerRow.alignment = { horizontal: 'center' };

    // Add example data
    worksheet.addRow({
      id: 'AUTO',
      firstName: 'Jean',
      lastName: 'Dupont',
      email: 'jean.dupont@email.com',
      phone: '+237612345678',
      dateOfBirth: '1985-05-15',
      age: 39,
      city: 'Douala',
      neighborhood: 'Bonanjo',
      isInsured: 'Oui',
      insuranceCompany: 'MGEN',
      membershipNumber: 'MG123456'
    });

    worksheet.addRow({
      id: 'AUTO',
      firstName: 'Marie',
      lastName: 'Kouam',
      email: 'marie.kouam@email.com',
      phone: '+237677889900',
      dateOfBirth: '1990-12-08',
      age: 34,
      city: 'Yaoundé',
      neighborhood: 'Mfoundi',
      isInsured: 'Non',
      insuranceCompany: '',
      membershipNumber: ''
    });

    // Add instructions sheet
    const instructionsSheet = workbook.addWorksheet('Instructions');
    instructionsSheet.columns = [
      { header: 'Instructions d\'importation', key: 'instructions', width: 80 }
    ];

    const instructions = [
      'INSTRUCTIONS POUR L\'IMPORTATION DES PATIENTS',
      '',
      '1. Utilisez l\'onglet "Modèle Patients" pour saisir vos données',
      '2. Les champs marqués * sont obligatoires',
      '3. Formats acceptés:',
      '   - Date de naissance: AAAA-MM-JJ (ex: 1985-05-15)',
      '   - Téléphone: +237XXXXXXXXX ou format local',
      '   - Assuré: "Oui" ou "Non"',
      '',
      '4. Conseils:',
      '   - Ne modifiez pas les en-têtes des colonnes',
      '   - Supprimez les lignes d\'exemple avant l\'importation',
      '   - Vérifiez les doublons avant l\'importation',
      '',
      '5. Limites:',
      '   - Maximum 1000 patients par fichier',
      '   - Taille maximale du fichier: 10MB',
      '',
      'Pour toute question, contactez l\'administrateur système.'
    ];

    instructions.forEach((instruction, index) => {
      const row = instructionsSheet.addRow({ instructions: instruction });
      if (index === 0) {
        row.font = { bold: true, size: 14 };
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE3F2FD' }
        };
      }
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Set response headers
    const fileName = `modele_import_patients_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', buffer.length);

    console.log(`✅ Excel template generated: ${fileName}`);

    res.send(buffer);

  } catch (error) {
    console.error('Error generating Excel template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate Excel template'
    });
  }
};
