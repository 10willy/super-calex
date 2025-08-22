/**
 * CALEX'OPTIC - Unified Database Setup Script
 * 
 * This script sets up the unified MySQL database for CALEX'OPTIC
 * and ensures all data is properly migrated and standardized.
 */

import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

class DatabaseSetup {
  constructor() {
    this.prisma = new PrismaClient();
    this.log = this.createLogger();
  }

  createLogger() {
    return {
      info: (msg) => console.log(`ℹ️  ${new Date().toISOString()} - ${msg}`),
      success: (msg) => console.log(`✅ ${new Date().toISOString()} - ${msg}`),
      warning: (msg) => console.log(`⚠️  ${new Date().toISOString()} - ${msg}`),
      error: (msg) => console.error(`❌ ${new Date().toISOString()} - ${msg}`)
    };
  }

  async checkXAMPPConnection() {
    this.log.info('Checking XAMPP MySQL connection...');
    
    try {
      await this.prisma.$connect();
      this.log.success('XAMPP MySQL connection established');
      return true;
    } catch (error) {
      this.log.error('Failed to connect to XAMPP MySQL');
      this.log.error('Please ensure:');
      console.log('  1. XAMPP is installed and running');
      console.log('  2. MySQL service is started in XAMPP Control Panel');
      console.log('  3. Database "calex_optic" exists');
      console.log('  4. .env file has correct DATABASE_URL');
      return false;
    }
  }

  async generatePrismaClient() {
    this.log.info('Generating Prisma client...');
    
    try {
      execSync('npx prisma generate', { stdio: 'inherit' });
      this.log.success('Prisma client generated successfully');
    } catch (error) {
      this.log.error('Failed to generate Prisma client');
      throw error;
    }
  }

  async runMigrations() {
    this.log.info('Running database migrations...');
    
    try {
      // Create migration for the unified schema
      execSync('npx prisma migrate dev --name unified-prospect-patient-system', { 
        stdio: 'inherit' 
      });
      this.log.success('Database migrations completed');
    } catch (error) {
      this.log.warning('Migration failed, attempting database push...');
      try {
        execSync('npx prisma db push', { stdio: 'inherit' });
        this.log.success('Database schema pushed successfully');
      } catch (pushError) {
        this.log.error('Failed to update database schema');
        throw pushError;
      }
    }
  }

  async seedDatabase() {
    this.log.info('Seeding database with initial data...');
    
    try {
      // Create default users if they don't exist
      const adminExists = await this.prisma.user.findFirst({
        where: { email: 'admin@calexoptic.com' }
      });

      if (!adminExists) {
        this.log.info('Creating default admin user...');
        // Note: This would typically be handled by the auth system
        // We're just ensuring the user exists in the database
        this.log.warning('Please run the application to initialize default users');
      }

      // Create sample suppliers if none exist
      const supplierCount = await this.prisma.supplier.count();
      if (supplierCount === 0) {
        await this.createSampleSuppliers();
      }

      this.log.success('Database seeding completed');
    } catch (error) {
      this.log.error(`Database seeding failed: ${error.message}`);
    }
  }

  async createSampleSuppliers() {
    const suppliers = [
      {
        name: 'Essilor Cameroun',
        contact: 'Service Commercial',
        email: 'contact@essilor.cm',
        phone: '+237 233 42 67 89',
        address: 'Zone Industrielle, Douala, Cameroun',
        specialties: ['progressive_lenses', 'anti_reflection', 'photochromic']
      },
      {
        name: 'Zeiss Afrique Centrale',
        contact: 'Marie Kouam',
        email: 'marie.kouam@zeiss.com',
        phone: '+237 696 78 90 12',
        address: 'Akwa, Douala, Cameroun',
        specialties: ['precision_lenses', 'anti_blue_light', 'driving_lenses']
      },
      {
        name: 'Hoya Vision Care',
        contact: 'Jean Baptiste',
        email: 'jb.sales@hoya.cm',
        phone: '+237 677 45 32 18',
        address: 'Bonanjo, Douala, Cameroun',
        specialties: ['single_vision', 'bifocal', 'varifocal']
      }
    ];

    for (const supplier of suppliers) {
      await this.prisma.supplier.create({
        data: supplier
      });
    }

    this.log.success(`Created ${suppliers.length} sample suppliers`);
  }

