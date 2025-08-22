# CALEX'OPTIC Database Migration Guide

## Overview

This guide explains how to migrate from the current prospect/patient system to a unified MySQL database with XAMPP. The new system standardizes all prospect data into patient records while maintaining full traceability and sales attribution.

## Prerequisites

1. **XAMPP installed and running**
   - MySQL service must be active
   - Database `calex_optic` must exist
   
2. **Environment Configuration**
   ```bash
   # .env file should contain:
   DATABASE_URL="mysql://root:@localhost:3306/calex_optic"
   ```

3. **Node.js dependencies installed**
   ```bash
   npm install
   ```

## Migration Process

### Step 1: Database Setup

```bash
# Generate Prisma client and setup database
npm run db:setup
```

This script will:
- ✅ Validate XAMPP MySQL connection
- 🔧 Generate Prisma client
- 📊 Run database migrations
- 🌱 Seed initial data (suppliers, etc.)
- 📈 Generate database report

### Step 2: Migrate Prospects to Patients

```bash
# Convert all prospects to patient records
npm run migrate:prospects
```

This migration will:
- 🔄 Convert each prospect to a patient record
- 🔗 Create `ProspectConversion` tracking records
- 💰 Set up revenue attribution for sales reps
- 📋 Preserve all original prospect data
- 📊 Generate detailed migration report

### Step 3: Verify Migration

```bash
# Start the application
npm run dev

# Open Prisma Studio (optional)
npm run db:studio
```

## Database Schema Changes

### Enhanced Patient Model

The `Patient` model now includes prospect conversion fields:

```prisma
model Patient {
  // Original fields
  id           String    @id @default(cuid())
  firstName    String
  lastName     String
  email        String?
  phone        String
  // ... other fields
  
  // NEW: Prospect conversion fields
  prospectId        String?           // Original prospect ID
  salesRepId        String?           // Sales rep who converted
  conversionDate    DateTime?         // When converted
  acquisitionSource AcquisitionSource // How acquired
  company           String?           // From prospect data
  observations      String?           // From prospect notes
  
  // NEW: Customer lifecycle
  customerLifetimeValue Decimal?
  totalRevenue         Decimal?
  lastVisitDate        DateTime?
}
```

### New Models Added

1. **ProspectConversion** - Tracks conversion process
2. **SalesActivity** - Records sales activities
3. **RevenueAttribution** - Attributes revenue to sales reps

### Updated Models

1. **Prospect** - Enhanced with conversion tracking
2. **Payment** - Links to revenue attribution
3. **Consultation** - Supports conversion workflow

## API Endpoints

### New Prospect Management APIs

```
GET    /api/prospects              # List prospects with filters
GET    /api/prospects/stats        # Conversion statistics  
GET    /api/prospects/:id          # Get prospect details
POST   /api/prospects              # Create new prospect
PUT    /api/prospects/:id          # Update prospect
POST   /api/prospects/:id/convert  # Convert to patient
DELETE /api/prospects/:id          # Delete prospect (admin)
```

### Enhanced Patient APIs

Patient APIs now include:
- Prospect origin tracking
- Sales rep attribution
- Conversion history
- Revenue metrics

## Data Flow

### Before Migration
```
Prospect → (Manual Process) → Patient
```

### After Migration
```
Prospect → ProspectConversion → Patient
    ↓            ↓                ↓
SalesActivity → Revenue → PaymentAttribution
```

## Key Features

### 1. Complete Data Preservation
- All prospect data is preserved in patient records
- Original prospect records maintained for historical reference
- Full audit trail of conversions

### 2. Sales Attribution
- Revenue automatically attributed to converting sales rep
- Performance tracking and commission calculation
- Activity logging and conversion metrics

### 3. Customer Lifecycle Management
- Track customer value over time
- Monitor engagement and revenue
- Identify high-value customer patterns

### 4. Unified Workflow
- Single patient record for all interactions
- Seamless flow from prospect to consultation to payment
- Integrated insurance and medical records

## Rollback Procedure

If migration needs to be reversed:

```bash
# Reset database to previous state
npm run db:reset

# Restore from backup (if available)
# mysql -u root calex_optic < backup_file.sql
```

## Troubleshooting

### Database Connection Issues

```bash
# Check XAMPP MySQL status
# Ensure port 3306 is not blocked
# Verify database "calex_optic" exists

# Test connection manually
mysql -u root -p -h localhost -P 3306 calex_optic
```

### Migration Errors

```bash
# Check migration logs
cat migration-report-*.json

# Validate data integrity
npm run db:studio
```

### Performance Issues

```bash
# Optimize database
npx prisma db push --accept-data-loss  # Only if needed
```

## Post-Migration Tasks

1. **Test All Workflows**
   - Create new prospects
   - Convert prospects to patients
   - Process consultations and payments
   - Generate reports

2. **Train Users**
   - New prospect conversion workflow
   - Enhanced patient management
   - Sales attribution features

3. **Monitor Performance**
   - Database query performance
   - Migration data integrity
   - Revenue attribution accuracy

## Support

For migration issues:
1. Check the generated migration report
2. Review Prisma logs
3. Verify XAMPP MySQL configuration
4. Contact technical support with specific error messages

## Success Metrics

After migration, you should see:
- ✅ All prospects converted to patients
- ✅ Revenue properly attributed to sales reps
- ✅ Complete customer lifecycle tracking
- ✅ Unified data in single MySQL database
- ✅ Improved workflow efficiency

---

**Migration Status**: Ready for execution  
**Estimated Time**: 15-30 minutes depending on data volume  
**Risk Level**: Low (full rollback capability available)
