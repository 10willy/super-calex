import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { ApiResponse, LensOrder } from "@shared/api";

// Get all lens orders
export const getLensOrders: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const status = req.query.status as string;
    const supplierId = req.query.supplierId as string;
    const technicianId = req.query.technicianId as string;

    // Try database first, fallback to mock data if unavailable
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.LensOrderWhereInput = {};

      // Add search filter
      if (search) {
        where.OR = [
          { trackingNumber: { contains: search, mode: 'insensitive' } },
          {
            prescription: {
              consultation: {
                patient: {
                  OR: [
                    { firstName: { contains: search, mode: 'insensitive' } },
                    { lastName: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search } }
                  ]
                }
              }
            }
          },
          { supplier: { name: { contains: search, mode: 'insensitive' } } }
        ];
      }

      // Add status filter
      if (status) {
        where.status = status as any;
      }

      // Add supplier filter
      if (supplierId) {
        where.supplierId = supplierId;
      }

      // Add technician filter
      if (technicianId) {
        where.technicianId = technicianId;
      }

      const [orders, total] = await Promise.all([
        prisma.lensOrder.findMany({
          where,
          skip,
          take: limit,
          include: {
            prescription: {
              include: {
                consultation: {
                  include: {
                    patient: {
                      select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        phone: true
                      }
                    },
                    doctor: {
                      select: {
                        id: true,
                        firstName: true,
                        lastName: true
                      }
                    }
                  }
                }
              }
            },
            supplier: {
              select: {
                id: true,
                name: true,
                contact: true,
                phone: true
              }
            },
            technician: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { orderDate: 'desc' }
        }),
        prisma.lensOrder.count({ where })
      ]);

      const response: ApiResponse<typeof orders> = {
        success: true,
        data: orders
      };

      res.json({
        ...response,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (dbError) {
      console.warn('Database not available, using fallback data for lens orders');

      // Import mock data
      const { mockDatabase } = await import('../lib/database');

      // Create mock lens orders with full data structure
      const mockOrders = mockDatabase.lensOrders.map(order => {
        const prescription = mockDatabase.prescriptions.find(p => p.id === order.prescriptionId);
        const consultation = prescription ? mockDatabase.consultations.find(c => c.id === prescription.consultationId) : null;
        const patient = consultation ? mockDatabase.patients.find(p => p.id === consultation.patientId) : null;
        const doctor = consultation ? mockDatabase.users.find(u => u.id === consultation.doctorId) : null;
        const supplier = mockDatabase.suppliers.find(s => s.id === order.supplierId);
        const technician = order.technicianId ? mockDatabase.users.find(u => u.id === order.technicianId) : null;

        return {
          ...order,
          prescription: prescription ? {
            ...prescription,
            consultation: consultation ? {
              ...consultation,
              patient: patient ? {
                id: patient.id,
                firstName: patient.firstName,
                lastName: patient.lastName,
                phone: patient.phone
              } : null,
              doctor: doctor ? {
                id: doctor.id,
                firstName: doctor.firstName,
                lastName: doctor.lastName
              } : null
            } : null
          } : null,
          supplier: supplier ? {
            id: supplier.id,
            name: supplier.name,
            contact: supplier.contact,
            phone: supplier.phone
          } : null,
          technician: technician ? {
            id: technician.id,
            firstName: technician.firstName,
            lastName: technician.lastName
          } : null
        };
      }).filter(order => order.prescription && order.prescription.consultation);

      // Apply filters
      let filteredOrders = mockOrders;

      if (search) {
        const searchLower = search.toLowerCase();
        filteredOrders = mockOrders.filter(order => {
          const patient = order.prescription?.consultation?.patient;
          const patientName = patient ? `${patient.firstName} ${patient.lastName}`.toLowerCase() : '';
          return order.trackingNumber?.toLowerCase().includes(searchLower) ||
                 patientName.includes(searchLower) ||
                 patient?.phone?.includes(search) ||
                 order.supplier?.name?.toLowerCase().includes(searchLower);
        });
      }

      if (status) {
        filteredOrders = filteredOrders.filter(order => order.status === status);
      }

      if (supplierId) {
        filteredOrders = filteredOrders.filter(order => order.supplierId === supplierId);
      }

      if (technicianId) {
        filteredOrders = filteredOrders.filter(order => order.technicianId === technicianId);
      }

      // Apply pagination
      const total = filteredOrders.length;
      const skip = (page - 1) * limit;
      const paginatedOrders = filteredOrders.slice(skip, skip + limit);

      const response: ApiResponse<typeof paginatedOrders> = {
        success: true,
        data: paginatedOrders
      };

      res.json({
        ...response,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    }

  } catch (error) {
    console.error('Error fetching lens orders:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lens orders'
    });
  }
};

// Get single lens order
export const getLensOrder: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.lensOrder.findUnique({
      where: { id },
      include: {
        prescription: {
          include: {
            consultation: {
              include: {
                patient: {
                  include: {
                    insuranceInfo: true
                  }
                },
                doctor: true
              }
            }
          }
        },
        supplier: true,
        technician: true
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Lens order not found'
      });
    }

    const response: ApiResponse<typeof order> = {
      success: true,
      data: order
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching lens order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lens order'
    });
  }
};

