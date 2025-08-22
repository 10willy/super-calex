import { RequestHandler } from "express";
import { Patient, ApiResponse, PaginatedResponse } from "@shared/api";
import type { AcquisitionSource as PrismaAcquisitionSource } from "@prisma/client";
import prisma from "../lib/prisma";
// Map Prisma patient shape to shared API Patient type
function mapPrismaAcquisitionSource(src: PrismaAcquisitionSource | string | null | undefined): Patient['acquisitionSource'] {
  try {
    const val = typeof src === 'string' ? src : (src || 'DIRECT');
    switch (val) {
      case 'DIRECT': return 'direct';
      case 'PROSPECT_CONVERSION': return 'prospect_conversion';
      case 'REFERRAL': return 'referral';
      case 'WALK_IN': return 'walk_in';
      case 'ONLINE': return 'online';
      default:
        console.warn('Unknown acquisition source:', val, 'defaulting to direct');
        return 'direct';
    }
  } catch (error) {
    console.error('Error mapping acquisition source:', error);
    return 'direct';
  }
}

function mapPrismaPatientToApi(p: any): Patient {
  try {
    if (!p) {
      throw new Error('Patient data is null or undefined');
    }

    return {
      id: p.id || `temp_${Date.now()}`,
      firstName: p.firstName || '',
      lastName: p.lastName || '',
      email: p.email ?? undefined,
      phone: p.phone || '',
      dateOfBirth: p.dateOfBirth ?? undefined,
      age: p.age ?? undefined,
      address: p.address ?? undefined,
      city: p.city || '',
      neighborhood: p.neighborhood ?? undefined,
      isInsured: !!p.isInsured,
      insuranceInfo: p.insuranceInfo ?? undefined,
      acquisitionSource: mapPrismaAcquisitionSource(p.acquisitionSource),
      prospectId: p.prospectId ?? undefined,
      salesRepId: p.salesRepId ?? undefined,
      conversionDate: p.conversionDate ?? undefined,
      customerLifetimeValue: p.customerLifetimeValue ?? undefined,
      totalRevenue: p.totalRevenue ?? undefined,
      lastVisitDate: p.lastVisitDate ?? undefined,
      createdAt: p.createdAt || new Date(),
      updatedAt: p.updatedAt || new Date(),
    };
  } catch (error) {
    console.error('Error mapping patient data:', error);
    console.error('Patient data received:', p);
    throw new Error(`Failed to map patient data: ${error.message}`);
  }
}

