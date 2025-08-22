import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { ApiResponse, Supplier } from "@shared/api";

// Get all suppliers
export const getSuppliers: RequestHandler = async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const isActive = req.query.isActive as string;

    // Try database first, fallback to mock data if unavailable
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.SupplierWhereInput = {};

      // Add search filter
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { contact: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } }
        ];
      }

      // Add active filter
      if (isActive !== undefined) {
        where.isActive = isActive === 'true';
      }

      const [suppliers, total] = await Promise.all([
        prisma.supplier.findMany({
          where,
          skip,
          take: limit,
          include: {
            lensOrders: {
              select: {
                id: true,
                status: true,
                cost: true,
                orderDate: true
              },
              orderBy: { orderDate: 'desc' },
              take: 5
            },
            _count: {
              select: {
                lensOrders: true
              }
            }
          },
          orderBy: { name: 'asc' }
        }),
        prisma.supplier.count({ where })
      ]);

      const response: ApiResponse<typeof suppliers> = {
        success: true,
        data: suppliers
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
      console.warn('Database not available, using fallback data for suppliers');

      // Import mock data
      const { mockDatabase } = await import('../lib/database');

      // Apply search filter if needed
      let filteredSuppliers = mockDatabase.suppliers;
      if (search) {
        const searchLower = search.toLowerCase();
        filteredSuppliers = mockDatabase.suppliers.filter(supplier => {
          return supplier.name.toLowerCase().includes(searchLower) ||
                 supplier.contact?.toLowerCase().includes(searchLower) ||
                 supplier.email?.toLowerCase().includes(searchLower) ||
                 supplier.phone?.includes(search);
        });
      }

      // Apply active filter if needed
      if (isActive !== undefined) {
        const activeFilter = isActive === 'true';
        filteredSuppliers = filteredSuppliers.filter(supplier => supplier.isActive === activeFilter);
      }

      // Apply pagination
      const total = filteredSuppliers.length;
      const skip = (page - 1) * limit;
      const paginatedSuppliers = filteredSuppliers.slice(skip, skip + limit);

      const response: ApiResponse<typeof paginatedSuppliers> = {
        success: true,
        data: paginatedSuppliers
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
    console.error('Error fetching suppliers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch suppliers'
    });
  }
};

// Get single supplier
export const getSupplier: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        lensOrders: {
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
        },
        _count: {
          select: {
            lensOrders: true
          }
        }
      }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        error: 'Supplier not found'
      });
    }

    const response: ApiResponse<typeof supplier> = {
      success: true,
      data: supplier
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching supplier:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch supplier'
    });
  }
};

// Create new supplier
export const createSupplier: RequestHandler = async (req, res) => {
  try {
    const {
      name,
      contact,
      email,
      phone,
      address,
      specialties
    } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Supplier name is required'
      });
    }

    // Check if supplier with same name exists
    const existingSupplier = await prisma.supplier.findFirst({
      where: { 
        name: { equals: name, mode: 'insensitive' }
      }
    });

    if (existingSupplier) {
      return res.status(400).json({
        success: false,
        error: 'A supplier with this name already exists'
      });
    }

    const supplier = await prisma.supplier.create({
      data: {
        name,
        contact,
        email,
        phone,
        address,
        specialties: specialties || null,
        isActive: true
      },
      include: {
        _count: {
          select: {
            lensOrders: true
          }
        }
      }
    });

    const response: ApiResponse<typeof supplier> = {
      success: true,
      data: supplier,
      message: 'Supplier created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating supplier:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create supplier'
    });
  }
};

