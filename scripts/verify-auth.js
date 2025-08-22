#!/usr/bin/env node

console.log('🔐 Verifying Authentication Setup...\n');

// Import the auth module to check if users are initialized
import { enhancedAuthUtils } from '../server/lib/auth.js';

async function verifyAuth() {
  try {
    // Test finding a user
    const adminUser = await enhancedAuthUtils.findUserWithPassword('admin@calexoptic.com');
    
    if (adminUser) {
      console.log('✅ Admin user found:', {
        email: adminUser.email,
        role: adminUser.role,
        firstName: adminUser.firstName,
        lastName: adminUser.lastName,
        isActive: adminUser.isActive,
        hasPassword: !!adminUser.password
      });
      
      // Test password verification
      const isValidPassword = await enhancedAuthUtils.verifyPassword('Admin@2024!', adminUser.password);
      console.log('✅ Password verification:', isValidPassword ? 'SUCCESS' : 'FAILED');
      
      if (isValidPassword) {
        // Test token generation
        const { password, ...publicUser } = adminUser;
        const token = enhancedAuthUtils.generateToken(publicUser);
        console.log('✅ Token generation:', token ? 'SUCCESS' : 'FAILED');
        console.log('🔑 Token length:', token?.length || 0);
      }
    } else {
      console.log('❌ Admin user not found');
    }
    
    console.log('\n🧪 Testing other demo users...');
    const testUsers = [
      'commercial@calexoptic.com',
      'doctor@calexoptic.com',
      'receptionist@calexoptic.com'
    ];
    
    for (const email of testUsers) {
      const user = await enhancedAuthUtils.findUserWithPassword(email);
      console.log(`${user ? '✅' : '❌'} ${email}: ${user ? 'FOUND' : 'NOT FOUND'}`);
    }
    
  } catch (error) {
    console.error('❌ Auth verification failed:', error.message);
  }
}

verifyAuth();