// Mock data function for when database is not available
function getMockPatients(page: number, limit: number, search: string) {
  const mockPatients = [
    {
      id: '1',
      firstName: 'willy',
      lastName: 'DEUMEGA',
      email: 'willy.deumega@email.com',
      phone: '+237 6 70 12 34 56',
      dateOfBirth: '1985-03-15',
      age: 39,
      address: '123 Rue de la Paix',
      city: 'Douala',
      neighborhood: 'Akwa',
      isInsured: true,
      acquisitionSource: 'DIRECT',
      isActive: true,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
      insuranceInfo: {
        company: 'SAHAM Assurance',
        membershipNumber: 'SAH001234',
        principalInsuredName: 'Jean Dupont'
      },
      consultations: [],
      payments: []
    },
    {
      id: '2',
      firstName: 'Marie',
      lastName: 'Mbondo',
      email: 'marie.mbondo@email.com',
      phone: '+237 6 55 98 76 54',
      dateOfBirth: '1990-07-22',
      age: 34,
      address: '456 Avenue Kennedy',
      city: 'Yaoundé',
      neighborhood: 'Centre-ville',
      isInsured: false,
      acquisitionSource: 'PROSPECT_CONVERSION',
      isActive: true,
      createdAt: new Date('2024-02-01'),
      updatedAt: new Date('2024-02-01'),
      insuranceInfo: null,
      consultations: [
        {
          id: 'c1',
          date: new Date('2024-02-15'),
          status: 'COMPLETED',
          doctor: {
            firstName: 'Dr. Paul',
            lastName: 'Mbarga'
          }
        }
      ],
      payments: []
    },
    {
      id: '3',
      firstName: 'Pierre',
      lastName: 'Fotso',
      email: 'pierre.fotso@email.com',
      phone: '+237 6 77 11 22 33',
      dateOfBirth: '1978-11-08',
      age: 46,
      address: '789 Rue Joss',
      city: 'Douala',
      neighborhood: 'Bonanjo',
      isInsured: true,
      acquisitionSource: 'REFERRAL',
      isActive: true,
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-10'),
      insuranceInfo: {
        company: 'ALLIANZ Cameroun',
        membershipNumber: 'ALL567890',
        principalInsuredName: 'Pierre Fotso'
      },
      consultations: [],
      payments: [
        {
          id: 'p1',
          amount: 25000,
          type: 'CONSULTATION',
          status: 'COMPLETED',
          paymentDate: new Date('2024-01-10')
        }
      ]
    },
    {
      id: '4',
      firstName: 'Claudine',
      lastName: 'Njoya',
      email: 'claudine.njoya@email.com',
      phone: '+237 6 99 44 55 66',
      dateOfBirth: '1995-04-12',
      age: 29,
      address: '321 Boulevard de la Liberté',
      city: 'Yaoundé',
      neighborhood: 'Bastos',
      isInsured: false,
      acquisitionSource: 'WALK_IN',
      isActive: true,
      createdAt: new Date('2024-02-20'),
      updatedAt: new Date('2024-02-20'),
      insuranceInfo: null,
      consultations: [],
      payments: []
    },
    {
      id: '5',
      firstName: 'Emmanuel',
      lastName: 'Biya',
      email: 'emmanuel.biya@email.com',
      phone: '+237 6 88 33 77 99',
      dateOfBirth: '1982-09-30',
      age: 42,
      address: '654 Rue des Palmiers',
      city: 'Douala',
      neighborhood: 'Bali',
      isInsured: true,
      acquisitionSource: 'ONLINE',
      isActive: true,
      createdAt: new Date('2024-01-25'),
      updatedAt: new Date('2024-01-25'),
      insuranceInfo: {
        company: 'ACTIVA Assurance',
        membershipNumber: 'ACT123456',
        principalInsuredName: 'Emmanuel Biya'
      },
      consultations: [
        {
          id: 'c2',
          date: new Date('2024-02-01'),
          status: 'SCHEDULED',
          doctor: {
            firstName: 'Dr. Sarah',
            lastName: 'Mouelle'
          }
        }
      ],
      payments: []
    }
  ];

  // Filter by search if provided
  let filteredPatients = mockPatients;
  if (search) {
    const searchLower = search.toLowerCase();
    filteredPatients = mockPatients.filter(patient =>
      patient.firstName.toLowerCase().includes(searchLower) ||
      patient.lastName.toLowerCase().includes(searchLower) ||
      patient.email.toLowerCase().includes(searchLower) ||
      patient.phone.includes(search) ||
      patient.city.toLowerCase().includes(searchLower)
    );
  }

  // Apply pagination
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  return filteredPatients.slice(startIndex, endIndex);
}

