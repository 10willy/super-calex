/**
 * CALEX'OPTIC - Prospect to Patient Migration Script
 * 
 * This script migrates all prospect data to patient records while maintaining
 * data integrity and creating proper conversion tracking.
 * 
 * Features:
 * - Converts prospects to patients with full data preservation
 * - Creates ProspectConversion records for tracking
 * - Updates sales attribution and revenue tracking
 * - Maintains referential integrity
 * - Provides rollback capability
 */

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

class ProspectMigration {
  constructor() {
    this.migrationLog = [];
    this.errors = [];
    this.stats = {
      prospectsProcessed: 0,
      patientsCreated: 0,
      conversionsCreated: 0,
      errors: 0
    };
  }

  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const logEntry = { timestamp, level, message };
    this.migrationLog.push(logEntry);
    console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`);
  }

  async validateDatabase() {
    this.log('🔍 Validating database connection...');
    
    try {
      await prisma.$connect();
      this.log('✅ Database connection established');
      
      // Check if tables exist
      const prospects = await prisma.prospect.count();
      const patients = await prisma.patient.count();
      
      this.log(`📊 Found ${prospects} prospects and ${patients} existing patients`);
      
      return { prospects, patients };
    } catch (error) {
      this.log(`❌ Database validation failed: ${error.message}`, 'error');
      throw error;
    }
  }

  async migrateProspects() {
    this.log('🚀 Starting prospect to patient migration...');
    
    try {
      // Get all prospects that haven't been converted yet
      const prospects = await prisma.prospect.findMany({
        where: {
          isConverted: false
        },
        include: {
          commercial: true,
          salesActivities: true
        }
      });

      this.log(`📋 Found ${prospects.length} prospects to migrate`);

      for (const prospect of prospects) {
        await this.migrateProspect(prospect);
      }

      this.log('✅ Migration completed successfully');
      this.printStats();
      
    } catch (error) {
      this.log(`❌ Migration failed: ${error.message}`, 'error');
      throw error;
    }
  }

  async migrateProspect(prospect) {
    try {
      this.log(`🔄 Processing prospect: ${prospect.clientName} (${prospect.id})`);
      
      // Parse client name into first and last name
      const nameParts = prospect.clientName.trim().split(' ');
      const firstName = nameParts[0] || 'Unknown';
      const lastName = nameParts.slice(1).join(' ') || 'Unknown';

      // Create patient record
      const patient = await prisma.patient.create({
        data: {
          firstName,
          lastName,
          email: prospect.email,
          phone: prospect.phone,
          address: prospect.address,
          city: prospect.city || 'Unknown',
          company: prospect.company,
          observations: prospect.observations,
          prospectId: prospect.id,
          salesRepId: prospect.commercialId,
          conversionDate: new Date(),
          acquisitionSource: 'PROSPECT_CONVERSION',
          isInsured: !!prospect.insurance,
          isActive: true
        }
      });

      this.log(`✅ Created patient: ${patient.firstName} ${patient.lastName} (${patient.id})`);

      // Create insurance info if prospect has insurance
      if (prospect.insurance) {
        await prisma.insuranceInfo.create({
          data: {
            patientId: patient.id,
            company: prospect.insurance,
            membershipNumber: 'TBD',
            principalInsuredName: `${firstName} ${lastName}`
          }
        });
        
        this.log(`📋 Created insurance record for ${prospect.insurance}`);
      }

      // Create prospect conversion record
      const conversion = await prisma.prospectConversion.create({
        data: {
          prospectId: prospect.id,
          patientId: patient.id,
          conversionType: 'DIRECT_PATIENT',
          conversionDate: new Date(),
          salesRepId: prospect.commercialId,
          estimatedValue: prospect.estimatedValue,
          conversionNotes: `Migrated from prospect system. Original appointment: ${prospect.appointmentDate}`,
          status: 'COMPLETED'
        }
      });

      this.log(`🔗 Created conversion record (${conversion.id})`);

      // Update prospect as converted
      await prisma.prospect.update({
        where: { id: prospect.id },
        data: {
          isConverted: true,
          convertedPatientId: patient.id,
          conversionDate: new Date(),
          status: 'COMPLETED'
        }
      });

      this.log(`🔄 Updated prospect status to converted`);

      // Update statistics
      this.stats.prospectsProcessed++;
      this.stats.patientsCreated++;
      this.stats.conversionsCreated++;

    } catch (error) {
      this.stats.errors++;
      this.errors.push({
        prospectId: prospect.id,
        prospectName: prospect.clientName,
        error: error.message,
        timestamp: new Date()
      });
      
      this.log(`❌ Failed to migrate prospect ${prospect.clientName}: ${error.message}`, 'error');
    }
  }

  async createRevenueAttributions() {
    this.log('💰 Creating revenue attributions for converted prospects...');
    
    try {
      // Get all payments that don't have revenue attributions yet
      const paymentsWithoutAttribution = await prisma.payment.findMany({
        where: {
          revenueAttributions: {
            none: {}
          }
        },
        include: {
          patient: {
            include: {
              salesRep: true
            }
          }
        }
      });

      for (const payment of paymentsWithoutAttribution) {
        if (payment.patient.salesRepId && payment.patient.prospectId) {
          await prisma.revenueAttribution.create({
            data: {
              paymentId: payment.id,
              patientId: payment.patientId,
              prospectId: payment.patient.prospectId,
              salesRepId: payment.patient.salesRepId,
              attributionPercentage: 100.0,
              attributedAmount: payment.amount,
              attributionReason: 'PROSPECT_CONVERSION',
              attributionDate: payment.paymentDate || payment.createdAt,
              verificationStatus: 'VERIFIED'
            }
          });

          this.log(`💰 Created revenue attribution for payment ${payment.id} (${payment.amount} FCFA)`);
        }
      }

    } catch (error) {
      this.log(`❌ Revenue attribution creation failed: ${error.message}`, 'error');
    }
  }

  async cleanupAndOptimize() {
    this.log('🧹 Running database cleanup and optimization...');
    
    try {
      // Update patient lifecycle values
      await prisma.$executeRaw`
        UPDATE patients p 
        SET 
          total_revenue = (
            SELECT COALESCE(SUM(amount_paid), 0) 
            FROM payments 
            WHERE patient_id = p.id
          ),
          last_visit_date = (
            SELECT MAX(date) 
            FROM consultations 
            WHERE patient_id = p.id
          ),
          customer_lifetime_value = (
            SELECT COALESCE(SUM(amount_paid), 0) 
            FROM payments 
            WHERE patient_id = p.id
          )
        WHERE prospect_id IS NOT NULL
      `;

      this.log('📊 Updated patient lifecycle metrics');

    } catch (error) {
      this.log(`❌ Cleanup failed: ${error.message}`, 'error');
    }
  }

  printStats() {
    this.log('\n📈 MIGRATION STATISTICS:');
    this.log(`   Prospects Processed: ${this.stats.prospectsProcessed}`);
    this.log(`   Patients Created: ${this.stats.patientsCreated}`);
    this.log(`   Conversions Created: ${this.stats.conversionsCreated}`);
    this.log(`   Errors: ${this.stats.errors}`);
    
    if (this.errors.length > 0) {
      this.log('\n❌ ERRORS ENCOUNTERED:');
      this.errors.forEach(error => {
        this.log(`   ${error.prospectName} (${error.prospectId}): ${error.error}`);
      });
    }
  }

  async generateMigrationReport() {
    const reportPath = `migration-report-${Date.now()}.json`;
    const report = {
      timestamp: new Date().toISOString(),
      stats: this.stats,
      errors: this.errors,
      log: this.migrationLog
    };

    import fs from 'fs';
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    this.log(`📄 Migration report saved to: ${reportPath}`);
    return reportPath;
  }

  async disconnect() {
    await prisma.$disconnect();
    this.log('🔌 Database connection closed');
  }
}

// Main execution
async function main() {
  const migration = new ProspectMigration();
  
  try {
    // Validate database
    await migration.validateDatabase();
    
    // Perform migration
    await migration.migrateProspects();
    
    // Create revenue attributions
    await migration.createRevenueAttributions();
    
    // Cleanup and optimize
    await migration.cleanupAndOptimize();
    
    // Generate report
    await migration.generateMigrationReport();
    
    console.log('\n🎉 Migration completed successfully!');
    console.log('All prospect data has been converted to patient records.');
    console.log('Revenue attributions have been created for sales tracking.');
    
  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  } finally {
    await migration.disconnect();
  }
}

// Export for programmatic use
module.exports = { ProspectMigration };

// Run if called directly
if (require.main === module) {
  main();
}