// Update supplier
export const updateSupplier: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if supplier exists
    const existingSupplier = await prisma.supplier.findUnique({
      where: { id }
    });

    if (!existingSupplier) {
      return res.status(404).json({
        success: false,
        error: 'Supplier not found'
      });
    }

    // If name is being updated, check for duplicates
    if (updateData.name && updateData.name !== existingSupplier.name) {
      const duplicateSupplier = await prisma.supplier.findFirst({
        where: { 
          name: { equals: updateData.name, mode: 'insensitive' },
          id: { not: id }
        }
      });

      if (duplicateSupplier) {
        return res.status(400).json({
          success: false,
          error: 'A supplier with this name already exists'
        });
      }
    }

    const supplier = await prisma.supplier.update({
      where: { id },
      data: updateData,
      include: {
        lensOrders: {
          select: {
            id: true,
            status: true,
            cost: true,
            orderDate: true
          },
          orderBy: { orderDate: 'desc' },
          take: 5
        },
        _count: {
          select: {
            lensOrders: true
          }
        }
      }
    });

    const response: ApiResponse<typeof supplier> = {
      success: true,
      data: supplier,
      message: 'Supplier updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('Error updating supplier:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Supplier not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update supplier'
    });
  }
};

// Delete supplier
export const deleteSupplier: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if supplier has associated lens orders
    const orderCount = await prisma.lensOrder.count({
      where: { supplierId: id }
    });

    if (orderCount > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete supplier with existing lens orders. Set as inactive instead.'
      });
    }

    await prisma.supplier.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Supplier deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting supplier:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Supplier not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to delete supplier'
    });
  }
};

// Toggle supplier active status
export const toggleSupplierStatus: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const supplier = await prisma.supplier.update({
      where: { id },
      data: { isActive: !!isActive },
      include: {
        _count: {
          select: {
            lensOrders: true
          }
        }
      }
    });

    const response: ApiResponse<typeof supplier> = {
      success: true,
      data: supplier,
      message: `Supplier ${isActive ? 'activated' : 'deactivated'} successfully`
    };

    res.json(response);

  } catch (error) {
    console.error('Error toggling supplier status:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: 'Supplier not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update supplier status'
    });
  }
};

// Get supplier statistics
export const getSupplierStats: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    const where: Prisma.LensOrderWhereInput = { supplierId: id };
    
    if (startDate || endDate) {
      where.orderDate = {};
      if (startDate) where.orderDate.gte = new Date(startDate);
      if (endDate) where.orderDate.lte = new Date(endDate);
    }

    const [
      totalOrders,
      orderedCount,
      inProductionCount,
      shippedCount,
      receivedCount,
      readyCount,
      totalCost,
      averageDeliveryTime
    ] = await Promise.all([
      prisma.lensOrder.count({ where }),
      prisma.lensOrder.count({ where: { ...where, status: 'ORDERED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'IN_PRODUCTION' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'SHIPPED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'RECEIVED' } }),
      prisma.lensOrder.count({ where: { ...where, status: 'READY' } }),
      prisma.lensOrder.aggregate({
        where,
        _sum: { cost: true }
      }),
      prisma.lensOrder.findMany({
        where: {
          ...where,
          receivedDate: { not: null }
        },
        select: {
          orderDate: true,
          receivedDate: true
        }
      })
    ]);

    // Calculate average delivery time
    let avgDeliveryDays = 0;
    if (averageDeliveryTime.length > 0) {
      const totalDays = averageDeliveryTime.reduce((sum, order) => {
        const orderDate = new Date(order.orderDate);
        const receivedDate = new Date(order.receivedDate!);
        const diffDays = Math.ceil((receivedDate.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
        return sum + diffDays;
      }, 0);
      avgDeliveryDays = Math.round(totalDays / averageDeliveryTime.length);
    }

    const stats = {
      totalOrders,
      ordersByStatus: {
        ordered: orderedCount,
        inProduction: inProductionCount,
        shipped: shippedCount,
        received: receivedCount,
        ready: readyCount
      },
      totalCost: totalCost._sum.cost || 0,
      averageDeliveryDays: avgDeliveryDays,
      completionRate: totalOrders > 0 ? Math.round((readyCount / totalOrders) * 100) : 0
    };

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching supplier stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch supplier statistics'
    });
  }
};
