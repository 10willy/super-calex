import { RequestHandler } from "express";
import { Payment, ApiResponse, PaginatedResponse } from "@shared/api";
import prisma from "../lib/prisma";

export const getPayments: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string || '';
    const status = req.query.status as string || '';
    const type = req.query.type as string || '';

    const skip = (page - 1) * limit;

    // Build search and filter conditions
    const whereConditions: any = {};

    if (search) {
      whereConditions.OR = [
        { id: { contains: search } },
        { patient: { firstName: { contains: search, mode: 'insensitive' } } },
        { patient: { lastName: { contains: search, mode: 'insensitive' } } },
        { patient: { phone: { contains: search } } }
      ];
    }

    if (status) {
      whereConditions.status = status;
    }

    if (type) {
      whereConditions.type = type;
    }

    // Get total count for pagination
    const total = await prisma.payment.count({
      where: whereConditions
    });

    // Get paginated payments with patient info
    const payments = await prisma.payment.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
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
        }
      }
    });

    const response: PaginatedResponse<Payment> = {
      success: true,
      data: payments as Payment[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching payments from MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch payments from MySQL database"
    });
  }
};

export const getPayment: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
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
        }
      }
    });

    if (!payment) {
      const response: ApiResponse = {
        success: false,
        error: "Payment not found"
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse<Payment> = {
      success: true,
      data: payment as Payment
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching payment from MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch payment from MySQL database"
    });
  }
};

export const createPayment: RequestHandler = async (req, res) => {
  try {
    console.log('Create payment request received');
    console.log('Payment data:', req.body);

    if (!req.body) {
      return res.status(400).json({
        success: false,
        error: "Request body is required"
      });
    }

    const paymentData = req.body;

    // Validate required fields
    if (!paymentData.patientId || !paymentData.amount || !paymentData.type) {
      return res.status(400).json({
        success: false,
        error: "Required fields missing: patientId, amount, type"
      });
    }

    // Check if patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: paymentData.patientId }
    });

    if (!patient) {
      return res.status(400).json({
        success: false,
        error: "Patient not found"
      });
    }

    const amount = parseFloat(paymentData.amount);
    const amountPaid = parseFloat(paymentData.amountPaid) || 0;
    const remainingAmount = Math.max(0, amount - amountPaid);

    // Determine status
    let status: 'PENDING' | 'PARTIAL' | 'COMPLETED';
    if (amountPaid >= amount) {
      status = 'COMPLETED';
    } else if (amountPaid > 0) {
      status = 'PARTIAL';
    } else {
      status = 'PENDING';
    }

    const newPayment = await prisma.payment.create({
      data: {
        patientId: paymentData.patientId,
        amount: amount,
        amountPaid: amountPaid,
        remainingAmount: remainingAmount,
        type: paymentData.type,
        status: status,
        paymentDate: amountPaid > 0 ? new Date() : null,
        receiptUrl: paymentData.receiptUrl || null,
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true
          }
        }
      }
    });

    const response: ApiResponse<Payment> = {
      success: true,
      data: newPayment as Payment,
      message: "Payment created successfully in MySQL database"
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating payment in MySQL:', error);
    res.status(500).json({
      success: false,
      error: "Internal server error while creating payment in MySQL database"
    });
  }
};

export const updatePayment: RequestHandler = (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const paymentIndex = mockPayments.findIndex(p => p.id === id);
  
  if (paymentIndex === -1) {
    const response: ApiResponse = {
      success: false,
      error: "Payment not found"
    };
    return res.status(404).json(response);
  }

  const currentPayment = mockPayments[paymentIndex];
  
  // Recalculate status and remaining amount if amountPaid is updated
  if (updateData.amountPaid !== undefined) {
    const newAmountPaid = parseFloat(updateData.amountPaid);
    const remainingAmount = currentPayment.amount - newAmountPaid;
    
    updateData.remainingAmount = Math.max(0, remainingAmount);
    updateData.status = remainingAmount <= 0 ? 'completed' : newAmountPaid > 0 ? 'partial' : 'pending';
    
    if (newAmountPaid > currentPayment.amountPaid) {
      updateData.paymentDate = new Date();
    }
  }

  mockPayments[paymentIndex] = {
    ...currentPayment,
    ...updateData
  };

  const response: ApiResponse<Payment> = {
    success: true,
    data: mockPayments[paymentIndex],
    message: "Payment updated successfully"
  };

  res.json(response);
};

export const deletePayment: RequestHandler = (req, res) => {
  const { id } = req.params;
  const paymentIndex = mockPayments.findIndex(p => p.id === id);
  
  if (paymentIndex === -1) {
    const response: ApiResponse = {
      success: false,
      error: "Payment not found"
    };
    return res.status(404).json(response);
  }

  mockPayments.splice(paymentIndex, 1);

  const response: ApiResponse = {
    success: true,
    message: "Payment deleted successfully"
  };

  res.json(response);
};
