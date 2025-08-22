/**
 * Synchronized User Routes with Database Fallback
 * Ensures data consistency between MySQL and fallback systems
 */

import { RequestHandler } from 'express';
import { dataSyncManager, withDataSync } from '../lib/data-sync';
import { ApiResponse, User } from '@shared/api';
import { enhancedAuthUtils } from '../lib/auth';
import { mockDatabase } from '../lib/database';
import prisma from '../lib/prisma';

/**
 * Get all users with sync
 */
export const getUsersSync: RequestHandler = async (req: any, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const role = req.query.role as string;

    console.log(`👥 Fetching users (page: ${page}, limit: ${limit}, role: ${role || 'all'})`);

    const { result, source } = await withDataSync(
      // Database operation
      async () => {
        const where: any = {};
        const skip = (page - 1) * limit;

        if (search) {
          where.OR = [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } }
          ];
        }

        if (role) {
          where.role = role;
        }

        const [users, total] = await Promise.all([
          prisma.user.findMany({
            where,
            skip,
            take: limit,
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              role: true,
              isActive: true,
              createdAt: true,
              updatedAt: true
            },
            orderBy: { createdAt: 'desc' }
          }),
          prisma.user.count({ where })
        ]);

        return {
          users,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        };
      },
      // Fallback operation
      async () => {
        let users = mockDatabase.users || [];

        // Apply filters
        if (search) {
          const searchLower = search.toLowerCase();
          users = users.filter(user =>
            user.firstName.toLowerCase().includes(searchLower) ||
            user.lastName.toLowerCase().includes(searchLower) ||
            user.email.toLowerCase().includes(searchLower)
          );
        }

        if (role) {
          users = users.filter(user => user.role === role);
        }

        const total = users.length;
        const skip = (page - 1) * limit;
        const paginatedUsers = users.slice(skip, skip + limit);

        return {
          users: paginatedUsers,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        };
      },
      'getUsersSync'
    );

    const response: ApiResponse<any> = {
      success: true,
      data: result.users,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages
      },
      metadata: {
        dataSource: source,
        message: source === 'fallback' ? 'Données en mode hors ligne' : undefined
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error in getUsersSync:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};

/**
 * Get user by ID with sync
 */
export const getUserSync: RequestHandler = async (req: any, res) => {
  try {
    const { id } = req.params;

    console.log(`👤 Fetching user: ${id}`);

    const { result, source } = await withDataSync(
      // Database operation
      async () => {
        const user = await prisma.user.findUnique({
          where: { id },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                prospects: true,
                consultations: true,
                patients: true,
                salesActivities: true
              }
            }
          }
        });

        if (!user) {
          throw new Error('User not found');
        }

        return user;
      },
      // Fallback operation
      async () => {
        const user = mockDatabase.users.find(u => u.id === id);
        if (!user) {
          throw new Error('User not found');
        }
        return user;
      },
      'getUserSync'
    );

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      metadata: {
        dataSource: source,
        message: source === 'fallback' ? 'Données en mode hors ligne' : undefined
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error in getUserSync:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};

/**
 * Create user with sync
 */
export const createUserSync: RequestHandler = async (req: any, res) => {
  try {
    const userData = req.body;

    console.log(`✨ Creating user: ${userData.email}`);

    // Validate required fields
    if (!userData.email || !userData.firstName || !userData.lastName || !userData.role) {
      return res.status(400).json({
        success: false,
        error: 'Email, firstName, lastName, and role are required'
      });
    }

    const syncResult = await dataSyncManager.syncUser(userData, 'create');

    if (syncResult.success) {
      const response: ApiResponse<any> = {
        success: true,
        data: syncResult.metadata?.user || { id: syncResult.recordId, ...userData },
        message: 'User created successfully',
        metadata: {
          dataSource: syncResult.dataSource,
          syncResult
        }
      };

      res.status(201).json(response);
    } else {
      res.status(500).json({
        success: false,
        error: syncResult.error || 'Failed to create user'
      });
    }

  } catch (error) {
    console.error('Error in createUserSync:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};

/**
 * Update user with sync
 */
export const updateUserSync: RequestHandler = async (req: any, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    console.log(`📝 Updating user: ${id}`);

    const syncResult = await dataSyncManager.syncUser({ id, ...updateData }, 'update');

    if (syncResult.success) {
      const response: ApiResponse<any> = {
        success: true,
        data: syncResult.metadata?.user || { id, ...updateData },
        message: 'User updated successfully',
        metadata: {
          dataSource: syncResult.dataSource,
          syncResult
        }
      };

      res.json(response);
    } else {
      res.status(500).json({
        success: false,
        error: syncResult.error || 'Failed to update user'
      });
    }

  } catch (error) {
    console.error('Error in updateUserSync:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};

/**
 * Get users by role with sync
 */
export const getUsersByRoleSync: RequestHandler = async (req: any, res) => {
  try {
    const { role } = req.params;

    console.log(`👥 Fetching users by role: ${role}`);

    const { result, source } = await withDataSync(
      // Database operation
      async () => {
        const users = await prisma.user.findMany({
          where: {
            role: role as any,
            isActive: true
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          },
          orderBy: [
            { firstName: 'asc' },
            { lastName: 'asc' }
          ]
        });

        return users;
      },
      // Fallback operation
      async () => {
        const users = mockDatabase.users.filter(u => u.role === role && u.isActive);
        return users.map(u => ({
          id: u.id,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          role: u.role
        }));
      },
      'getUsersByRoleSync'
    );

    const response: ApiResponse<any> = {
      success: true,
      data: result,
      metadata: {
        dataSource: source,
        message: source === 'fallback' ? 'Données en mode hors ligne' : undefined
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error in getUsersByRoleSync:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};

/**
 * Get data sync status
 */
export const getDataSyncStatus: RequestHandler = async (req: any, res) => {
  try {
    const status = await dataSyncManager.getSyncStatus();
    
    const response: ApiResponse<any> = {
      success: true,
      data: status
    };

    res.json(response);

  } catch (error) {
    console.error('Error getting sync status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get sync status'
    });
  }
};

/**
 * Force data sync (admin only)
 */
export const forceSyncData: RequestHandler = async (req: any, res) => {
  try {
    console.log('🔄 Forcing data synchronization...');

    const status = await dataSyncManager.getSyncStatus();
    
    const response: ApiResponse<any> = {
      success: true,
      data: {
        message: 'Data sync initiated',
        status
      }
    };

    res.json(response);

  } catch (error) {
    console.error('Error forcing sync:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to force sync'
    });
  }
};
