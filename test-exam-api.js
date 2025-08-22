// Test script for Exam API functionality
const API_BASE = 'http://localhost:8080';

// Mock data for testing
const testExamData = {
  consultationId: '1', // Assuming consultation ID 1 exists
  type: 'Fond d\'œil',
  description: 'Examen du fond d\'œil pour dépistage de problèmes rétiniens',
  cost: 25000
};

async function testCreateExam() {
  console.log('🧪 Testing Exam Creation API...');
  
  try {
    const response = await fetch(`${API_BASE}/api/exams`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // You'll need to replace this with an actual auth token
        'Authorization': 'Bearer test-token'
      },
      body: JSON.stringify(testExamData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Exam created successfully:', result);
      return result.data.id;
    } else {
      const error = await response.json();
      console.error('❌ Error creating exam:', error);
    }
  } catch (error) {
    console.error('❌ Network error:', error);
  }
}

async function testGetExamsByConsultation(consultationId) {
  console.log('🧪 Testing Get Exams by Consultation API...');
  
  try {
    const response = await fetch(`${API_BASE}/api/exams/consultation/${consultationId}`, {
      headers: {
        'Authorization': 'Bearer test-token'
      }
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Exams retrieved successfully:', result);
    } else {
      const error = await response.json();
      console.error('❌ Error getting exams:', error);
    }
  } catch (error) {
    console.error('❌ Network error:', error);
  }
}

// Run tests
async function runTests() {
  console.log('🏥 Starting Exam API Tests...\n');
  
  // Test creating an exam
  const examId = await testCreateExam();
  
  // Wait a bit
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Test getting exams for consultation
  await testGetExamsByConsultation('1');
  
  console.log('\n🏁 Tests completed!');
}

// Note: This script is for testing purposes only
// In a real scenario, you would run this with proper authentication
console.log('📋 Test Configuration:');
console.log('API Base:', API_BASE);
console.log('Test Data:', testExamData);
console.log('\n⚠️  Remember to update the authorization token for real testing');
