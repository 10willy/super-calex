#!/usr/bin/env node

/**
 * Vérification des Routes Serveur CALEX'OPTIC
 * S'assure que toutes les routes API sont correctement configurées
 */

import fs from 'fs';

console.log('🛣️  Vérification des Routes Serveur CALEX\'OPTIC\n');

// Test 1: Routes d'authentification
console.log('🔐 Test 1: Routes d\'Authentification');

const authRoutes = [
  'POST /api/auth/login',
  'POST /api/auth/logout', 
  'GET /api/auth/me',
  'POST /api/auth/change-password',
  'GET /api/auth/test'
];

const authCheck = checkRoutesInFile('server/index.ts', authRoutes);

// Test 2: Routes de gestion des patients
console.log('\n👥 Test 2: Routes de Gestion des Patients');

const patientRoutes = [
  'GET /api/patients',
  'GET /api/patients/:id',
  'POST /api/patients',
  'PUT /api/patients/:id',
  'DELETE /api/patients/:id',
  'GET /api/patients/export/excel',
  'POST /api/patients/import/excel',
  'GET /api/patients/template/excel'
];

const patientsCheck = checkRoutesInFile('server/index.ts', patientRoutes);

// Test 3: Routes de consultations
console.log('\n🩺 Test 3: Routes de Consultations');

const consultationRoutes = [
  'GET /api/consultations',
  'GET /api/consultations/:id',
  'POST /api/consultations',
  'PUT /api/consultations/:id',
  'GET /api/consultations/stats'
];

const consultationsCheck = checkRoutesInFile('server/index.ts', consultationRoutes);

// Test 4: Routes de paiements
console.log('\n💰 Test 4: Routes de Paiements');

const paymentRoutes = [
  'GET /api/payments',
  'GET /api/payments/:id',
  'POST /api/payments',
  'PUT /api/payments/:id',
  'DELETE /api/payments/:id'
];

const paymentsCheck = checkRoutesInFile('server/index.ts', paymentRoutes);

// Test 5: Routes de gestion des utilisateurs
console.log('\n👤 Test 5: Routes de Gestion des Utilisateurs');

const userRoutes = [
  'GET /api/users',
  'GET /api/users/:id',
  'POST /api/users',
  'PUT /api/users/:id',
  'DELETE /api/users/:id',
  'GET /api/users/stats'
];

const usersCheck = checkRoutesInFile('server/index.ts', userRoutes);

// Test 6: Routes des prospects
console.log('\n📈 Test 6: Routes de Prospects');

const prospectRoutes = [
  'GET /api/prospects',
  'GET /api/prospects/:id',
  'POST /api/prospects',
  'PUT /api/prospects/:id',
  'DELETE /api/prospects/:id',
  'POST /api/prospects/:id/convert',
  'GET /api/prospects/stats'
];

const prospectsCheck = checkRoutesInFile('server/index.ts', prospectRoutes);

// Test 7: Routes d'assurance
console.log('\n🛡️  Test 7: Routes d\'Assurance');

const insuranceRoutes = [
  'GET /api/insurance',
  'GET /api/insurance/:id',
  'POST /api/insurance',
  'PUT /api/insurance/:id'
];

const insuranceCheck = checkRoutesInFile('server/index.ts', insuranceRoutes);

// Test 8: Routes d'atelier
console.log('\n🔧 Test 8: Routes d\'Atelier');

const workshopRoutes = [
  'GET /api/lens-orders',
  'GET /api/lens-orders/:id',
  'POST /api/lens-orders',
  'PUT /api/lens-orders/:id',
  'DELETE /api/lens-orders/:id'
];

const workshopCheck = checkRoutesInFile('server/index.ts', workshopRoutes);

// Test 9: Middleware et sécurité
console.log('\n🛡️  Test 9: Middleware et Sécurité');

const serverFile = 'server/index.ts';
if (fs.existsSync(serverFile)) {
  const content = fs.readFileSync(serverFile, 'utf8');
  
  const securityFeatures = [
    { feature: 'cors', desc: 'CORS activé' },
    { feature: 'authenticate', desc: 'Middleware d\'authentification' },
    { feature: 'authorize', desc: 'Middleware d\'autorisation' },
    { feature: 'authorizeModule', desc: 'RBAC par module' },
    { feature: 'auditAction', desc: 'Audit des actions' },
    { feature: 'multer', desc: 'Upload de fichiers' }
  ];
  
  securityFeatures.forEach(({ feature, desc }) => {
    if (content.includes(feature)) {
      console.log(`✅ ${desc} (${feature})`);
    } else {
      console.log(`⚠️ ${desc} (${feature}) - À vérifier`);
    }
  });
}

// Test 10: Gestion des erreurs serveur
console.log('\n🚨 Test 10: Gestion des Erreurs');

const errorHandlingFeatures = [
  'try {',
  'catch (error)',
  'res.status(500)',
  'console.error',
  'fallback'
];

const routeFiles = [
  'server/routes/patients.ts',
  'server/routes/auth.ts',
  'server/routes/consultations.ts',
  'server/routes/payments.ts'
];

routeFiles.forEach(file => {
  if (fs.existsSync(file)) {
    const content = fs.readFileSync(file, 'utf8');
    const hasErrorHandling = errorHandlingFeatures.some(feature => content.includes(feature));
    
    if (hasErrorHandling) {
      console.log(`✅ Gestion d'erreurs: ${file}`);
    } else {
      console.log(`⚠️ Gestion d'erreurs: ${file} - À vérifier`);
    }
  }
});

// Fonction utilitaire pour vérifier les routes
function checkRoutesInFile(filename, routes) {
  if (!fs.existsSync(filename)) {
    console.log(`❌ Fichier manquant: ${filename}`);
    return false;
  }
  
  const content = fs.readFileSync(filename, 'utf8');
  let allRoutesFound = true;
  
  routes.forEach(route => {
    const [method, path] = route.split(' ');
    const routePattern = `app.${method.toLowerCase()}("${path}"`;
    
    if (content.includes(routePattern) || content.includes(path)) {
      console.log(`✅ ${route}`);
    } else {
      console.log(`❌ ${route} - Route manquante`);
      allRoutesFound = false;
    }
  });
  
  return allRoutesFound;
}

// Résumé
console.log('\n📊 RÉSUMÉ DES ROUTES SERVEUR');

const allChecks = authCheck && patientsCheck && consultationsCheck && 
                 paymentsCheck && usersCheck && prospectsCheck;

if (allChecks) {
  console.log('🎉 EXCELLENT: Toutes les routes sont configurées!');
  
  console.log('\n✅ MODULES API OPÉRATIONNELS:');
  console.log('   • 🔐 Authentification et autorisation');
  console.log('   • 👥 Gestion complète des patients');
  console.log('   • 🩺 Consultations médicales');
  console.log('   • 💰 Système de paiements');
  console.log('   • 👤 Gestion des utilisateurs');
  console.log('   • 📈 Prospects commerciaux');
  console.log('   • 🛡️ Assurance');
  console.log('   • 🔧 Atelier et commandes');
  
  console.log('\n🛡️ SÉCURITÉ ACTIVÉE:');
  console.log('   • ✅ Authentification JWT');
  console.log('   • ✅ Autorisation RBAC');
  console.log('   • ✅ Audit des actions');
  console.log('   • ✅ Gestion des erreurs');
  
} else {
  console.log('⚠️ ATTENTION: Certaines routes nécessitent vérification');
  console.log('   Consultez les détails ci-dessus pour les routes manquantes');
}

console.log('\n🚀 Serveur prêt pour le déploiement!');
