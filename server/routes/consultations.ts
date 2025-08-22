import { RequestHandler } from "express";
import { Consultation, Prescription, Exam, ApiResponse, PaginatedResponse } from "@shared/api";
import prisma from "../lib/prisma";

export const getConsultations: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string || '';
    const status = req.query.status as string || '';

    const skip = (page - 1) * limit;

    // Build search and filter conditions
    const whereConditions: any = {};

    if (search) {
      whereConditions.OR = [
        { medicalNotes: { contains: search, mode: 'insensitive' } },
        { patient: { firstName: { contains: search, mode: 'insensitive' } } },
        { patient: { lastName: { contains: search, mode: 'insensitive' } } },
        { doctor: { firstName: { contains: search, mode: 'insensitive' } } },
        { doctor: { lastName: { contains: search, mode: 'insensitive' } } }
      ];
    }

    if (status) {
      whereConditions.status = status;
    }

    // Get total count for pagination
    const total = await prisma.consultation.count({
      where: whereConditions
    });

    // Get paginated consultations with relations
    const consultations = await prisma.consultation.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            isInsured: true
          }
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        prescription: true,
        exams: true,
        insuranceClaims: {
          select: {
            id: true,
            status: true,
            coverageAmount: true
          }
        }
      }
    });

    const response: PaginatedResponse<Consultation> = {
      success: true,
      data: consultations as Consultation[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching consultations from MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch consultations from MySQL database"
    });
  }
};

export const getConsultation: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const consultation = await prisma.consultation.findUnique({
      where: { id },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            isInsured: true,
            insuranceInfo: true
          }
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        prescription: true,
        exams: true,
        insuranceClaims: {
          include: {
            patient: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    if (!consultation) {
      const response: ApiResponse = {
        success: false,
        error: "Consultation not found"
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse<Consultation> = {
      success: true,
      data: consultation as Consultation
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching consultation from MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch consultation from MySQL database"
    });
  }
};

export const createConsultation: RequestHandler = async (req, res) => {
  try {
    const consultationData = req.body;

    // Validate required fields
    if (!consultationData.patientId || !consultationData.doctorId || !consultationData.date) {
      return res.status(400).json({
        success: false,
        error: "Required fields missing: patientId, doctorId, date"
      });
    }

    const newConsultation = await prisma.consultation.create({
      data: {
        patientId: consultationData.patientId,
        doctorId: consultationData.doctorId,
        date: new Date(consultationData.date),
        medicalNotes: consultationData.medicalNotes || '',
        status: consultationData.status || 'SCHEDULED',
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true
          }
        },
        doctor: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    const response: ApiResponse<Consultation> = {
      success: true,
      data: newConsultation as Consultation,
      message: "Consultation created successfully in MySQL database"
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating consultation in MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to create consultation in MySQL database"
    });
  }
};

export const updateConsultation: RequestHandler = (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const updatedConsultation = db.update(mockDatabase.consultations, id, updateData);
  
  if (!updatedConsultation) {
    const response: ApiResponse = {
      success: false,
      error: "Consultation not found"
    };
    return res.status(404).json(response);
  }

  const response: ApiResponse<Consultation> = {
    success: true,
    data: updatedConsultation,
    message: "Consultation updated successfully"
  };

  res.json(response);
};

export const createPrescription: RequestHandler = (req, res) => {
  const prescriptionData = req.body;
  
  const newPrescription = db.create(mockDatabase.prescriptions, prescriptionData);

  const response: ApiResponse<Prescription> = {
    success: true,
    data: newPrescription,
    message: "Prescription created successfully"
  };

  res.status(201).json(response);
};

export const getPrescriptionByConsultation: RequestHandler = (req, res) => {
  const { consultationId } = req.params;
  const prescription = mockDatabase.prescriptions.find(p => p.consultationId === consultationId);

  if (!prescription) {
    const response: ApiResponse = {
      success: false,
      error: "Prescription not found"
    };
    return res.status(404).json(response);
  }

  const response: ApiResponse<Prescription> = {
    success: true,
    data: prescription
  };

  res.json(response);
};

export const updatePrescription: RequestHandler = (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const prescriptionIndex = mockDatabase.prescriptions.findIndex(p => p.id === id);
  
  if (prescriptionIndex === -1) {
    const response: ApiResponse = {
      success: false,
      error: "Prescription not found"
    };
    return res.status(404).json(response);
  }

  mockDatabase.prescriptions[prescriptionIndex] = {
    ...mockDatabase.prescriptions[prescriptionIndex],
    ...updateData
  };

  const response: ApiResponse<Prescription> = {
    success: true,
    data: mockDatabase.prescriptions[prescriptionIndex],
    message: "Prescription updated successfully"
  };

  res.json(response);
};

export const createExam: RequestHandler = (req, res) => {
  const examData = req.body;
  
  const newExam: Exam = {
    id: Date.now().toString(),
    consultationId: examData.consultationId,
    type: examData.type,
    description: examData.description,
    cost: parseFloat(examData.cost),
    status: 'ordered',
    createdAt: new Date(),
  };

  // Add to mock database (in real implementation, this would use Prisma)
  if (!mockDatabase.exams) {
    mockDatabase.exams = [];
  }
  mockDatabase.exams.push(newExam);

  const response: ApiResponse<Exam> = {
    success: true,
    data: newExam,
    message: "Exam created successfully"
  };

  res.status(201).json(response);
};

export const getExamsByConsultation: RequestHandler = (req, res) => {
  const { consultationId } = req.params;
  
  const exams = mockDatabase.exams?.filter(e => e.consultationId === consultationId) || [];

  const response: ApiResponse<Exam[]> = {
    success: true,
    data: exams
  };

  res.json(response);
};
