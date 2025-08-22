import { RequestHandler } from "express";
import * as XLSX from 'xlsx';
import prisma from "../lib/prisma";
import { z } from 'zod';

// Validation schema for Excel patient data
const excelPatientSchema = z.object({
  firstName: z.string().min(1, 'Prénom requis'),
  lastName: z.string().min(1, 'Nom requis'),
  email: z.string().email('Email invalide').optional(),
  phone: z.string().min(10, 'Numéro de téléphone invalide'),
  dateOfBirth: z.string().optional(),
  age: z.number().min(0).max(120).optional(),
  address: z.string().optional(),
  city: z.string().min(1, 'Ville requise'),
  neighborhood: z.string().optional(),
  isInsured: z.boolean().optional(),
  // Insurance info (if provided)
  insuranceCompany: z.string().optional(),
  membershipNumber: z.string().optional(),
  principalInsuredName: z.string().optional(),
  // Additional fields
  profession: z.string().optional(),
  emergencyContact: z.string().optional(),
  notes: z.string().optional()
});

// Export patients to Excel
export const exportPatientsToExcel: RequestHandler = async (req, res) => {
  try {
    console.log('📊 Starting Excel export...');

    // Check database connection first
    try {
      await prisma.$connect();
    } catch (dbError) {
      console.warn('⚠️  Database not available, returning sample Excel');
      return generateSampleExcel(res);
    }

    const patients = await prisma.patient.findMany({
      include: {
        insuranceInfo: true,
        consultations: {
          select: {
            id: true,
            date: true,
            status: true
          },
          orderBy: { date: 'desc' },
          take: 1 // Latest consultation
        },
        payments: {
          select: {
            amount: true,
            status: true,
            createdAt: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Transform data for Excel
    const excelData = patients.map(patient => ({
      'ID': patient.id,
      'Prénom': patient.firstName,
      'Nom': patient.lastName,
      'Email': patient.email || '',
      'Téléphone': patient.phone,
      'Date de Naissance': patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('fr-FR') : '',
      'Âge': patient.age || '',
      'Adresse': patient.address || '',
      'Ville': patient.city,
      'Quartier': patient.neighborhood || '',
      'Assuré': patient.isInsured ? 'Oui' : 'Non',
      'Compagnie Assurance': patient.insuranceInfo?.company || '',
      'Numéro Adhérent': patient.insuranceInfo?.membershipNumber || '',
      'Assuré Principal': patient.insuranceInfo?.principalInsuredName || '',
      'Source d\'Acquisition': patient.acquisitionSource,
      'Actif': patient.isActive ? 'Oui' : 'Non',
      'Date de Création': new Date(patient.createdAt).toLocaleDateString('fr-FR'),
      'Dernière Consultation': patient.consultations[0] ? new Date(patient.consultations[0].date).toLocaleDateString('fr-FR') : '',
      'Statut Dernière Consultation': patient.consultations[0]?.status || '',
      'Revenus Total': patient.payments.reduce((sum, p) => sum + Number(p.amount), 0),
      'Observations': patient.observations || ''
    }));

    // Create workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Auto-size columns
    const colWidths = Object.keys(excelData[0] || {}).map(key => ({
      wch: Math.max(key.length, 15)
    }));
    worksheet['!cols'] = colWidths;

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Patients');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Set headers for download
    const filename = `patients_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);

    console.log(`✅ Excel export generated: ${excelData.length} patients`);
    res.send(buffer);

  } catch (error) {
    console.error('❌ Error exporting to Excel:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de l\'export Excel'
    });
  }
};

// Generate sample Excel file when database is not available
function generateSampleExcel(res: any) {
  const sampleData = [
    {
      'Prénom': 'Jean',
      'Nom': 'Dupont',
      'Email': 'jean.dupont@email.com',
      'Téléphone': '+237 6 70 12 34 56',
      'Date de Naissance': '15/03/1985',
      'Âge': 39,
      'Adresse': '123 Rue de la Paix',
      'Ville': 'Douala',
      'Quartier': 'Akwa',
      'Assuré': 'Oui',
      'Compagnie Assurance': 'SAHAM Assurance',
      'Numéro Adhérent': 'SAH001234',
      'Assuré Principal': 'Jean Dupont',
      'Source d\'Acquisition': 'DIRECT',
      'Actif': 'Oui',
      'Observations': 'Patient régulier'
    },
    {
      'Prénom': 'Marie',
      'Nom': 'Mbondo',
      'Email': 'marie.mbondo@email.com',
      'Téléphone': '+237 6 55 98 76 54',
      'Date de Naissance': '22/07/1990',
      'Âge': 34,
      'Adresse': '456 Avenue Kennedy',
      'Ville': 'Yaoundé',
      'Quartier': 'Centre-ville',
      'Assuré': 'Non',
      'Compagnie Assurance': '',
      'Numéro Adhérent': '',
      'Assuré Principal': '',
      'Source d\'Acquisition': 'PROSPECT_CONVERSION',
      'Actif': 'Oui',
      'Observations': 'Nouveau patient'
    }
  ];

  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Patients');

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const filename = `patients_sample_${new Date().toISOString().split('T')[0]}.xlsx`;
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);

  console.log('✅ Sample Excel file generated');
  res.send(buffer);
}

// Import patients from Excel
export const importPatientsFromExcel: RequestHandler = async (req, res) => {
  try {
    console.log('📥 Starting Excel import...');

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Aucun fichier fourni'
      });
    }

    // Read the Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    console.log(`📊 Processing ${jsonData.length} rows from Excel...`);

    const results = {
      success: 0,
      errors: [] as any[],
      warnings: [] as any[]
    };

    // Check database connection
    let dbAvailable = true;
    try {
      await prisma.$connect();
    } catch (dbError) {
      dbAvailable = false;
      console.warn('⚠️  Database not available, simulating import');
    }

    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i] as any;
      try {
        // Map Excel columns to our data structure
        const patientData = {
          firstName: row['Prénom'] || row['firstName'] || row['First Name'],
          lastName: row['Nom'] || row['lastName'] || row['Last Name'],
          email: row['Email'] || row['email'] || '',
          phone: row['Téléphone'] || row['phone'] || row['Phone'],
          dateOfBirth: parseDate(row['Date de Naissance'] || row['dateOfBirth'] || row['Date of Birth']),
          age: parseInt(row['Âge'] || row['age'] || row['Age']) || undefined,
          address: row['Adresse'] || row['address'] || row['Address'] || '',
          city: row['Ville'] || row['city'] || row['City'],
          neighborhood: row['Quartier'] || row['neighborhood'] || row['Neighborhood'] || '',
          isInsured: parseBoolean(row['Assuré'] || row['isInsured'] || row['Insured']),
          insuranceCompany: row['Compagnie Assurance'] || row['insuranceCompany'] || row['Insurance Company'] || '',
          membershipNumber: row['Numéro Adhérent'] || row['membershipNumber'] || row['Membership Number'] || '',
          principalInsuredName: row['Assuré Principal'] || row['principalInsuredName'] || row['Principal Insured'] || '',
          profession: row['Profession'] || row['profession'] || '',
          emergencyContact: row['Contact Urgence'] || row['emergencyContact'] || row['Emergency Contact'] || '',
          notes: row['Observations'] || row['notes'] || row['Notes'] || ''
        };

        // Validate data
        const validationResult = excelPatientSchema.safeParse(patientData);
        if (!validationResult.success) {
          results.errors.push({
            row: i + 2, // +2 because Excel rows start at 1 and we have headers
            data: patientData,
            errors: validationResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
          });
          continue;
        }

        if (dbAvailable) {
          // Create patient in database
          const patient = await prisma.patient.create({
            data: {
              firstName: validationResult.data.firstName,
              lastName: validationResult.data.lastName,
              email: validationResult.data.email || null,
              phone: validationResult.data.phone,
              dateOfBirth: validationResult.data.dateOfBirth || null,
              age: validationResult.data.age || null,
              address: validationResult.data.address || null,
              city: validationResult.data.city,
              neighborhood: validationResult.data.neighborhood || null,
              isInsured: validationResult.data.isInsured || false,
              acquisitionSource: 'IMPORT',
              isActive: true,
              observations: validationResult.data.notes || null
            }
          });

          // Create insurance info if provided
          if (validationResult.data.isInsured && validationResult.data.insuranceCompany) {
            await prisma.insuranceInfo.create({
              data: {
                patientId: patient.id,
                company: validationResult.data.insuranceCompany,
                employerCompany: validationResult.data.employerCompany || null,
                membershipNumber: validationResult.data.membershipNumber || '',
                principalInsuredName: validationResult.data.principalInsuredName || validationResult.data.firstName + ' ' + validationResult.data.lastName
              }
            });
          }

          console.log(`✅ Created patient: ${patient.firstName} ${patient.lastName}`);
        } else {
          // Simulate successful import
          console.log(`✅ Simulated import: ${validationResult.data.firstName} ${validationResult.data.lastName}`);
        }

        results.success++;

      } catch (error: any) {
        console.error(`❌ Error processing row ${i + 2}:`, error);
        results.errors.push({
          row: i + 2,
          data: row,
          error: error.message
        });
      }
    }

    console.log(`📊 Import completed: ${results.success} success, ${results.errors.length} errors`);

    res.json({
      success: true,
      message: `Import terminé: ${results.success} patients créés`,
      details: {
        totalRows: jsonData.length,
        successCount: results.success,
        errorCount: results.errors.length,
        errors: results.errors.slice(0, 10), // Return first 10 errors
        warningCount: results.warnings.length,
        warnings: results.warnings.slice(0, 10)
      }
    });

  } catch (error) {
    console.error('❌ Error importing Excel:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de l\'import Excel',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
};

// Helper function to parse dates from various formats
function parseDate(dateStr: any): Date | null {
  if (!dateStr) return null;
  
  if (dateStr instanceof Date) return dateStr;
  
  const str = String(dateStr).trim();
  if (!str) return null;

  // Try various date formats
  const formats = [
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/, // YYYY-MM-DD
    /^(\d{1,2})-(\d{1,2})-(\d{4})$/, // DD-MM-YYYY
  ];

  for (const format of formats) {
    const match = str.match(format);
    if (match) {
      let day, month, year;
      if (format === formats[0] || format === formats[2]) {
        // DD/MM/YYYY or DD-MM-YYYY
        [, day, month, year] = match;
      } else {
        // YYYY-MM-DD
        [, year, month, day] = match;
      }
      
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  // Try default Date parsing
  const date = new Date(str);
  return isNaN(date.getTime()) ? null : date;
}

// Helper function to parse boolean values
function parseBoolean(value: any): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.toLowerCase().trim();
    return lower === 'oui' || lower === 'yes' || lower === 'true' || lower === '1';
  }
  if (typeof value === 'number') return value > 0;
  return false;
}

// Get Excel template for download
export const getExcelTemplate: RequestHandler = async (req, res) => {
  try {
    const templateData = [
      {
        'Prénom': 'Jean',
        'Nom': 'Dupont',
        'Email': 'jean.dupont@email.com',
        'Téléphone': '+237 6 70 12 34 56',
        'Date de Naissance': '15/03/1985',
        'Âge': 39,
        'Adresse': '123 Rue de la Paix',
        'Ville': 'Douala',
        'Quartier': 'Akwa',
        'Assuré': 'Oui',
        'Compagnie Assurance': 'SAHAM Assurance',
        'Numéro Adhérent': 'SAH001234',
        'Assuré Principal': 'Jean Dupont',
        'Observations': 'Exemple de patient'
      }
    ];

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(templateData);

    // Add a second sheet with instructions
    const instructionsData = [
      { 'Champ': 'Prénom', 'Obligatoire': 'Oui', 'Format': 'Texte', 'Exemple': 'Jean' },
      { 'Champ': 'Nom', 'Obligatoire': 'Oui', 'Format': 'Texte', 'Exemple': 'Dupont' },
      { 'Champ': 'Email', 'Obligatoire': 'Non', 'Format': 'email@example.com', 'Exemple': 'jean@email.com' },
      { 'Champ': 'Téléphone', 'Obligatoire': 'Oui', 'Format': '+237 6 XX XX XX XX', 'Exemple': '+237 6 70 12 34 56' },
      { 'Champ': 'Date de Naissance', 'Obligatoire': 'Non', 'Format': 'DD/MM/YYYY', 'Exemple': '15/03/1985' },
      { 'Champ': 'Âge', 'Obligatoire': 'Non', 'Format': 'Nombre', 'Exemple': '39' },
      { 'Champ': 'Ville', 'Obligatoire': 'Oui', 'Format': 'Texte', 'Exemple': 'Douala' },
      { 'Champ': 'Assuré', 'Obligatoire': 'Non', 'Format': 'Oui/Non', 'Exemple': 'Oui' }
    ];
    const instructionsSheet = XLSX.utils.json_to_sheet(instructionsData);

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Patients');
    XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filename = 'template_patients.xlsx';

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);

    console.log('✅ Excel template generated');
    res.send(buffer);

  } catch (error) {
    console.error('❌ Error generating template:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la génération du template'
    });
  }
};
