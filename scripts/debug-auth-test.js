#!/usr/bin/env node

import fetch from 'node-fetch';

async function testAuth() {
  console.log('🔐 Testing Authentication Flow...\n');

  const baseUrl = 'http://localhost:5173/api';
  
  // Test credentials from the server auth.ts file
  const testCredentials = [
    { email: 'admin@calexoptic.com', password: 'Admin@2024!' },
    { email: 'commercial@calexoptic.com', password: 'Commercial@2024!' },
    { email: 'doctor@calexoptic.com', password: 'Doctor@2024!' }
  ];

  for (const { email, password } of testCredentials) {
    console.log(`\n🧪 Testing login for: ${email}`);
    
    try {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      console.log(`📊 Response Status: ${response.status}`);
      console.log(`📋 Response Headers:`, Object.fromEntries(response.headers.entries()));

      const responseText = await response.text();
      console.log(`📄 Raw Response:`, responseText);

      if (responseText) {
        try {
          const data = JSON.parse(responseText);
          console.log(`✅ Parsed JSON:`, data);
          
          if (data.success && data.data) {
            console.log(`🎉 Login successful for ${email}`);
            console.log(`👤 User:`, data.data.user);
            console.log(`🔑 Token length:`, data.data.token?.length || 0);
          } else {
            console.log(`❌ Login failed for ${email}:`, data.error);
          }
        } catch (parseError) {
          console.error(`🚨 JSON Parse Error:`, parseError.message);
        }
      } else {
        console.log(`⚠️ Empty response body`);
      }

    } catch (error) {
      console.error(`💥 Request Error for ${email}:`, error.message);
    }

    console.log('─'.repeat(60));
  }
}

testAuth().catch(console.error);
