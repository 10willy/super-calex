/**
 * Database Initialization Module for CALEX'OPTIC
 * Handles MySQL connection, migration, and seeding for XAMPP
 */

import prisma, { dbUtils } from './prisma';

export class DatabaseInitializer {
  private static instance: DatabaseInitializer;
  private isInitialized = false;

  static getInstance(): DatabaseInitializer {
    if (!DatabaseInitializer.instance) {
      DatabaseInitializer.instance = new DatabaseInitializer();
    }
    return DatabaseInitializer.instance;
  }

  /**
   * Initialize database connection and setup
   */
  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      console.log('✅ Database already initialized');
      return true;
    }

    try {
      console.log('🚀 Initializing MySQL database connection...');
      
      // Step 1: Test database connection
      const healthCheck = await dbUtils.healthCheck();
      if (!healthCheck.connected) {
        console.error('❌ Database connection failed. Please ensure XAMPP MySQL is running.');
        console.error('   1. Start XAMPP Control Panel');
        console.error('   2. Start MySQL service');
        console.error('   3. Ensure MySQL is running on localhost:3306');
        return false;
      }

      // Step 2: Initialize database with seed data
      console.log('🌱 Initializing database with seed data...');
      await dbUtils.initializeDatabase();
      
      this.isInitialized = true;
      console.log('✅ Database initialization completed successfully');
      console.log('💾 All data will now be saved to MySQL database via XAMPP');
      
      return true;
    } catch (error) {
      console.error('❌ Database initialization failed:', error.message);
      console.error('   Make sure XAMPP MySQL server is running and accessible');
      return false;
    }
  }

  /**
   * Get database connection status
   */
  async getStatus(): Promise<{
    connected: boolean;
    database: string;
    server: string;
    tablesCount?: number;
    error?: string;
  }> {
    try {
      const healthCheck = await dbUtils.healthCheck();
      
      if (!healthCheck.connected) {
        return {
          connected: false,
          database: 'calex_optic',
          server: 'XAMPP MySQL',
          error: healthCheck.error
        };
      }

      // Count tables to verify setup
      const tablesResult = await prisma.$queryRaw`
        SELECT COUNT(*) as count 
        FROM information_schema.tables 
        WHERE table_schema = 'calex_optic'
      ` as any[];
      
      const tablesCount = tablesResult[0]?.count || 0;

      return {
        connected: true,
        database: 'calex_optic',
        server: 'XAMPP MySQL',
        tablesCount: Number(tablesCount)
      };
    } catch (error) {
      return {
        connected: false,
        database: 'calex_optic',
        server: 'XAMPP MySQL',
        error: error.message
      };
    }
  }

  /**
   * Reset database (useful for testing)
   */
  async reset(): Promise<boolean> {
    try {
      console.log('🔄 Resetting database...');
      await dbUtils.resetDatabase();
      this.isInitialized = false;
      console.log('✅ Database reset completed');
      return true;
    } catch (error) {
      console.error('❌ Database reset failed:', error.message);
      return false;
    }
  }

  /**
   * Gracefully disconnect from database
   */
  async disconnect(): Promise<void> {
    try {
      await dbUtils.disconnect();
      console.log('✅ Database disconnected successfully');
    } catch (error) {
      console.error('❌ Error disconnecting from database:', error);
    }
  }
}

export default DatabaseInitializer;