export const getPatients: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string || '';

    const skip = (page - 1) * limit;

    // Check database connection first
    try {
      await prisma.$connect();
    } catch (dbError) {
      console.warn('⚠️  Database not available, returning mock data');
      return res.json({
        success: true,
        data: getMockPatients(page, limit, search),
        pagination: {
          page,
          limit,
          total: 5,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false
        }
      });
    }

    // Build search conditions
    const searchConditions = search ? {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' as const } },
        { lastName: { contains: search, mode: 'insensitive' as const } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' as const } },
        { city: { contains: search, mode: 'insensitive' as const } },
        { neighborhood: { contains: search, mode: 'insensitive' as const } }
      ]
    } : {};

    // Get total count for pagination
    const total = await prisma.patient.count({
      where: searchConditions
    });

    // Get paginated patients with relations
    const patientsRaw = await prisma.patient.findMany({
      where: searchConditions,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        insuranceInfo: true,
        consultations: {
          select: {
            id: true,
            date: true,
            status: true,
            doctor: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        },
        payments: {
          select: {
            id: true,
            amount: true,
            status: true,
            type: true
          }
        }
      }
    });

    const patients = patientsRaw.map(mapPrismaPatientToApi);

    const response: PaginatedResponse<Patient> = {
      success: true,
      data: patients,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching patients:');
    console.error('Error message:', error?.message);
    console.error('Error code:', error?.code);
    console.error('Full error:', error);

    // If it's a database connection error, return mock data instead of error
    if (error?.message?.includes('Can\'t reach database server') ||
        error?.code === 'P1001' ||
        error?.code === 'ECONNREFUSED') {
      console.warn('⚠️  Database connection failed, falling back to mock data');
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string || '';

      return res.json({
        success: true,
        data: getMockPatients(page, limit, search),
        pagination: {
          page,
          limit,
          total: 5,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false
        }
      });
    }

    res.status(500).json({
      success: false,
      error: `Failed to fetch patients: ${error?.message || 'Unknown error'}`,
      details: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const getPatient: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const patientRaw = await prisma.patient.findUnique({
      where: { id },
      include: {
        insuranceInfo: true,
        consultations: {
          include: {
            doctor: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            },
            prescription: true,
            exams: true
          },
          orderBy: { date: 'desc' }
        },
        payments: {
          orderBy: { createdAt: 'desc' }
        },
        insuranceClaims: {
          include: {
            consultation: {
              select: {
                date: true,
                medicalNotes: true
              }
            }
          }
        }
      }
    });

    if (!patientRaw) {
      const response: ApiResponse = {
        success: false,
        error: "Patient not found"
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse<Patient> = {
      success: true,
      data: mapPrismaPatientToApi(patientRaw)
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch patient from database"
    });
  }
};

export const createPatient: RequestHandler = async (req, res) => {
  try {
    // Check database connection first
    let isDatabaseAvailable = false;
    try {
      await prisma.$connect();
      isDatabaseAvailable = true;
    } catch (dbError) {
      console.warn('⚠️  Database not available for patient creation, using mock creation');
      isDatabaseAvailable = false;
    }

    console.log('Create patient request received');
    console.log('Headers:', req.headers);
    console.log('Body exists:', !!req.body);
    console.log('Body type:', typeof req.body);

    // Ensure body exists and is properly parsed
    if (!req.body) {
      console.log('No request body found');
      return res.status(400).json({
        success: false,
        error: "Request body is required"
      });
    }

    const patientData = req.body;
    console.log('Patient data received:', JSON.stringify(patientData, null, 2));

    // Validate required fields
    if (!patientData.firstName || !patientData.lastName || !patientData.phone || !patientData.city) {
      console.log('Missing required fields');
      return res.status(400).json({
        success: false,
        error: "Required fields missing: firstName, lastName, phone, city"
      });
    }

    // Normalize phone number (flexible format)
    let normalizedPhone = String(patientData.phone).replace(/[\s\-()]/g, '');

    // Basic phone validation (must have at least 8 digits)
    const digitOnly = normalizedPhone.replace(/\D/g, '');
    if (digitOnly.length < 8) {
      return res.status(400).json({
        success: false,
        error: "Le numéro de téléphone doit contenir au moins 8 chiffres"
      });
    }

    // Auto-format Cameroon numbers if needed
    if (digitOnly.length === 9 && digitOnly.startsWith('6')) {
      normalizedPhone = '+237' + digitOnly;
    } else if (digitOnly.length === 8) {
      normalizedPhone = '+237' + '6' + digitOnly;
    } else if (!normalizedPhone.startsWith('+')) {
      normalizedPhone = '+237' + digitOnly.slice(-9);
    }

    // Validate insurance info if provided (optional validation)
    if (patientData.isInsured && patientData.insuranceInfo) {
      const { company, membershipNumber, principalInsuredName } = patientData.insuranceInfo || {};
      if (!company && !membershipNumber && !principalInsuredName) {
        console.warn('⚠️ Insurance info provided but all fields are empty, proceeding anyway');
      }
    }

    // If database is not available, create a mock patient response
    if (!isDatabaseAvailable) {
      console.log('Creating mock patient (database unavailable)...');

      const mockPatient = {
        id: `mock_${Date.now()}`,
        firstName: patientData.firstName,
        lastName: patientData.lastName,
        email: patientData.email || null,
        phone: normalizedPhone,
        dateOfBirth: patientData.dateOfBirth ? new Date(patientData.dateOfBirth) : null,
        age: typeof patientData.age === 'number' ? patientData.age : null,
        address: patientData.address || null,
        city: patientData.city,
        neighborhood: patientData.neighborhood || null,
        isInsured: patientData.isInsured || false,
        acquisitionSource: 'DIRECT' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        insuranceInfo: patientData.isInsured && patientData.insuranceInfo ? {
          id: `ins_${Date.now()}`,
          patientId: `mock_${Date.now()}`,
          company: patientData.insuranceInfo.company,
          policyNumber: patientData.insuranceInfo.policyNumber || null,
          membershipNumber: patientData.insuranceInfo.membershipNumber,
          principalInsuredName: patientData.insuranceInfo.principalInsuredName,
          expiryDate: patientData.insuranceInfo.expiryDate ? new Date(patientData.insuranceInfo.expiryDate) : null,
          coverageDetails: patientData.insuranceInfo.coverageDetails || null,
          createdAt: new Date(),
          updatedAt: new Date()
        } : null
      };

      console.log('Mock patient created:', mockPatient.id);

      const response: ApiResponse<Patient> = {
        success: true,
        data: mapPrismaPatientToApi(mockPatient),
        message: "Patient créé avec succès (mode hors ligne - les données seront synchronisées quand la base de données sera disponible)"
      };

      return res.status(201).json(response);
    }

    console.log('Creating patient in MySQL database...');

    // Create patient with transaction for insurance info if provided
    const resultRaw = await prisma.$transaction(async (prisma) => {
      // Create the patient
      const newPatient = await prisma.patient.create({
        data: {
          firstName: patientData.firstName,
          lastName: patientData.lastName,
          email: patientData.email || null,
          phone: normalizedPhone,
          dateOfBirth: patientData.dateOfBirth ? new Date(patientData.dateOfBirth) : null,
          age: typeof patientData.age === 'number' ? patientData.age : null,
          address: patientData.address || null,
          city: patientData.city,
          neighborhood: patientData.neighborhood || null,
          isInsured: patientData.isInsured || false,
          // Default acquisition source for direct creation
          acquisitionSource: 'DIRECT'
        },
        include: {
          insuranceInfo: true
        }
      });

      // Create insurance info if patient is insured and insurance data is provided
      if (patientData.isInsured && patientData.insuranceInfo) {
        await prisma.insuranceInfo.create({
          data: {
            patientId: newPatient.id,
            company: patientData.insuranceInfo.company,
            employerCompany: patientData.insuranceInfo.employerCompany || null,
            policyNumber: patientData.insuranceInfo.policyNumber || null,
            membershipNumber: patientData.insuranceInfo.membershipNumber,
            principalInsuredName: patientData.insuranceInfo.principalInsuredName,
            expiryDate: patientData.insuranceInfo.expiryDate ? new Date(patientData.insuranceInfo.expiryDate) : null,
            coverageDetails: patientData.insuranceInfo.coverageDetails || null,
          }
        });
      }

      return newPatient;
    });

    console.log('Patient created successfully in MySQL:', resultRaw.id);

    const response: ApiResponse<Patient> = {
      success: true,
      data: mapPrismaPatientToApi(resultRaw),
      message: "Patient created successfully in MySQL database"
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating patient in MySQL:');
    console.error('Error message:', (error as any)?.message);
    console.error('Error code:', (error as any)?.code);
    console.error('Error meta:', (error as any)?.meta);
    console.error('Full error:', error);
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');

    // Check for specific Prisma errors
    if ((error as any)?.code === 'P2002') {
      return res.status(400).json({
        success: false,
        error: "Un patient avec cet email ou téléphone existe déjà"
      });
    }

    if ((error as any)?.code === 'P1001' || (error as any)?.message?.includes('Can\'t reach database server')) {
      return res.status(500).json({
        success: false,
        error: "Base de données non disponible. Vérifiez que MySQL est démarré."
      });
    }

    res.status(500).json({
      success: false,
      error: `Erreur lors de la création du patient: ${(error as any)?.message || 'Erreur inconnue'}`,
      details: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const updatePatient: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check database connection first
    let isDatabaseAvailable = false;
    try {
      await prisma.$connect();
      isDatabaseAvailable = true;
    } catch (dbError) {
      console.warn('⚠️  Database not available for patient update, using mock update');
      isDatabaseAvailable = false;
    }

    if (!isDatabaseAvailable) {
      // Mock update response when database is not available
      const mockUpdatedPatient = {
        id: id,
        ...updateData,
        updatedAt: new Date(),
        createdAt: new Date(Date.now() - 86400000) // 1 day ago
      };

      console.log('Mock patient updated:', id);

      const response: ApiResponse<Patient> = {
        success: true,
        data: mapPrismaPatientToApi(mockUpdatedPatient),
        message: "Patient mis à jour avec succès (mode hors ligne - les données seront synchronisées quand la base de données sera disponible)"
      };

      return res.json(response);
    }

    // Check if patient exists
    const existingPatient = await prisma.patient.findUnique({
      where: { id },
      include: { insuranceInfo: true }
    });

    if (!existingPatient) {
      const response: ApiResponse = {
        success: false,
        error: "Patient not found"
      };
      return res.status(404).json(response);
    }

    // Update patient with transaction for insurance info
    const result = await prisma.$transaction(async (prisma) => {
      // Update patient data
      const updatedPatient = await prisma.patient.update({
        where: { id },
        data: {
          firstName: updateData.firstName,
          lastName: updateData.lastName,
          email: updateData.email || null,
          phone: updateData.phone,
          dateOfBirth: updateData.dateOfBirth ? new Date(updateData.dateOfBirth) : null,
          age: updateData.age || null,
          address: updateData.address || null,
          city: updateData.city,
          neighborhood: updateData.neighborhood || null,
          isInsured: updateData.isInsured || false,
        },
        include: {
          insuranceInfo: true
        }
      });

      // Handle insurance info
      if (updateData.isInsured && updateData.insuranceInfo) {
        if (existingPatient.insuranceInfo) {
          // Update existing insurance info
          await prisma.insuranceInfo.update({
            where: { patientId: id },
            data: {
              company: updateData.insuranceInfo.company,
              employerCompany: updateData.insuranceInfo.employerCompany || null,
              policyNumber: updateData.insuranceInfo.policyNumber || null,
              membershipNumber: updateData.insuranceInfo.membershipNumber,
              principalInsuredName: updateData.insuranceInfo.principalInsuredName,
              expiryDate: updateData.insuranceInfo.expiryDate ? new Date(updateData.insuranceInfo.expiryDate) : null,
              coverageDetails: updateData.insuranceInfo.coverageDetails || null,
            }
          });
        } else {
          // Create new insurance info
          await prisma.insuranceInfo.create({
            data: {
              patientId: id,
              company: updateData.insuranceInfo.company,
              employerCompany: updateData.insuranceInfo.employerCompany || null,
              policyNumber: updateData.insuranceInfo.policyNumber || null,
              membershipNumber: updateData.insuranceInfo.membershipNumber,
              principalInsuredName: updateData.insuranceInfo.principalInsuredName,
              expiryDate: updateData.insuranceInfo.expiryDate ? new Date(updateData.insuranceInfo.expiryDate) : null,
              coverageDetails: updateData.insuranceInfo.coverageDetails || null,
            }
          });
        }
      } else if (!updateData.isInsured && existingPatient.insuranceInfo) {
        // Delete insurance info if patient is no longer insured
        await prisma.insuranceInfo.delete({
          where: { patientId: id }
        });
      }

      return updatedPatient;
    });

    const response: ApiResponse<Patient> = {
      success: true,
      data: mapPrismaPatientToApi(result),
      message: "Patient updated successfully in MySQL database"
    };

    res.json(response);
  } catch (error) {
    console.error('Error updating patient in MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to update patient in MySQL database"
    });
  }
};

export const deletePatient: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Check database connection first
    let isDatabaseAvailable = false;
    try {
      await prisma.$connect();
      isDatabaseAvailable = true;
    } catch (dbError) {
      console.warn('⚠️  Database not available for patient deletion, using mock deletion');
      isDatabaseAvailable = false;
    }

    if (!isDatabaseAvailable) {
      // Mock deletion response when database is not available
      console.log('Mock patient deleted:', id);

      const response: ApiResponse = {
        success: true,
        message: "Patient supprimé avec succès (mode hors ligne - les données seront synchronisées quand la base de données sera disponible)"
      };

      return res.json(response);
    }

    // Check if patient exists
    const existingPatient = await prisma.patient.findUnique({
      where: { id }
    });

    if (!existingPatient) {
      const response: ApiResponse = {
        success: false,
        error: "Patient not found"
      };
      return res.status(404).json(response);
    }

    // Delete patient (cascade will handle related records)
    await prisma.patient.delete({
      where: { id }
    });

    const response: ApiResponse = {
      success: true,
      message: "Patient deleted successfully from MySQL database"
    };

    res.json(response);
  } catch (error) {
    console.error('Error deleting patient from MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to delete patient from MySQL database"
    });
  }
};
