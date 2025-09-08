import { RequestHandler } from "express";
import {
  Consultation,
  Prescription,
  Exam,
  ApiResponse,
  PaginatedResponse,
} from "@shared/api";
import prisma from "../lib/prisma";

export const getConsultations: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = (req.query.search as string) || "";
    const status = (req.query.status as string) || "";

    const skip = (page - 1) * limit;

    // Build search and filter conditions
    const whereConditions: any = {};

    if (search) {
      whereConditions.OR = [
        { medicalNotes: { contains: search, mode: "insensitive" } },
        { patient: { firstName: { contains: search, mode: "insensitive" } } },
        { patient: { lastName: { contains: search, mode: "insensitive" } } },
        { doctor: { firstName: { contains: search, mode: "insensitive" } } },
        { doctor: { lastName: { contains: search, mode: "insensitive" } } },
      ];
    }

    if (status) {
      whereConditions.status = status;
    }

    // Get total count for pagination
    const total = await prisma.consultation.count({
      where: whereConditions,
    });

    // Get paginated consultations with relations
    const consultations = await prisma.consultation.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { date: "desc" },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            isInsured: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        prescription: true,
        exams: true,
        insuranceClaims: {
          select: {
            id: true,
            status: true,
            coverageAmount: true,
          },
        },
      },
    });

    const response: PaginatedResponse<Consultation> = {
      success: true,
      data: consultations as Consultation[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    res.json(response);
  } catch (error) {
    console.error("Error fetching consultations from MySQL:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch consultations from MySQL database",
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
            insuranceInfo: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        prescription: true,
        exams: true,
        insuranceClaims: {
          include: {
            patient: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    if (!consultation) {
      const response: ApiResponse = {
        success: false,
        error: "Consultation not found",
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse<Consultation> = {
      success: true,
      data: consultation as Consultation,
    };

    res.json(response);
  } catch (error) {
    console.error("Error fetching consultation from MySQL:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch consultation from MySQL database",
    });
  }
};

export const createConsultation: RequestHandler = async (req, res) => {
  try {
    const consultationData = req.body;

    // Validate required fields
    if (
      !consultationData.patientId ||
      !consultationData.doctorId ||
      !consultationData.date
    ) {
      return res.status(400).json({
        success: false,
        error: "Required fields missing: patientId, doctorId, date",
      });
    }

    const newConsultation = await prisma.consultation.create({
      data: {
        patientId: consultationData.patientId,
        doctorId: consultationData.doctorId,
        date: new Date(consultationData.date),
        medicalNotes: consultationData.medicalNotes || "",
        status: consultationData.status || "SCHEDULED",
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        doctor: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    const response: ApiResponse<Consultation> = {
      success: true,
      data: newConsultation as Consultation,
      message: "Consultation created successfully in MySQL database",
    };

    res.status(201).json(response);
  } catch (error) {
    console.error("Error creating consultation in MySQL:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create consultation in MySQL database",
    });
  }
};

export const updateConsultation: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData: any = req.body || {};

    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    const updatedConsultation = await prisma.consultation.update({
      where: { id },
      data: {
        ...(updateData.patientId && { patientId: updateData.patientId }),
        ...(updateData.doctorId && { doctorId: updateData.doctorId }),
        ...(updateData.date && { date: updateData.date }),
        ...(updateData.medicalNotes !== undefined && {
          medicalNotes: updateData.medicalNotes,
        }),
        ...(updateData.status && { status: updateData.status }),
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        doctor: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        prescription: true,
        exams: true,
      },
    });

    const response: ApiResponse<Consultation> = {
      success: true,
      data: updatedConsultation as any,
      message: "Consultation updated successfully",
    };

    res.json(response);
  } catch (error: any) {
    if (error.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, error: "Consultation not found" });
    }
    console.error("Error updating consultation in MySQL:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to update consultation" });
  }
};

export const createPrescription: RequestHandler = async (req, res) => {
  try {
    const {
      consultationId,
      rightSphere,
      rightCylinder,
      rightAxis,
      rightAddition,
      rightPrism,
      rightBase,
      leftSphere,
      leftCylinder,
      leftAxis,
      leftAddition,
      leftPrism,
      leftBase,
      frameType,
      lensType,
      specialNotes,
    } = req.body;

    if (!consultationId) {
      return res
        .status(400)
        .json({ success: false, error: "Consultation ID is required" });
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: { prescription: true },
    });
    if (!consultation)
      return res
        .status(404)
        .json({ success: false, error: "Consultation not found" });
    if (consultation.prescription)
      return res
        .status(400)
        .json({
          success: false,
          error: "Prescription already exists for this consultation",
        });

    const toDec = (v: any) =>
      v === undefined || v === "" || v === null ? null : parseFloat(v);

    const prescription = await prisma.prescription.create({
      data: {
        consultationId,
        rightSphere: toDec(rightSphere),
        rightCylinder: toDec(rightCylinder),
        rightAxis: rightAxis ? parseInt(rightAxis) : null,
        rightAddition: toDec(rightAddition),
        rightPrism: toDec(rightPrism),
        rightBase,
        leftSphere: toDec(leftSphere),
        leftCylinder: toDec(leftCylinder),
        leftAxis: leftAxis ? parseInt(leftAxis) : null,
        leftAddition: toDec(leftAddition),
        leftPrism: toDec(leftPrism),
        leftBase,
        frameType,
        lensType,
        specialNotes,
      },
    });

    const response: ApiResponse<Prescription> = {
      success: true,
      data: prescription as any,
      message: "Prescription created successfully",
    };
    res.status(201).json(response);
  } catch (error) {
    console.error("Error creating prescription:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to create prescription" });
  }
};

