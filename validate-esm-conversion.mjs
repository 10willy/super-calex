#!/usr/bin/env node

/**
 * Validation Script for ESM Conversion
 * Tests that all converted files can be imported without errors
 */

console.log('🔄 Validation de la Conversion ESM\n');

async function validateESMImports() {
  const tests = [
    {
      name: 'Tailwind Config',
      test: async () => {
        try {
          // Test that Tailwind config can be loaded
          const config = await import('./tailwind.config.ts');
          return config.default ? '✅' : '❌';
        } catch (error) {
          console.error('❌ Tailwind config error:', error.message);
          return '❌';
        }
      }
    },
    {
      name: 'Server Auth Module',
      test: async () => {
        try {
          const auth = await import('./server/lib/auth.js');
          return auth.enhancedAuthUtils ? '✅' : '❌';
        } catch (error) {
          console.error('❌ Auth module error:', error.message);
          return '❌';
        }
      }
    },
    {
      name: 'Database Scripts',
      test: async () => {
        try {
          // Test a converted script
          const script = await import('./scripts/check-database.js');
          return '✅';
        } catch (error) {
          console.error('❌ Database script error:', error.message);
          return '❌';
        }
      }
    }
  ];

  console.log('📋 Tests de Validation:\n');
  
  let allPassed = true;
  
  for (const test of tests) {
    try {
      const result = await test.test();
      console.log(`${result} ${test.name}`);
      if (result === '❌') allPassed = false;
    } catch (error) {
      console.log(`❌ ${test.name} - Error: ${error.message}`);
      allPassed = false;
    }
  }
  
  console.log('\n' + '='.repeat(50));
  
  if (allPassed) {
    console.log('🎉 ✅ TOUTES LES VALIDATIONS RÉUSSIES');
    console.log('📦 Conversion ESM entièrement fonctionnelle!');
    console.log('🚀 Application prête pour la production');
  } else {
    console.log('⚠️ ❌ CERTAINES VALIDATIONS ONT ÉCHOUÉ');
    console.log('🔧 Vérifiez les erreurs ci-dessus');
  }
  
  return allPassed;
}

// API endpoint test
async function testAPIEndpoints() {
  console.log('\n🌐 Test des Points d\'API:\n');
  
  try {
    const response = await fetch('http://localhost:8080/api/auth/debug/users');
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API Debug Users - Réponse OK');
      console.log(`   📊 Utilisateurs trouvés: ${data.mockUsers || 0}`);
      return true;
    } else {
      console.log('❌ API Debug Users - Erreur HTTP:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ API Test Failed:', error.message);
    return false;
  }
}

// Main validation
async function main() {
  console.log('🏁 Démarrage de la Validation Complète...\n');
  
  const esmTests = await validateESMImports();
  const apiTests = await testAPIEndpoints();
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 RÉSUMÉ FINAL:');
  console.log(`   ESM Imports: ${esmTests ? '✅ OK' : '❌ ÉCHEC'}`);
  console.log(`   API Tests: ${apiTests ? '✅ OK' : '❌ ÉCHEC'}`);
  
  if (esmTests && apiTests) {
    console.log('\n🎉 SUCCESS: Application entièrement fonctionnelle!');
    console.log('✨ Conversion ESM terminée avec succès');
    process.exit(0);
  } else {
    console.log('\n⚠️  WARNING: Certains tests ont échoué');
    console.log('🔧 Vérification manuelle recommandée');
    process.exit(1);
  }
}

main().catch(console.error);
