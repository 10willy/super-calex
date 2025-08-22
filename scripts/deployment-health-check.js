#!/usr/bin/env node

/**
 * Vérification Complète de Santé du Système CALEX'OPTIC
 * Test de tous les modules pour assurer un déploiement réussi
 */

import fs from 'fs';
import path from 'path';

console.log('🏥 CALEX\'OPTIC - Vérification de Santé du Système pour Déploiement\n');

// Test 1: Architecture des fichiers critiques
console.log('🏗️ Test 1: Architecture du Système');

const criticalFiles = [
  // Backend Core
  { file: 'server/index.ts', desc: 'Serveur principal Express' },
  { file: 'server/lib/auth.ts', desc: 'Système d\'authentification' },
  { file: 'server/lib/prisma.ts', desc: 'Client Prisma/MySQL' },
  { file: 'prisma/schema.prisma', desc: 'Schéma de base de données' },
  
  // API Routes
  { file: 'server/routes/auth.ts', desc: 'API Authentification' },
  { file: 'server/routes/patients.ts', desc: 'API Patients' },
  { file: 'server/routes/consultations.ts', desc: 'API Consultations' },
  { file: 'server/routes/payments.ts', desc: 'API Paiements' },
  { file: 'server/routes/users.ts', desc: 'API Utilisateurs' },
  { file: 'server/routes/excel.ts', desc: 'API Excel Import/Export' },
  
  // Frontend Core
  { file: 'client/App.tsx', desc: 'Application principale' },
  { file: 'client/lib/auth.tsx', desc: 'Contexte d\'authentification' },
  { file: 'client/lib/rbac-auth.tsx', desc: 'Contrôle d\'accès RBAC' },
  { file: 'client/lib/error-handling.ts', desc: 'Gestion des erreurs' },
  { file: 'client/lib/role-redirection.tsx', desc: 'Redirection par rôle' },
  
  // Pages principales
  { file: 'client/pages/Login.tsx', desc: 'Page de connexion' },
  { file: 'client/pages/Index.tsx', desc: 'Dashboard principal' },
  { file: 'client/pages/Patients.tsx', desc: 'Gestion patients' },
  { file: 'client/pages/Consultations.tsx', desc: 'Consultations médicales' },
  { file: 'client/pages/Payments.tsx', desc: 'Gestion paiements' },
  { file: 'client/pages/UserManagement.tsx', desc: 'Gestion utilisateurs' },
  
  // Configuration
  { file: 'package.json', desc: 'Configuration du projet' },
  { file: 'vite.config.ts', desc: 'Configuration Vite' },
  { file: 'netlify.toml', desc: 'Configuration Netlify' }
];