export const getPrescriptionByConsultation: RequestHandler = async (
  req,
  res,
) => {
  try {
    const { consultationId } = req.params;

    const prescription = await prisma.prescription.findUnique({
      where: { consultationId },
      include: {
        consultation: {
          include: {
            patient: { include: { insuranceInfo: true } },
            doctor: true,
            exams: true,
          },
        },
        lensOrders: {
          include: {
            supplier: true,
            technician: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: { orderDate: "desc" },
        },
      },
    });

    if (!prescription) {
      return res
        .status(404)
        .json({
          success: false,
          error: "No prescription found for this consultation",
        });
    }

    const response: ApiResponse<Prescription> = {
      success: true,
      data: prescription as any,
    };
    res.json(response);
  } catch (error) {
    console.error("Error fetching prescription by consultation:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch prescription" });
  }
};

export const updatePrescription: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData: any = req.body || {};

    const toDec = (v: any) =>
      v === undefined || v === "" || v === null ? null : parseFloat(v);

    if (updateData.rightSphere !== undefined)
      updateData.rightSphere = toDec(updateData.rightSphere);
    if (updateData.rightCylinder !== undefined)
      updateData.rightCylinder = toDec(updateData.rightCylinder);
    if (updateData.rightAxis !== undefined)
      updateData.rightAxis = updateData.rightAxis
        ? parseInt(updateData.rightAxis)
        : null;
    if (updateData.rightAddition !== undefined)
      updateData.rightAddition = toDec(updateData.rightAddition);
    if (updateData.rightPrism !== undefined)
      updateData.rightPrism = toDec(updateData.rightPrism);
    if (updateData.leftSphere !== undefined)
      updateData.leftSphere = toDec(updateData.leftSphere);
    if (updateData.leftCylinder !== undefined)
      updateData.leftCylinder = toDec(updateData.leftCylinder);
    if (updateData.leftAxis !== undefined)
      updateData.leftAxis = updateData.leftAxis
        ? parseInt(updateData.leftAxis)
        : null;
    if (updateData.leftAddition !== undefined)
      updateData.leftAddition = toDec(updateData.leftAddition);
    if (updateData.leftPrism !== undefined)
      updateData.leftPrism = toDec(updateData.leftPrism);

    const prescription = await prisma.prescription.update({
      where: { id },
      data: updateData,
    });

    const response: ApiResponse<Prescription> = {
      success: true,
      data: prescription as any,
      message: "Prescription updated successfully",
    };
    res.json(response);
  } catch (error: any) {
    if (error.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, error: "Prescription not found" });
    }
    console.error("Error updating prescription:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to update prescription" });
  }
};

export const createExam: RequestHandler = async (req, res) => {
  try {
    const { consultationId, type, description, cost } = req.body;

    if (!consultationId || !type || !description || cost === undefined) {
      return res
        .status(400)
        .json({ success: false, error: "Missing required fields" });
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
    });
    if (!consultation)
      return res
        .status(404)
        .json({ success: false, error: "Consultation not found" });

    const newExam = await prisma.exam.create({
      data: {
        consultationId,
        type,
        description,
        cost: parseFloat(cost),
        status: "ORDERED",
      },
    });

    const response: ApiResponse<Exam> = {
      success: true,
      data: newExam as any,
      message: "Exam created successfully",
    };
    res.status(201).json(response);
  } catch (error) {
    console.error("Error creating exam:", error);
    res.status(500).json({ success: false, error: "Failed to create exam" });
  }
};

export const getExamsByConsultation: RequestHandler = async (req, res) => {
  try {
    const { consultationId } = req.params;

    const exams = await prisma.exam.findMany({
      where: { consultationId },
      orderBy: { createdAt: "desc" },
    });

    const response: ApiResponse<Exam[]> = { success: true, data: exams as any };
    res.json(response);
  } catch (error) {
    console.error("Error fetching exams:", error);
    res.status(500).json({ success: false, error: "Failed to fetch exams" });
  }
};