  async validateDataIntegrity() {
    this.log.info('Validating data integrity...');
    
    try {
      // Check for orphaned records
      const orphanedPayments = await this.prisma.payment.count({
        where: {
          patient: null
        }
      });

      const orphanedConsultations = await this.prisma.consultation.count({
        where: {
          patient: null
        }
      });

      if (orphanedPayments > 0) {
        this.log.warning(`Found ${orphanedPayments} payments without valid patient records`);
      }

      if (orphanedConsultations > 0) {
        this.log.warning(`Found ${orphanedConsultations} consultations without valid patient records`);
      }

      // Validate prospect conversions
      const convertedProspects = await this.prisma.prospect.count({
        where: {
          isConverted: true,
          convertedPatientId: {
            not: null
          }
        }
      });

      const prospectConversions = await this.prisma.prospectConversion.count();

      this.log.info(`Converted prospects: ${convertedProspects}`);
      this.log.info(`Prospect conversion records: ${prospectConversions}`);

      this.log.success('Data integrity validation completed');
    } catch (error) {
      this.log.error(`Data integrity validation failed: ${error.message}`);
    }
  }

  async generateDatabaseReport() {
    this.log.info('Generating database report...');
    
    try {
      const stats = {
        users: await this.prisma.user.count(),
        patients: await this.prisma.patient.count(),
        prospects: await this.prisma.prospect.count(),
        convertedProspects: await this.prisma.prospect.count({
          where: { isConverted: true }
        }),
        consultations: await this.prisma.consultation.count(),
        payments: await this.prisma.payment.count(),
        prescriptions: await this.prisma.prescription.count(),
        suppliers: await this.prisma.supplier.count(),
        lensOrders: await this.prisma.lensOrder.count(),
        insuranceClaims: await this.prisma.insuranceClaim.count(),
        prospectConversions: await this.prisma.prospectConversion.count(),
        revenueAttributions: await this.prisma.revenueAttribution.count()
      };

      const report = {
        timestamp: new Date().toISOString(),
        database: 'calex_optic',
        status: 'unified',
        statistics: stats,
        conversionRate: stats.prospects > 0 ? 
          ((stats.convertedProspects / stats.prospects) * 100).toFixed(2) + '%' : '0%'
      };

      const reportPath = `database-report-${Date.now()}.json`;
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
      
      this.log.success(`Database report saved to: ${reportPath}`);
      
      // Print summary
      console.log('\n📊 DATABASE SUMMARY:');
      console.log(`   Total Users: ${stats.users}`);
      console.log(`   Total Patients: ${stats.patients}`);
      console.log(`   Total Prospects: ${stats.prospects}`);
      console.log(`   Converted Prospects: ${stats.convertedProspects} (${report.conversionRate})`);
      console.log(`   Total Consultations: ${stats.consultations}`);
      console.log(`   Total Payments: ${stats.payments}`);
      console.log(`   Revenue Attributions: ${stats.revenueAttributions}`);
      
      return report;
    } catch (error) {
      this.log.error(`Failed to generate database report: ${error.message}`);
    }
  }

  async disconnect() {
    await this.prisma.$disconnect();
    this.log.info('Database connection closed');
  }
}

// Main execution
async function main() {
  const setup = new DatabaseSetup();
  
  try {
    console.log('🚀 CALEX\'OPTIC Unified Database Setup');
    console.log('=====================================\n');

    // Check XAMPP connection
    const connected = await setup.checkXAMPPConnection();
    if (!connected) {
      process.exit(1);
    }

    // Generate Prisma client
    await setup.generatePrismaClient();

    // Run migrations
    await setup.runMigrations();

    // Seed database
    await setup.seedDatabase();

    // Validate data integrity
    await setup.validateDataIntegrity();

    // Generate report
    await setup.generateDatabaseReport();

    console.log('\n🎉 Database setup completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Run the prospect migration: npm run migrate:prospects');
    console.log('2. Start the application: npm run dev');
    console.log('3. Test the unified system with sample data');

  } catch (error) {
    console.error('\n💥 Database setup failed:', error);
    process.exit(1);
  } finally {
    await setup.disconnect();
  }
}

// Export for programmatic use
module.exports = { DatabaseSetup };

// Run if called directly
if (require.main === module) {
  main();
}