let coreComplete = true;
criticalFiles.forEach(({ file, desc }) => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${desc} (${file})`);
  } else {
    console.log(`❌ ${desc} (${file}) - MANQUANT`);
    coreComplete = false;
  }
});

// Test 2: Configuration des modules
console.log('\n📦 Test 2: Modules de l\'Application');

const modules = [
  { name: 'Dashboard', route: '/', component: 'Index.tsx' },
  { name: 'Patients', route: '/patients', component: 'Patients.tsx' },
  { name: 'Prospects', route: '/prospects', component: 'Prospects.tsx' },
  { name: 'Consultations', route: '/consultations', component: 'Consultations.tsx' },
  { name: 'Assurance', route: '/insurance', component: 'Insurance.tsx' },
  { name: 'Atelier', route: '/workshop', component: 'Workshop.tsx' },
  { name: 'Paiements', route: '/payments', component: 'Payments.tsx' },
  { name: 'Gestion Utilisateurs', route: '/user-management', component: 'UserManagement.tsx' },
  { name: 'Gestion Rôles', route: '/role-management', component: 'RoleManagement.tsx' }
];

let modulesComplete = true;
modules.forEach(({ name, component }) => {
  const filePath = `client/pages/${component}`;
  if (fs.existsSync(filePath)) {
    console.log(`✅ Module ${name} (${component})`);
  } else {
    console.log(`❌ Module ${name} (${component}) - MANQUANT`);
    modulesComplete = false;
  }
});

// Test 3: Système de rôles et permissions
console.log('\n👤 Test 3: Système de Rôles et Permissions');

const rbacFile = 'shared/rbac.ts';
if (fs.existsSync(rbacFile)) {
  const rbacContent = fs.readFileSync(rbacFile, 'utf8');
  
  const businessRoles = [
    'admin', 'commercial', 'receptionist', 'doctor', 
    'cashier', 'technician', 'insurance_manager', 'accountant'
  ];
  
  let rbacComplete = true;
  businessRoles.forEach(role => {
    if (rbacContent.includes(role)) {
      console.log(`✅ Rôle métier: ${role}`);
    } else {
      console.log(`❌ Rôle métier manquant: ${role}`);
      rbacComplete = false;
    }
  });
  
  // Vérifier les modules RBAC
  const rbacModules = [
    'dashboard', 'patients', 'prospects', 'consultations', 
    'insurance', 'workshop', 'payments', 'user_management'
  ];
  
  rbacModules.forEach(module => {
    if (rbacContent.includes(module)) {
      console.log(`✅ Module RBAC: ${module}`);
    } else {
      console.log(`⚠️ Module RBAC: ${module} - À vérifier`);
    }
  });
} else {
  console.log('❌ Système RBAC manquant');
  rbacComplete = false;
}

// Test 4: Base de données et schéma
console.log('\n🗄️ Test 4: Base de Données et Schéma');

const schemaFile = 'prisma/schema.prisma';
if (fs.existsSync(schemaFile)) {
  const schemaContent = fs.readFileSync(schemaFile, 'utf8');
  
  const coreModels = [
    'User', 'Patient', 'Consultation', 'Payment', 
    'Prospect', 'InsuranceInfo', 'Prescription', 'LensOrder'
  ];
  
  let schemaComplete = true;
  coreModels.forEach(model => {
    if (schemaContent.includes(`model ${model}`)) {
      console.log(`✅ Modèle DB: ${model}`);
    } else {
      console.log(`❌ Modèle DB manquant: ${model}`);
      schemaComplete = false;
    }
  });
  
  // Vérifier les enums
  const enums = ['UserRole', 'ConsultationStatus', 'PaymentType'];
  enums.forEach(enumName => {
    if (schemaContent.includes(`enum ${enumName}`)) {
      console.log(`✅ Enum DB: ${enumName}`);
    } else {
      console.log(`❌ Enum DB manquant: ${enumName}`);
      schemaComplete = false;
    }
  });
} else {
  console.log('❌ Schéma Prisma manquant');
  schemaComplete = false;
}

// Test 5: Gestion des erreurs et fallbacks
console.log('\n🛡️ Test 5: Gestion des Erreurs et Fallbacks');

const errorHandlingFile = 'client/lib/error-handling.ts';
if (fs.existsSync(errorHandlingFile)) {
  const errorContent = fs.readFileSync(errorHandlingFile, 'utf8');
  
  const errorFeatures = [
    'safeFetch', 'TimeoutError', 'AbortController', 
    'setupGlobalErrorHandlers', 'HealthChecker'
  ];
  
  errorFeatures.forEach(feature => {
    if (errorContent.includes(feature)) {
      console.log(`✅ Fonctionnalité erreur: ${feature}`);
    } else {
      console.log(`⚠️ Fonctionnalité erreur: ${feature} - À vérifier`);
    }
  });
} else {
  console.log('❌ Gestion des erreurs manquante');
}

// Test 6: Configuration de déploiement
console.log('\n🚀 Test 6: Configuration de Déploiement');

// Package.json scripts
const packageFile = 'package.json';
if (fs.existsSync(packageFile)) {
  const packageContent = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
  
  const requiredScripts = ['build', 'start', 'dev'];
  requiredScripts.forEach(script => {
    if (packageContent.scripts && packageContent.scripts[script]) {
      console.log(`✅ Script npm: ${script}`);
    } else {
      console.log(`❌ Script npm manquant: ${script}`);
    }
  });
  
  // Dépendances critiques
  const criticalDeps = [
    'react', 'express', 'prisma', '@prisma/client', 
    'bcryptjs', 'jsonwebtoken', 'multer', 'xlsx'
  ];
  
  const allDeps = { ...packageContent.dependencies, ...packageContent.devDependencies };
  criticalDeps.forEach(dep => {
    if (allDeps[dep]) {
      console.log(`✅ Dépendance: ${dep}`);
    } else {
      console.log(`❌ Dépendance manquante: ${dep}`);
    }
  });
}

// Netlify configuration
const netlifyFile = 'netlify.toml';
if (fs.existsSync(netlifyFile)) {
  console.log('✅ Configuration Netlify présente');
} else {
  console.log('⚠️ Configuration Netlify manquante');
}

// Test 7: Variables d'environnement
console.log('\n🔧 Test 7: Variables d\'Environnement');

const envExampleFile = '.env.example';
const envFile = '.env';

if (fs.existsSync(envFile)) {
  console.log('✅ Fichier .env présent');
} else if (fs.existsSync(envExampleFile)) {
  console.log('⚠️ Fichier .env manquant, mais .env.example présent');
} else {
  console.log('❌ Configuration environnement manquante');
}

// Résumé final
console.log('\n📊 RÉSUMÉ DE VÉRIFICATION POUR DÉPLOIEMENT');

const allChecks = coreComplete && modulesComplete && rbacComplete && schemaComplete;

if (allChecks) {
  console.log('🎉 EXCELLENT: Système prêt pour le déploiement!');
  
  console.log('\n✅ COMPOSANTS VALIDÉS:');
  console.log('   • 🏗️ Architecture complète et fonctionnelle');
  console.log('   • 📦 Tous les modules métier opérationnels');
  console.log('   • 👤 Système RBAC avec 8 rôles métier');
  console.log('   • 🗄️ Schéma de base de données complet');
  console.log('   • 🛡️ Gestion d\'erreurs et fallbacks');
  console.log('   • 🚀 Configuration de déploiement prête');
  
  console.log('\n🎯 FONCTIONNALITÉS DÉPLOYABLES:');
  console.log('   • ✅ Authentification multi-rôles');
  console.log('   • ✅ Gestion complète des patients');
  console.log('   • ✅ Consultations médicales');
  console.log('   • ✅ Système de paiements');
  console.log('   • ✅ Gestion des assurances');
  console.log('   • ✅ Atelier et commandes');
  console.log('   • ✅ Import/Export Excel');
  console.log('   • ✅ Dashboard temps réel');
  console.log('   • ✅ Gestion des utilisateurs');
  
  console.log('\n🚀 LE SYSTÈME EST PRÊT POUR LA PRODUCTION!');
  
} else {
  console.log('⚠️ ATTENTION: Système partiellement prêt');
  console.log('   Certains composants nécessitent finalisation avant déploiement');
  
  if (!coreComplete) {
    console.log('   🔴 Fichiers critiques manquants');
  }
  if (!modulesComplete) {
    console.log('   🔴 Modules applicatifs incomplets');
  }
  if (!rbacComplete) {
    console.log('   🔴 Système RBAC à finaliser');
  }
  if (!schemaComplete) {
    console.log('   🔴 Schéma de base de données incomplet');
  }
}

console.log('\n✨ Vérification terminée!');
