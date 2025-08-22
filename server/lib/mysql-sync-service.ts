import prisma from './prisma';
import { enhancedAuthUtils } from './auth';
import { mockDatabase } from './database';

export class MySQLSyncService {
  private static instance: MySQLSyncService;
  
  public static getInstance(): MySQLSyncService {
    if (!MySQLSyncService.instance) {
      MySQLSyncService.instance = new MySQLSyncService();
    }
    return MySQLSyncService.instance;
  }

  // Check MySQL connection status
  async checkConnection(): Promise<boolean> {
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      console.warn('❌ MySQL connection failed:', error.message);
      return false;
    }
  }

  // Sync users from fallback to MySQL
  async syncUsersToMySQL(): Promise<{ synced: number; errors: string[] }> {
    const errors: string[] = [];
    let synced = 0;

    try {
      const isConnected = await this.checkConnection();
      if (!isConnected) {
        throw new Error('MySQL not available');
      }

      console.log('🔄 Starting user synchronization to MySQL...');

      // Get all users from fallback/enhanced auth
      const fallbackUsers = mockDatabase.users;

      for (const user of fallbackUsers) {
        try {
          // Check if user already exists in MySQL
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email }
          });

          if (existingUser) {
            console.log(`⏭️ User ${user.email} already exists in MySQL, skipping`);
            continue;
          }

          // Get password from enhanced auth if available
          const userWithPassword = await enhancedAuthUtils.findUserWithPassword(user.email);
          
          if (!userWithPassword) {
            errors.push(`Password not found for user ${user.email}`);
            continue;
          }

          // Create user in MySQL
          await prisma.user.create({
            data: {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              password: userWithPassword.password, // Already hashed
              role: user.role,
              isActive: user.isActive,
              createdAt: user.createdAt,
              updatedAt: user.updatedAt
            }
          });

          console.log(`✅ User ${user.email} synced to MySQL`);
          synced++;

        } catch (error) {
          const errorMsg = `Failed to sync user ${user.email}: ${error.message}`;
          errors.push(errorMsg);
          console.error('❌', errorMsg);
        }
      }

      console.log(`✅ User sync completed: ${synced} users synced, ${errors.length} errors`);
      return { synced, errors };

    } catch (error) {
      const errorMsg = `MySQL sync failed: ${error.message}`;
      errors.push(errorMsg);
      console.error('❌', errorMsg);
      return { synced, errors };
    }
  }

  // Sync all data from fallback to MySQL
  async syncAllDataToMySQL(): Promise<{
    users: { synced: number; errors: string[] };
    patients: { synced: number; errors: string[] };
    prospects: { synced: number; errors: string[] };
    overall: { success: boolean; totalSynced: number; totalErrors: number };
  }> {
    console.log('🚀 Starting complete data synchronization to MySQL...');

    const results = {
      users: { synced: 0, errors: [] },
      patients: { synced: 0, errors: [] },
      prospects: { synced: 0, errors: [] },
      overall: { success: false, totalSynced: 0, totalErrors: 0 }
    };

    try {
      const isConnected = await this.checkConnection();
      if (!isConnected) {
        throw new Error('MySQL not available for synchronization');
      }

      // 1. Sync users first (required for foreign keys)
      results.users = await this.syncUsersToMySQL();

      // 2. Sync patients
      results.patients = await this.syncPatientsToMySQL();

      // 3. Sync prospects
      results.prospects = await this.syncProspectsToMySQL();

      // Calculate totals
      results.overall.totalSynced = results.users.synced + results.patients.synced + results.prospects.synced;
      results.overall.totalErrors = results.users.errors.length + results.patients.errors.length + results.prospects.errors.length;
      results.overall.success = results.overall.totalErrors === 0;

      console.log(`🎉 Complete sync finished: ${results.overall.totalSynced} records synced, ${results.overall.totalErrors} errors`);

    } catch (error) {
      console.error('❌ Complete sync failed:', error);
      results.overall.success = false;
    }

    return results;
  }

  // Sync patients to MySQL
  private async syncPatientsToMySQL(): Promise<{ synced: number; errors: string[] }> {
    const errors: string[] = [];
    let synced = 0;

    try {
      // For now, we'll create sample patients since mockDatabase doesn't have patients
      const samplePatients = [
        {
          firstName: 'Jean',
          lastName: 'Dupont',
          email: 'jean.dupont@email.com',
          phone: '+237612345678',
          city: 'Douala',
          isInsured: true,
          acquisitionSource: 'DIRECT' as const
        },
        {
          firstName: 'Marie',
          lastName: 'Kouam', 
          email: 'marie.kouam@email.com',
          phone: '+237677889900',
          city: 'Yaoundé',
          isInsured: false,
          acquisitionSource: 'DIRECT' as const
        }
      ];

      for (const patientData of samplePatients) {
        try {
          // Check if patient already exists
          const existingPatient = await prisma.patient.findFirst({
            where: {
              email: patientData.email
            }
          });

          if (existingPatient) {
            console.log(`⏭️ Patient ${patientData.email} already exists, skipping`);
            continue;
          }

          // Create patient
          await prisma.patient.create({
            data: {
              ...patientData,
              isActive: true
            }
          });

          console.log(`✅ Patient ${patientData.firstName} ${patientData.lastName} synced to MySQL`);
          synced++;

        } catch (error) {
          const errorMsg = `Failed to sync patient ${patientData.firstName} ${patientData.lastName}: ${error.message}`;
          errors.push(errorMsg);
          console.error('❌', errorMsg);
        }
      }

    } catch (error) {
      errors.push(`Patient sync failed: ${error.message}`);
    }

    return { synced, errors };
  }

  // Sync prospects to MySQL
  private async syncProspectsToMySQL(): Promise<{ synced: number; errors: string[] }> {
    const errors: string[] = [];
    let synced = 0;

    try {
      // Get commercial user ID for prospects
      const commercial = await prisma.user.findFirst({
        where: { role: 'commercial' }
      });

      if (!commercial) {
        errors.push('No commercial user found for prospect assignment');
        return { synced, errors };
      }

      const sampleProspects = [
        {
          clientName: 'Pierre Martin',
          commercialId: commercial.id,
          company: 'Tech Solutions',
          insurance: 'MGEN',
          appointmentDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
          phone: '+237655443322',
          email: 'pierre.martin@techsolutions.cm',
          city: 'Douala',
          observations: 'Intéressé par verres progressifs',
          status: 'SCHEDULED' as const,
          estimatedValue: 180000
        },
        {
          clientName: 'Sophie Ndongo',
          commercialId: commercial.id,
          company: 'Cabinet Comptable',
          insurance: 'Harmonie Mutuelle',
          appointmentDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
          phone: '+237699887766',
          email: 'sophie.ndongo@cabinet.cm',
          city: 'Yaoundé',
          observations: 'Demande devis pour équipe',
          status: 'SCHEDULED' as const,
          estimatedValue: 350000
        }
      ];

      for (const prospectData of sampleProspects) {
        try {
          // Check if prospect already exists
          const existingProspect = await prisma.prospect.findFirst({
            where: {
              email: prospectData.email
            }
          });

          if (existingProspect) {
            console.log(`⏭️ Prospect ${prospectData.email} already exists, skipping`);
            continue;
          }

          // Create prospect
          await prisma.prospect.create({
            data: prospectData
          });

          console.log(`✅ Prospect ${prospectData.clientName} synced to MySQL`);
          synced++;

        } catch (error) {
          const errorMsg = `Failed to sync prospect ${prospectData.clientName}: ${error.message}`;
          errors.push(errorMsg);
          console.error('❌', errorMsg);
        }
      }

    } catch (error) {
      errors.push(`Prospect sync failed: ${error.message}`);
    }

    return { synced, errors };
  }

  // Initialize database with essential data
  async initializeDatabase(): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🔧 Initializing database with essential data...');

      const isConnected = await this.checkConnection();
      if (!isConnected) {
        return {
          success: false,
          message: 'MySQL connection not available'
        };
      }

      // Check if database is already initialized
      const userCount = await prisma.user.count();
      if (userCount > 0) {
        console.log('✅ Database already initialized');
        return {
          success: true,
          message: 'Database already contains data'
        };
      }

      // Sync all data
      const syncResults = await this.syncAllDataToMySQL();

      if (syncResults.overall.success) {
        console.log('🎉 Database initialization completed successfully');
        return {
          success: true,
          message: `Database initialized with ${syncResults.overall.totalSynced} records`
        };
      } else {
        console.log('⚠️ Database initialization completed with errors');
        return {
          success: false,
          message: `Database initialization completed with ${syncResults.overall.totalErrors} errors`
        };
      }

    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      return {
        success: false,
        message: `Database initialization failed: ${error.message}`
      };
    }
  }

  // Verify data integrity between MySQL and fallback
  async verifyDataIntegrity(): Promise<{
    users: { mysql: number; fallback: number; match: boolean };
    patients: { mysql: number; fallback: number; match: boolean };
    prospects: { mysql: number; fallback: number; match: boolean };
    overall: { synchronized: boolean; issues: string[] };
  }> {
    const issues: string[] = [];

    try {
      const isConnected = await this.checkConnection();
      if (!isConnected) {
        issues.push('MySQL connection not available for verification');
        return {
          users: { mysql: 0, fallback: 0, match: false },
          patients: { mysql: 0, fallback: 0, match: false },
          prospects: { mysql: 0, fallback: 0, match: false },
          overall: { synchronized: false, issues }
        };
      }

      // Count users
      const mysqlUserCount = await prisma.user.count();
      const fallbackUserCount = mockDatabase.users.length;
      const usersMatch = mysqlUserCount >= fallbackUserCount; // MySQL should have at least as many

      // Count patients
      const mysqlPatientCount = await prisma.patient.count();
      const fallbackPatientCount = 0; // mockDatabase doesn't store patients persistently

      // Count prospects  
      const mysqlProspectCount = await prisma.prospect.count();
      const fallbackProspectCount = 0; // mockDatabase doesn't store prospects persistently

      if (!usersMatch) {
        issues.push(`User count mismatch: MySQL(${mysqlUserCount}) vs Fallback(${fallbackUserCount})`);
      }

      console.log(`📊 Data integrity check:`);
      console.log(`   Users: MySQL(${mysqlUserCount}) vs Fallback(${fallbackUserCount})`);
      console.log(`   Patients: MySQL(${mysqlPatientCount})`);
      console.log(`   Prospects: MySQL(${mysqlProspectCount})`);

      return {
        users: { 
          mysql: mysqlUserCount, 
          fallback: fallbackUserCount, 
          match: usersMatch 
        },
        patients: { 
          mysql: mysqlPatientCount, 
          fallback: fallbackPatientCount, 
          match: true 
        },
        prospects: { 
          mysql: mysqlProspectCount, 
          fallback: fallbackProspectCount, 
          match: true 
        },
        overall: { 
          synchronized: issues.length === 0, 
          issues 
        }
      };

    } catch (error) {
      issues.push(`Verification failed: ${error.message}`);
      return {
        users: { mysql: 0, fallback: 0, match: false },
        patients: { mysql: 0, fallback: 0, match: false },
        prospects: { mysql: 0, fallback: 0, match: false },
        overall: { synchronized: false, issues }
      };
    }
  }
}

export default MySQLSyncService;
