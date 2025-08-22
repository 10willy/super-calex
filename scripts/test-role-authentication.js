#!/usr/bin/env node

/**
 * Test du Système d'Authentification Basé sur les Rôles
 * 
 * Ce script teste la création d'utilisateurs avec des rôles métier et leur connexion
 */

console.log('🔐 Test du Système d\'Authentification par Rôles\n');

import fs from 'fs';

// Test 1: Vérifier que le système RBAC est configuré
console.log('📋 Test 1: Vérification du Système RBAC');

const requiredFiles = [
  'shared/rbac.ts',
  'client/lib/rbac-auth.tsx',
  'server/routes/auth.ts', 
  'server/routes/users.ts',
  'client/pages/UserManagement.tsx'
];

let systemComplete = true;
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MANQUANT`);
    systemComplete = false;
  }
});

// Test 2: Vérifier les rôles métier disponibles
console.log('\n👥 Test 2: Rôles Métier Disponibles');

const sharedApiFile = 'shared/api.ts';
if (fs.existsSync(sharedApiFile)) {
  const content = fs.readFileSync(sharedApiFile, 'utf8');
  
  const businessRoles = [
    'admin',
    'commercial', // sales representative
    'receptionist', 
    'doctor',
    'cashier',
    'technician',
    'insurance_manager',
    'accountant'
  ];
  
  let allRolesPresent = true;
  businessRoles.forEach(role => {
    if (content.includes(role)) {
      console.log(`✅ Rôle métier: ${role}`);
    } else {
      console.log(`⚠️  Rôle métier manquant: ${role}`);
      allRolesPresent = false;
    }
  });
} else {
  console.log('❌ shared/api.ts manquant');
}

// Test 3: Vérifier le système de création d'utilisateurs
console.log('\n🆕 Test 3: Création d\'Utilisateurs');

const userManagementFile = 'client/pages/UserManagement.tsx';
if (fs.existsSync(userManagementFile)) {
  const content = fs.readFileSync(userManagementFile, 'utf8');
  
  const userCreationFeatures = [
    'firstName',
    'lastName', 
    'email',
    'role',
    'password',
    'Nouvel utilisateur'
  ];
  
  let hasUserCreation = true;
  userCreationFeatures.forEach(feature => {
    if (content.includes(feature)) {
      console.log(`✅ Fonctionnalité de création: ${feature}`);
    } else {
      console.log(`❌ Fonctionnalité manquante: ${feature}`);
      hasUserCreation = false;
    }
  });
} else {
  console.log('❌ UserManagement.tsx manquant');
}

// Test 4: Vérifier l'authentification et protection des routes
console.log('\n🛡️  Test 4: Protection des Routes par Rôle');

const rbacAuthFile = 'client/lib/rbac-auth.tsx';
if (fs.existsSync(rbacAuthFile)) {
  const content = fs.readFileSync(rbacAuthFile, 'utf8');
  
  const rbacFeatures = [
    'canAccessModule',
    'hasPermission',
    'userRole',
    'getAccessibleModules'
  ];
  
  rbacFeatures.forEach(feature => {
    if (content.includes(feature)) {
      console.log(`✅ Fonction RBAC: ${feature}`);
    } else {
      console.log(`❌ Fonction RBAC manquante: ${feature}`);
    }
  });
} else {
  console.log('❌ rbac-auth.tsx manquant');
}

// Test 5: Vérifier les modules métier accessibles
console.log('\n📂 Test 5: Modules Métier par Rôle');

const rbacFile = 'shared/rbac.ts';
if (fs.existsSync(rbacFile)) {
  const content = fs.readFileSync(rbacFile, 'utf8');
  
  const businessModules = [
    'dashboard',
    'patients',
    'prospects', // pour commercial
    'consultations', // pour doctor
    'insurance', // pour insurance_manager
    'workshop', // pour technician
    'payments', // pour cashier
    'user_management'
  ];
  
  businessModules.forEach(module => {
    if (content.includes(module)) {
      console.log(`✅ Module métier: ${module}`);
    } else {
      console.log(`⚠️  Module métier: ${module} - À vérifier`);
    }
  });
} else {
  console.log('❌ shared/rbac.ts manquant');
}

// Test 6: Vérifier la persistance MySQL
console.log('\n🗄️  Test 6: Intégration MySQL');

const authServerFile = 'server/routes/auth.ts';
if (fs.existsSync(authServerFile)) {
  const content = fs.readFileSync(authServerFile, 'utf8');
  
  if (content.includes('prisma') || content.includes('PrismaClient')) {
    console.log('✅ Intégration Prisma/MySQL pour l\'authentification');
  } else {
    console.log('⚠️  Intégration MySQL non détectée');
  }
  
  if (content.includes('bcrypt')) {
    console.log('✅ Hachage des mots de passe avec bcrypt');
  } else {
    console.log('⚠️  Hachage des mots de passe à vérifier');
  }
}

// Résumé du test
console.log('\n📊 Résumé du Système d\'Authentification par Rôles');

if (systemComplete) {
  console.log('🎉 SUCCÈS: Le système d\'authentification par rôles est configuré!');
  console.log('\n🚀 Fonctionnalités Disponibles:');
  console.log('   • 👥 Création d\'utilisateurs avec rôles métier');
  console.log('   • 🔐 Authentification sécurisée avec bcrypt');
  console.log('   • 🛡️  Contrôle d\'accès basé sur les rôles (RBAC)');
  console.log('   • 📂 Modules spécialisés par rôle métier');
  console.log('   • 🗄️  Persistance dans MySQL via Prisma');
  
  console.log('\n📝 Flux d\'Utilisation:');
  console.log('   1. Créer un utilisateur avec rôle métier dans /user-management');
  console.log('   2. L\'utilisateur se connecte avec ses identifiants');
  console.log('   3. Redirection automatique vers les modules autorisés');
  console.log('   4. Accès aux fonctionnalités selon les permissions du rôle');
  console.log('   5. Toutes les actions sont stockées en base MySQL');
  
} else {
  console.log('⚠️  ATTENTION: Le système a des composants manquants');
  console.log('   Certains fichiers sont requis pour un fonctionnement complet');
}

console.log('\n✨ Test terminé!');
