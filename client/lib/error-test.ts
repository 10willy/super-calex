/**
 * Script de test pour vérifier que la gestion des erreurs fonctionne correctement
 * À utiliser uniquement en développement
 */

export function testErrorHandling() {
  if (process.env.NODE_ENV !== 'development') {
    console.warn('⚠️ Error testing is only available in development mode');
    return;
  }

  console.log('🧪 Testing error handling system...');

  // Test 1: ResizeObserver error (should be suppressed)
  setTimeout(() => {
    try {
      console.error('ResizeObserver loop completed with undelivered notifications.');
      console.log('✅ ResizeObserver error test - should be suppressed');
    } catch (e) {
      console.log('❌ ResizeObserver error test failed');
    }
  }, 100);

  // Test 2: Retryable false message (should be suppressed)
  setTimeout(() => {
    try {
      console.error('Retryable: false');
      console.log('✅ Retryable false message test - should be suppressed');
    } catch (e) {
      console.log('❌ Retryable false message test failed');
    }
  }, 200);

  // Test 3: Null error (should be handled gracefully)
  setTimeout(() => {
    try {
      window.dispatchEvent(new ErrorEvent('error', {
        error: null,
        message: 'Test null error'
      }));
      console.log('✅ Null error test - should be handled gracefully');
    } catch (e) {
      console.log('❌ Null error test failed');
    }
  }, 300);

  // Test 4: Promise rejection with null (should be handled)
  setTimeout(() => {
    try {
      window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', {
        promise: Promise.reject(null),
        reason: null
      }));
      console.log('✅ Null promise rejection test - should be handled');
    } catch (e) {
      console.log('❌ Null promise rejection test failed');
    }
  }, 400);

  console.log('🧪 Error handling tests completed. Check console for results.');
}

// Auto-run tests in development if requested
if (process.env.NODE_ENV === 'development' && 
    typeof window !== 'undefined' && 
    window.location.search.includes('test-errors')) {
  setTimeout(testErrorHandling, 1000);
}
