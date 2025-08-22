import { RequestHandler } from "express";
import { ApiResponse } from "@shared/api";
import MySQLSyncService from "../lib/mysql-sync-service";

// Get MySQL synchronization status
export const getSyncStatus: RequestHandler = async (req: any, res) => {
  try {
    console.log('📊 Checking MySQL synchronization status');

    const syncService = MySQLSyncService.getInstance();
    const [isConnected, integrity] = await Promise.all([
      syncService.checkConnection(),
      syncService.verifyDataIntegrity()
    ]);

    const status = {
      connected: isConnected,
      dataIntegrity: integrity,
      lastCheck: new Date().toISOString(),
      recommendedActions: []
    };

    // Add recommendations based on status
    if (!isConnected) {
      status.recommendedActions.push('Start MySQL server');
      status.recommendedActions.push('Check DATABASE_URL configuration');
    } else if (!integrity.overall.synchronized) {
      status.recommendedActions.push('Run data synchronization');
      status.recommendedActions.push('Check data integrity issues');
    }

    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    console.error('Error checking sync status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check synchronization status'
    });
  }
};

// Initialize MySQL database with data
export const initializeDatabase: RequestHandler = async (req: any, res) => {
  try {
    console.log('🚀 Initializing MySQL database');

    const syncService = MySQLSyncService.getInstance();
    const result = await syncService.initializeDatabase();

    if (result.success) {
      res.json({
        success: true,
        data: result,
        message: 'Database initialization completed'
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Error initializing database:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize database'
    });
  }
};

// Sync all data from fallback to MySQL
export const syncAllData: RequestHandler = async (req: any, res) => {
  try {
    console.log('🔄 Starting complete data synchronization');

    const syncService = MySQLSyncService.getInstance();
    const results = await syncService.syncAllDataToMySQL();

    res.json({
      success: results.overall.success,
      data: results,
      message: `Synchronization completed: ${results.overall.totalSynced} records synced, ${results.overall.totalErrors} errors`
    });

  } catch (error) {
    console.error('Error syncing data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to synchronize data'
    });
  }
};

// Sync only users from fallback to MySQL
export const syncUsers: RequestHandler = async (req: any, res) => {
  try {
    console.log('👥 Syncing users to MySQL');

    const syncService = MySQLSyncService.getInstance();
    const results = await syncService.syncUsersToMySQL();

    res.json({
      success: results.errors.length === 0,
      data: results,
      message: `User synchronization completed: ${results.synced} users synced, ${results.errors.length} errors`
    });

  } catch (error) {
    console.error('Error syncing users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to synchronize users'
    });
  }
};

// Verify data integrity between MySQL and fallback
export const verifyIntegrity: RequestHandler = async (req: any, res) => {
  try {
    console.log('🔍 Verifying data integrity');

    const syncService = MySQLSyncService.getInstance();
    const integrity = await syncService.verifyDataIntegrity();

    res.json({
      success: integrity.overall.synchronized,
      data: integrity,
      message: integrity.overall.synchronized 
        ? 'Data integrity verified successfully' 
        : `Data integrity issues found: ${integrity.overall.issues.join(', ')}`
    });

  } catch (error) {
    console.error('Error verifying integrity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify data integrity'
    });
  }
};

// Test MySQL connection
export const testConnection: RequestHandler = async (req: any, res) => {
  try {
    console.log('🔌 Testing MySQL connection');

    const syncService = MySQLSyncService.getInstance();
    const isConnected = await syncService.checkConnection();

    if (isConnected) {
      res.json({
        success: true,
        data: { connected: true },
        message: 'MySQL connection successful'
      });
    } else {
      res.status(503).json({
        success: false,
        data: { connected: false },
        error: 'MySQL connection failed'
      });
    }

  } catch (error) {
    console.error('Error testing connection:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test MySQL connection'
    });
  }
};

// Get detailed synchronization report
export const getSyncReport: RequestHandler = async (req: any, res) => {
  try {
    console.log('📋 Generating synchronization report');

    const syncService = MySQLSyncService.getInstance();
    
    const [isConnected, integrity] = await Promise.all([
      syncService.checkConnection(),
      syncService.verifyDataIntegrity()
    ]);

    const report = {
      timestamp: new Date().toISOString(),
      generatedBy: {
        userId: req.user.id,
        email: req.user.email,
        role: req.user.role
      },
      connection: {
        status: isConnected ? 'CONNECTED' : 'DISCONNECTED',
        tested: true
      },
      dataIntegrity: integrity,
      summary: {
        totalMySQLRecords: integrity.users.mysql + integrity.patients.mysql + integrity.prospects.mysql,
        totalFallbackRecords: integrity.users.fallback + integrity.patients.fallback + integrity.prospects.fallback,
        synchronizationHealth: integrity.overall.synchronized ? 'HEALTHY' : 'ISSUES_FOUND',
        criticalIssues: integrity.overall.issues.filter(issue => 
          issue.includes('connection') || issue.includes('failed')
        ),
        warningIssues: integrity.overall.issues.filter(issue => 
          issue.includes('mismatch') || issue.includes('missing')
        )
      },
      recommendations: []
    };

    // Generate recommendations
    if (!isConnected) {
      report.recommendations.push({
        priority: 'HIGH',
        action: 'Fix MySQL connection',
        description: 'MySQL database is not accessible. Check server status and configuration.'
      });
    }

    if (!integrity.overall.synchronized) {
      report.recommendations.push({
        priority: 'MEDIUM',
        action: 'Synchronize data',
        description: 'Run data synchronization to align fallback data with MySQL.'
      });
    }

    if (integrity.users.mysql === 0 && integrity.users.fallback > 0) {
      report.recommendations.push({
        priority: 'HIGH',
        action: 'Initialize database',
        description: 'MySQL database appears empty. Run database initialization.'
      });
    }

    res.json({
      success: true,
      data: report,
      message: 'Synchronization report generated successfully'
    });

  } catch (error) {
    console.error('Error generating sync report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate synchronization report'
    });
  }
};
