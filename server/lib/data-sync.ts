/**
 * Data Synchronization Middleware for CALEX'OPTIC
 * Ensures robust data sync between API and MySQL with fallback mechanisms
 */

import { RequestHandler } from 'express';
import prisma from './prisma';
import { mockDatabase } from './database';
import { enhancedAuthUtils } from './auth';

export interface SyncOptions {
  enableFallback: boolean;
  enableLogging: boolean;
  enableValidation: boolean;
  enableBackup: boolean;
}

export interface SyncResult {
  success: boolean;
  dataSource: 'database' | 'fallback' | 'hybrid';
  operation: string;
  recordId?: string;
  error?: string;
  metadata?: any;
}

class DataSyncManager {
  private static instance: DataSyncManager;
  private isOnline = false;
  private lastHealthCheck = 0;
  private healthCheckInterval = 30000; // 30 seconds

  static getInstance(): DataSyncManager {
    if (!DataSyncManager.instance) {
      DataSyncManager.instance = new DataSyncManager();
    }
    return DataSyncManager.instance;
  }

  /**
   * Check database connectivity
   */
  async checkDatabaseConnectivity(): Promise<boolean> {
    const now = Date.now();
    
    // Skip if recently checked
    if (now - this.lastHealthCheck < this.healthCheckInterval) {
      return this.isOnline;
    }

    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      this.isOnline = true;
      this.lastHealthCheck = now;
      return true;
    } catch (error) {
      this.isOnline = false;
      this.lastHealthCheck = now;
      console.warn('📡 Database connectivity check failed:', error.message);
      return false;
    }
  }

  /**
   * Sync user data with fallback
   */
  async syncUser(userData: any, operation: 'create' | 'update' | 'delete' | 'read'): Promise<SyncResult> {
    const isConnected = await this.checkDatabaseConnectivity();

    try {
      if (isConnected) {
        switch (operation) {
          case 'create':
            const createdUser = await prisma.user.create({
              data: {
                email: userData.email,
                firstName: userData.firstName,
                lastName: userData.lastName,
                role: userData.role,
                password: userData.password,
                isActive: userData.isActive ?? true
              }
            });
            
            // Sync to fallback for consistency
            const { password, ...publicUser } = createdUser;
            mockDatabase.users.push(publicUser as any);
            
            return {
              success: true,
              dataSource: 'database',
              operation: 'create',
              recordId: createdUser.id,
              metadata: { fallbackSynced: true }
            };

          case 'read':
            if (userData.id) {
              const user = await prisma.user.findUnique({
                where: { id: userData.id },
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                  role: true,
                  isActive: true,
                  createdAt: true,
                  updatedAt: true
                }
              });
              return {
                success: !!user,
                dataSource: 'database',
                operation: 'read',
                recordId: userData.id,
                metadata: { user }
              };
            }
            break;

          case 'update':
            const updatedUser = await prisma.user.update({
              where: { id: userData.id },
              data: userData,
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
              }
            });
            
            // Sync to fallback
            const userIndex = mockDatabase.users.findIndex(u => u.id === userData.id);
            if (userIndex !== -1) {
              mockDatabase.users[userIndex] = { ...mockDatabase.users[userIndex], ...updatedUser };
            }
            
            return {
              success: true,
              dataSource: 'database',
              operation: 'update',
              recordId: updatedUser.id,
              metadata: { fallbackSynced: true }
            };

          default:
            throw new Error(`Unsupported operation: ${operation}`);
        }
      } else {
        throw new Error('Database not available');
      }
    } catch (error) {
      console.warn(`⚠️ Database operation failed, using fallback: ${error.message}`);
      
      // Fallback to enhanced auth utils
      switch (operation) {
        case 'create':
          const fallbackUser = await enhancedAuthUtils.createUser(userData);
          return {
            success: true,
            dataSource: 'fallback',
            operation: 'create',
            recordId: fallbackUser.id,
            metadata: { needsDbSync: true }
          };

        case 'read':
          const user = mockDatabase.users.find(u => u.id === userData.id);
          return {
            success: !!user,
            dataSource: 'fallback',
            operation: 'read',
            recordId: userData.id,
            metadata: { user }
          };

        default:
          return {
            success: false,
            dataSource: 'fallback',
            operation,
            error: `Fallback operation ${operation} not implemented`
          };
      }
    }

    return {
      success: false,
      dataSource: 'fallback',
      operation,
      error: 'Operation failed'
    };
  }

  /**
   * Sync patient data with comprehensive fallback
   */
  async syncPatient(patientData: any, operation: 'create' | 'update' | 'read' | 'list'): Promise<SyncResult> {
    const isConnected = await this.checkDatabaseConnectivity();

    try {
      if (isConnected) {
        switch (operation) {
          case 'create':
            const createdPatient = await prisma.patient.create({
              data: patientData,
              include: {
                insuranceInfo: true,
                salesRep: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              }
            });

            return {
              success: true,
              dataSource: 'database',
              operation: 'create',
              recordId: createdPatient.id,
              metadata: { patient: createdPatient }
            };

          case 'list':
            const patients = await prisma.patient.findMany({
              where: patientData.where || {},
              skip: patientData.skip || 0,
              take: patientData.take || 50,
              include: {
                insuranceInfo: true,
                salesRep: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              },
              orderBy: { createdAt: 'desc' }
            });

            return {
              success: true,
              dataSource: 'database',
              operation: 'list',
              metadata: { patients, count: patients.length }
            };

          case 'read':
            const patient = await prisma.patient.findUnique({
              where: { id: patientData.id },
              include: {
                insuranceInfo: true,
                consultations: {
                  include: {
                    doctor: {
                      select: { id: true, firstName: true, lastName: true }
                    }
                  },
                  orderBy: { date: 'desc' }
                },
                payments: {
                  orderBy: { createdAt: 'desc' }
                },
                workflowSteps: {
                  include: {
                    performer: {
                      select: { id: true, firstName: true, lastName: true }
                    }
                  },
                  orderBy: { startedAt: 'desc' }
                }
              }
            });

            return {
              success: !!patient,
              dataSource: 'database',
              operation: 'read',
              recordId: patientData.id,
              metadata: { patient }
            };

          default:
            throw new Error(`Unsupported operation: ${operation}`);
        }
      } else {
        throw new Error('Database not available');
      }
    } catch (error) {
      console.warn(`⚠️ Patient operation failed, using fallback: ${error.message}`);
      
      // Basic fallback for patients
      switch (operation) {
        case 'create':
          const fallbackPatient = {
            id: `patient_${Date.now()}`,
            ...patientData,
            createdAt: new Date(),
            updatedAt: new Date()
          };

          return {
            success: true,
            dataSource: 'fallback',
            operation: 'create',
            recordId: fallbackPatient.id,
            metadata: { patient: fallbackPatient, needsDbSync: true }
          };

        case 'list':
          // Return empty list in fallback mode
          return {
            success: true,
            dataSource: 'fallback',
            operation: 'list',
            metadata: { patients: [], count: 0, message: 'Fallback mode - limited data' }
          };

        default:
          return {
            success: false,
            dataSource: 'fallback',
            operation,
            error: `Fallback operation ${operation} not fully implemented for patients`
          };
      }
    }
  }

  /**
   * Sync prospect data with comprehensive fallback
   */
  async syncProspect(prospectData: any, operation: 'create' | 'update' | 'read' | 'list'): Promise<SyncResult> {
    const isConnected = await this.checkDatabaseConnectivity();

    try {
      if (isConnected) {
        switch (operation) {
          case 'create':
            const createdProspect = await prisma.prospect.create({
              data: prospectData,
              include: {
                commercial: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            });

            return {
              success: true,
              dataSource: 'database',
              operation: 'create',
              recordId: createdProspect.id,
              metadata: { prospect: createdProspect }
            };

          case 'list':
            const prospects = await prisma.prospect.findMany({
              where: prospectData.where || {},
              skip: prospectData.skip || 0,
              take: prospectData.take || 50,
              include: {
                commercial: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                },
                conversion: true,
                salesActivities: {
                  take: 3,
                  orderBy: { completedDate: 'desc' }
                }
              },
              orderBy: { createdAt: 'desc' }
            });

            return {
              success: true,
              dataSource: 'database',
              operation: 'list',
              metadata: { prospects, count: prospects.length }
            };

          case 'update':
            const updatedProspect = await prisma.prospect.update({
              where: { id: prospectData.id },
              data: prospectData.data,
              include: {
                commercial: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            });

            return {
              success: true,
              dataSource: 'database',
              operation: 'update',
              recordId: updatedProspect.id,
              metadata: { prospect: updatedProspect }
            };

          default:
            throw new Error(`Unsupported operation: ${operation}`);
        }
      } else {
        throw new Error('Database not available');
      }
    } catch (error) {
      console.warn(`⚠️ Prospect operation failed, using fallback: ${error.message}`);
      
      // Fallback for prospects
      switch (operation) {
        case 'create':
          const fallbackProspect = {
            id: `prospect_${Date.now()}`,
            ...prospectData,
            status: 'SCHEDULED',
            isConverted: false,
            createdAt: new Date(),
            updatedAt: new Date()
          };

          return {
            success: true,
            dataSource: 'fallback',
            operation: 'create',
            recordId: fallbackProspect.id,
            metadata: { prospect: fallbackProspect, needsDbSync: true }
          };

        case 'list':
          // Mock prospects for commercial user
          const mockProspects = [
            {
              id: 'mock_1',
              clientName: 'Jean Martin (Mock)',
              commercialId: prospectData.where?.commercialId || 'unknown',
              company: 'Entreprise Test',
              phone: '+237 6 00 00 00 00',
              appointmentDate: new Date(),
              status: 'SCHEDULED',
              estimatedValue: 150000,
              isConverted: false,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          ];

          return {
            success: true,
            dataSource: 'fallback',
            operation: 'list',
            metadata: { 
              prospects: mockProspects, 
              count: mockProspects.length,
              message: 'Données en mode hors ligne'
            }
          };

        default:
          return {
            success: false,
            dataSource: 'fallback',
            operation,
            error: `Fallback operation ${operation} not implemented for prospects`
          };
      }
    }
  }

  /**
   * Get sync status
   */
  async getSyncStatus(): Promise<{
    isConnected: boolean;
    lastCheck: Date;
    dataSource: 'database' | 'fallback';
    pendingSyncs: number;
  }> {
    const isConnected = await this.checkDatabaseConnectivity();
    
    return {
      isConnected,
      lastCheck: new Date(this.lastHealthCheck),
      dataSource: isConnected ? 'database' : 'fallback',
      pendingSyncs: 0 // TODO: Implement pending sync tracking
    };
  }
}

// Export singleton instance
export const dataSyncManager = DataSyncManager.getInstance();

/**
 * Middleware to ensure data synchronization
 */
export const dataSyncMiddleware = (options: Partial<SyncOptions> = {}): RequestHandler => {
  const defaultOptions: SyncOptions = {
    enableFallback: true,
    enableLogging: true,
    enableValidation: true,
    enableBackup: false,
    ...options
  };

  return async (req: any, res, next) => {
    // Add sync manager to request
    req.dataSync = dataSyncManager;
    req.syncOptions = defaultOptions;

    // Log sync status if enabled
    if (defaultOptions.enableLogging) {
      const status = await dataSyncManager.getSyncStatus();
      console.log(`📡 Data sync status: ${status.dataSource} (connected: ${status.isConnected})`);
    }

    next();
  };
};

/**
 * Helper function to wrap database operations with sync
 */
export const withDataSync = async <T>(
  operation: () => Promise<T>,
  fallback: () => Promise<T>,
  context: string = 'unknown'
): Promise<{ result: T; source: 'database' | 'fallback' }> => {
  const isConnected = await dataSyncManager.checkDatabaseConnectivity();

  try {
    if (isConnected) {
      const result = await operation();
      console.log(`✅ ${context}: Database operation successful`);
      return { result, source: 'database' };
    } else {
      throw new Error('Database not available');
    }
  } catch (error) {
    console.warn(`⚠️ ${context}: Database operation failed, using fallback:`, error.message);
    const result = await fallback();
    return { result, source: 'fallback' };
  }
};

export default dataSyncManager;
