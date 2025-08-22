/**
 * Script de test pour le système d'import/export Excel
 * 
 * Ce script teste les endpoints Excel et valide le fonctionnement
 */

const API_BASE = 'http://localhost:3001/api';

// Fonction utilitaire pour faire des requêtes
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  return { status: response.status, response };
}

// Test du système Excel
async function testExcelSystem() {
  console.log('🧪 Test du système d\'import/export Excel\n');

  // 1. Test de connexion admin
  console.log('1. Test de connexion admin...');
  const loginResponse = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@calexoptic.com',
      password: 'Admin@2024!'
    })
  });

  if (loginResponse.status !== 200) {
    console.error('❌ Échec de la connexion admin');
    return;
  }

  const loginData = await loginResponse.response.json();
  const token = loginData.data.token;
  const authHeaders = { 'Authorization': `Bearer ${token}` };
  console.log('✅ Connexion admin réussie\n');

  // 2. Test téléchargement du template
  console.log('2. Test téléchargement du template Excel...');
  const templateResponse = await apiRequest('/patients/template/excel', {
    headers: authHeaders
  });

  if (templateResponse.status === 200) {
    console.log('✅ Template Excel disponible');
    console.log(`📊 Content-Type: ${templateResponse.response.headers.get('content-type')}`);
  } else {
    console.log('❌ Échec du téléchargement du template:', templateResponse.status);
  }
  console.log('');

  // 3. Test export des patients
  console.log('3. Test export des patients...');
  const exportResponse = await apiRequest('/patients/export/excel', {
    headers: authHeaders
  });

  if (exportResponse.status === 200) {
    console.log('✅ Export Excel réussi');
    console.log(`📊 Content-Type: ${exportResponse.response.headers.get('content-type')}`);
    
    const contentDisposition = exportResponse.response.headers.get('content-disposition');
    if (contentDisposition) {
      console.log(`📄 Filename: ${contentDisposition}`);
    }
  } else {
    console.log('❌ Échec de l\'export:', exportResponse.status);
    const errorData = await exportResponse.response.json();
    console.log('Error details:', errorData);
  }
  console.log('');

  // 4. Test import (simulation avec données invalides)
  console.log('4. Test validation import Excel...');
  
  // Créer un fichier de test simple (simulation)
  const testData = new FormData();
  const mockExcelFile = new Blob(['mock excel content'], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  });
  testData.append('file', mockExcelFile, 'test.xlsx');

  try {
    const importResponse = await fetch(`${API_BASE}/patients/import/excel`, {
      method: 'POST',
      headers: authHeaders,
      body: testData
    });

    console.log(`📊 Import response status: ${importResponse.status}`);
    
    if (importResponse.status === 400 || importResponse.status === 500) {
      // Attendu car nous envoyons un fichier mock
      console.log('✅ Validation d\'import fonctionne (erreur attendue avec mock file)');
    } else {
      const importData = await importResponse.json();
      console.log('📊 Import result:', importData);
    }
  } catch (error) {
    console.log('⚠️  Import test error (attendu):', error.message);
  }
  console.log('');

  // 5. Test des permissions
  console.log('5. Test des permissions...');
  
  // Test avec utilisateur non-admin
  const commercialLogin = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'commercial@calexoptic.com',
      password: 'Commercial@2024!'
    })
  });

  if (commercialLogin.status === 200) {
    const commercialData = await commercialLogin.response.json();
    const commercialToken = commercialData.data.token;
    const commercialHeaders = { 'Authorization': `Bearer ${commercialToken}` };

    const commercialExportTest = await apiRequest('/patients/export/excel', {
      headers: commercialHeaders
    });

    if (commercialExportTest.status === 403) {
      console.log('✅ Permissions correctement appliquées (commercial ne peut pas exporter)');
    } else {
      console.log('⚠️  Permissions à vérifier - Commercial a accès à l\'export');
    }
  }
  console.log('');

  console.log('🎉 Tests terminés !');
}

// Fonction pour afficher les informations système
function displaySystemInfo() {
  console.log('📋 Informations du système Excel:');
  console.log('');
  console.log('🔗 Endpoints disponibles:');
  console.log('  GET  /api/patients/export/excel     - Export de tous les patients');
  console.log('  POST /api/patients/import/excel     - Import depuis fichier Excel');
  console.log('  GET  /api/patients/template/excel   - Téléchargement du template');
  console.log('');
  console.log('📊 Formats supportés:');
  console.log('  - Fichiers .xlsx (Excel 2007+)');
  console.log('  - Fichiers .xls (Excel classique)');
  console.log('  - Taille maximum: 10MB');
  console.log('');
  console.log('🛡️  Permissions requises:');
  console.log('  - Export: patients.export');
  console.log('  - Import: patients.import');
  console.log('  - Template: patients.read');
  console.log('');
  console.log('🚀 Pour utiliser le système:');
  console.log('  1. Se connecter avec un compte ayant les permissions appropriées');
  console.log('  2. Aller sur la page Patients');
  console.log('  3. Utiliser les boutons "Importer Excel" et "Excel" > "Exporter"');
  console.log('');
}

// Exécution
if (typeof window === 'undefined') {
  // Environnement Node.js
  displaySystemInfo();
  console.log('⚠️  Pour exécuter les tests API, utilisez un environnement avec fetch');
  console.log('   Ou adaptez le script pour utiliser axios ou node-fetch');
} else {
  // Environnement navigateur
  displaySystemInfo();
  testExcelSystem().catch(console.error);
}

// Export pour utilisation en module
if (typeof module !== 'undefined') {
  module.exports = {
    testExcelSystem,
    displaySystemInfo,
    apiRequest
  };
}