// Create new lens order
export const createLensOrder: RequestHandler = async (req, res) => {
  try {
    const {
      prescriptionId,
      supplierId,
      expectedDelivery,
      cost,
      notes,
      technicianId,
      priority
    } = req.body;

    // Validate required fields
    if (!prescriptionId || !supplierId || !cost) {
      return res.status(400).json({
        success: false,
        error: 'Prescription ID, Supplier ID, and cost are required'
      });
    }

    // Check if prescription exists
    const prescription = await prisma.prescription.findUnique({
      where: { id: prescriptionId },
      include: {
        consultation: {
          include: {
            patient: true
          }
        }
      }
    });

    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    // Check if supplier exists and is active
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        error: 'Supplier not found'
      });
    }

    if (!supplier.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Supplier is not active'
      });
    }

    // Generate tracking number
    const trackingNumber = `LO-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const order = await prisma.lensOrder.create({
      data: {
        prescriptionId,
        supplierId,
        orderDate: new Date(),
        expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : null,
        cost: parseFloat(cost),
        status: 'ORDERED',
        trackingNumber,
        notes,
        technicianId: technicianId || null
      },
      include: {
        prescription: {
          include: {
            consultation: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    phone: true
                  }
                },
                doctor: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              }
            }
          }
        },
        supplier: true,
        technician: true
      }
    });

    const response: ApiResponse<typeof order> = {
      success: true,
      data: order,
      message: 'Lens order created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating lens order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create lens order'
    });
  }
};

// Update lens order
export const updateLensOrder: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert numeric fields
    if (updateData.cost) {
      updateData.cost = parseFloat(updateData.cost);
    }

    // Convert date fields
    if (updateData.expectedDelivery) {
      updateData.expectedDelivery = new Date(updateData.expectedDelivery);
    }

    if (updateData.receivedDate) {
      updateData.receivedDate = new Date(updateData.receivedDate);
    }

    // Auto-set received date when status changes to RECEIVED
    if (updateData.status === 'RECEIVED' && !updateData.receivedDate) {
      updateData.receivedDate = new Date();
    }

    const order = await prisma.lensOrder.update({
      where: { id },
      data: updateData,
      include: {
        prescription: {
          include: {
            consultation: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    phone: true
                  }
                },
                doctor: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              }
            }
          }
        },
        supplier: true,
        technician: true
      }
    });

    const response: ApiResponse<typeof order> = {
      success: true,
      data: order,
      message: 'Lens order updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating lens order:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Lens order not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update lens order'
    });
  }
};

// Delete lens order
export const deleteLensOrder: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if order can be deleted (only if not in advanced stages)
    const order = await prisma.lensOrder.findUnique({
      where: { id },
      select: { status: true }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Lens order not found'
      });
    }

    if (['MOUNTED', 'READY'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete lens order that is already mounted or ready'
      });
    }

    await prisma.lensOrder.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Lens order deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting lens order:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Lens order not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to delete lens order'
    });
  }
};

// Update lens order status
export const updateLensOrderStatus: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required'
      });
    }

    const updateData: any = {
      status: status as any,
      updatedAt: new Date()
    };

    // Add notes if provided
    if (notes) {
      updateData.notes = notes;
    }

    // Set specific dates based on status
    if (status === 'RECEIVED') {
      updateData.receivedDate = new Date();
    }

    const order = await prisma.lensOrder.update({
      where: { id },
      data: updateData,
      include: {
        prescription: {
          include: {
            consultation: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    phone: true
                  }
                }
              }
            }
          }
        },
        supplier: true,
        technician: true
      }
    });

    const response: ApiResponse<typeof order> = {
      success: true,
      data: order,
      message: 'Lens order status updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating lens order status:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Lens order not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update lens order status'
    });
  }
};

// Get lens order statistics
export const getLensOrderStats: RequestHandler = async (req, res) => {
  try {
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const supplierId = req.query.supplierId as string;

    const where: Prisma.LensOrderWhereInput = {};
    
    if (startDate || endDate) {
      where.orderDate = {};
      if (startDate) where.orderDate.gte = new Date(startDate);
      if (endDate) where.orderDate.lte = new Date(endDate);
    }

    if (supplierId) {
      where.supplierId = supplierId;
    }

    const [
      totalOrders,
      orderedCount,
      inProductionCount,
      shippedCount,
      receivedCount,
      verifiedCount,
      mountedCount,
      readyCount,
      totalCost,
      averageOrderValue
    ] = await Promise.all([
      prisma.lensOrder.count({ where }),
      prisma.lensOrder.count({ where: { ...where, status: 'ORDERED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'IN_PRODUCTION' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'SHIPPED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'RECEIVED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'VERIFIED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'MOUNTED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'READY' } }),
      prisma.lensOrder.aggregate({
        where,
        _sum: { cost: true }
      }),
      prisma.lensOrder.aggregate({
        where,
        _avg: { cost: true }
      })
    ]);

    const completionRate = totalOrders > 0 ? 
      (readyCount / totalOrders) * 100 : 0;

    const stats = {
      totalOrders,
      ordersByStatus: {
        ordered: orderedCount,
        inProduction: inProductionCount,
        shipped: shippedCount,
        received: receivedCount,
        verified: verifiedCount,
        mounted: mountedCount,
        ready: readyCount
      },
      totalCost: totalCost._sum.cost || 0,
      averageOrderValue: averageOrderValue._avg.cost || 0,
      completionRate: Math.round(completionRate * 100) / 100
    };

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching lens order stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lens order statistics'
    });
  }
};

// Get orders by supplier
export const getOrdersBySupplier: RequestHandler = async (req, res) => {
  try {
    const { supplierId } = req.params;
    const status = req.query.status as string;

    const where: Prisma.LensOrderWhereInput = { supplierId };

    if (status) {
      where.status = status as any;
    }

    const orders = await prisma.lensOrder.findMany({
      where,
      include: {
        prescription: {
          include: {
            consultation: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    phone: true
                  }
                }
              }
            }
          }
        },
        technician: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { orderDate: 'desc' }
    });

    const response: ApiResponse<typeof orders> = {
      success: true,
      data: orders
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching orders by supplier:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch orders by supplier'
    });
  }
};
