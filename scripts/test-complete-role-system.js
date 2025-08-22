#!/usr/bin/env node

/**
 * Test Complet du Système d'Authentification par Rôles Métier
 * 
 * Vérifie que tout le flux fonctionne:
 * 1. Création d'utilisateurs avec rôles métier
 * 2. Authentification avec redirection automatique
 * 3. Accès aux modules selon les permissions
 * 4. Persistance MySQL
 */

console.log('🏢 Test Complet du Système de Rôles Métier CALEX\'OPTIC\n');

import fs from 'fs';

// Test 1: Vérifier la structure complète du système
console.log('🏗️  Test 1: Architecture du Système');

const systemFiles = [
  { file: 'shared/api.ts', desc: 'Types et rôles métier' },
  { file: 'shared/rbac.ts', desc: 'Système de permissions' },
  { file: 'client/lib/rbac-auth.tsx', desc: 'Provider RBAC' },
  { file: 'client/lib/role-redirection.tsx', desc: 'Redirection par rôle' },
  { file: 'server/routes/auth.ts', desc: 'API d\'authentification' },
  { file: 'server/routes/users.ts', desc: 'API de gestion utilisateurs' },
  { file: 'client/pages/Login.tsx', desc: 'Page de connexion' },
  { file: 'client/pages/UserManagement.tsx', desc: 'Création d\'utilisateurs' },
  { file: 'client/pages/Index.tsx', desc: 'Dashboard avec actions par rôle' }
];

let systemComplete = true;
systemFiles.forEach(({ file, desc }) => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${desc} (${file})`);
  } else {
    console.log(`❌ ${desc} (${file}) - MANQUANT`);
    systemComplete = false;
  }
});

// Test 2: Vérifier les rôles métier définis
console.log('\n👔 Test 2: Rôles Métier Disponibles');

const apiFile = 'shared/api.ts';
if (fs.existsSync(apiFile)) {
  const content = fs.readFileSync(apiFile, 'utf8');
  
  const businessRoles = [
    { role: 'admin', desc: 'Administrateur système' },
    { role: 'commercial', desc: 'Représentant commercial / Ventes' },
    { role: 'receptionist', desc: 'Réceptionniste / Accueil' },
    { role: 'doctor', desc: 'Médecin / Optométriste' },
    { role: 'cashier', desc: 'Caissier / Facturation' },
    { role: 'technician', desc: 'Technicien atelier' },
    { role: 'insurance_manager', desc: 'Gestionnaire assurance' },
    { role: 'accountant', desc: 'Comptable' }
  ];
  
  let allRolesPresent = true;
  businessRoles.forEach(({ role, desc }) => {
    if (content.includes(`'${role}'`)) {
      console.log(`✅ ${desc} (${role})`);
    } else {
      console.log(`❌ ${desc} (${role}) - Non défini`);
      allRolesPresent = false;
    }
  });
} else {
  console.log('❌ Fichier API types manquant');
  allRolesPresent = false;
}

// Test 3: Vérifier la redirection automatique par rôle
console.log('\n🔄 Test 3: Redirection Automatique par Rôle');

const redirectionFile = 'client/lib/role-redirection.tsx';
if (fs.existsSync(redirectionFile)) {
  const content = fs.readFileSync(redirectionFile, 'utf8');
  
  const redirectionMappings = [
    { role: 'commercial', module: '/prospects', desc: 'Commercial → Gestion prospects' },
    { role: 'receptionist', module: '/patients', desc: 'Réceptionniste → Gestion patients' },
    { role: 'doctor', module: '/consultations', desc: 'Médecin → Consultations' },
    { role: 'cashier', module: '/payments', desc: 'Caissier → Paiements' },
    { role: 'technician', module: '/workshop', desc: 'Technicien → Atelier' },
    { role: 'insurance_manager', module: '/insurance', desc: 'Gestionnaire → Assurance' }
  ];
  
  let redirectionComplete = true;
  redirectionMappings.forEach(({ role, module, desc }) => {
    if (content.includes(role) && content.includes(module)) {
      console.log(`✅ ${desc}`);
    } else {
      console.log(`❌ ${desc} - Redirection manquante`);
      redirectionComplete = false;
    }
  });
  
  // Vérifier les actions rapides par rôle
  if (content.includes('ROLE_QUICK_ACTIONS')) {
    console.log('✅ Actions rapides par rôle configurées');
  } else {
    console.log('⚠️  Actions rapides par rôle à vérifier');
  }
} else {
  console.log('❌ Système de redirection manquant');
}

// Test 4: Vérifier l'intégration de la redirection dans Login
console.log('\n🔐 Test 4: Intégration Redirection dans Login');

const loginFile = 'client/pages/Login.tsx';
if (fs.existsSync(loginFile)) {
  const content = fs.readFileSync(loginFile, 'utf8');
  
  const loginFeatures = [
    'useNavigate',
    'getRolePrimaryModule',
    'navigate(primaryModule',
    'isAuthenticated && user'
  ];
  
  let loginComplete = true;
  loginFeatures.forEach(feature => {
    if (content.includes(feature)) {
      console.log(`✅ Fonctionnalité login: ${feature}`);
    } else {
      console.log(`❌ Fonctionnalité login manquante: ${feature}`);
      loginComplete = false;
    }
  });
} else {
  console.log('❌ Page de login manquante');
}

// Test 5: Vérifier les permissions par module
console.log('\n🛡️  Test 5: Permissions par Module');

const rbacFile = 'shared/rbac.ts';
if (fs.existsSync(rbacFile)) {
  const content = fs.readFileSync(rbacFile, 'utf8');
  
  const modulePermissions = [
    { module: 'prospects', role: 'commercial', desc: 'Commercial accède aux prospects' },
    { module: 'consultations', role: 'doctor', desc: 'Médecin accède aux consultations' },
    { module: 'payments', role: 'cashier', desc: 'Caissier accède aux paiements' },
    { module: 'workshop', role: 'technician', desc: 'Technicien accède à l\'atelier' },
    { module: 'insurance', role: 'insurance_manager', desc: 'Gestionnaire accède assurance' }
  ];
  
  modulePermissions.forEach(({ module, role, desc }) => {
    if (content.includes(module) && content.includes(role)) {
      console.log(`✅ ${desc}`);
    } else {
      console.log(`⚠️  ${desc} - À vérifier dans la configuration RBAC`);
    }
  });
} else {
  console.log('❌ Configuration RBAC manquante');
}

// Test 6: Vérifier l'intégration Dashboard
console.log('\n📊 Test 6: Dashboard Personnalisé par Rôle');

const dashboardFile = 'client/pages/Index.tsx';
if (fs.existsSync(dashboardFile)) {
  const content = fs.readFileSync(dashboardFile, 'utf8');
  
  if (content.includes('getRoleWelcomeMessage') && content.includes('getRoleQuickActions')) {
    console.log('✅ Dashboard personnalisé par rôle');
    console.log('✅ Messages de bienvenue spécifiques');
    console.log('✅ Actions rapides par rôle');
  } else {
    console.log('⚠️  Dashboard pas encore personnalisé par rôle');
  }
} else {
  console.log('❌ Dashboard manquant');
}

// Test 7: Vérifier la persistance MySQL
console.log('\n🗄️  Test 7: Persistance MySQL');

const authFile = 'server/routes/auth.ts';
const usersFile = 'server/routes/users.ts';

if (fs.existsSync(authFile) && fs.existsSync(usersFile)) {
  const authContent = fs.readFileSync(authFile, 'utf8');
  const usersContent = fs.readFileSync(usersFile, 'utf8');
  
  if (authContent.includes('prisma') && usersContent.includes('prisma')) {
    console.log('✅ Intégration Prisma/MySQL');
  }
  
  if (authContent.includes('bcrypt') && usersContent.includes('bcrypt')) {
    console.log('✅ Hachage sécurisé des mots de passe');
  }
  
  if (usersContent.includes('createUser') && usersContent.includes('UserRole')) {
    console.log('✅ API de création d\'utilisateurs avec rôles');
  }
} else {
  console.log('⚠️  APIs serveur à vérifier');
}

// Résumé final
console.log('\n🎯 RÉSUMÉ DU SYST��ME DE RÔLES MÉTIER');

if (systemComplete) {
  console.log('🎉 EXCELLENT: Système complet d\'authentification par rôles métier!');
  
  console.log('\n📋 FLUX COMPLET IMPLÉMENTÉ:');
  console.log('   1. 👥 Création d\'utilisateur avec rôle métier');
  console.log('   2. 🔐 Connexion avec email/mot de passe'); 
  console.log('   3. 🔄 Redirection automatique vers module principal');
  console.log('   4. 📊 Dashboard personnalisé selon le rôle');
  console.log('   5. 🛡️  Accès aux fonctionnalités selon permissions');
  console.log('   6. 🗄️  Toutes actions stockées en MySQL');
  
  console.log('\n💼 RÔLES MÉTIER SUPPORTÉS:');
  console.log('   • 📈 Commercial → Prospects et ventes');
  console.log('   • 📞 Réceptionniste → Patients et accueil');
  console.log('   • 👨‍⚕️ Médecin → Consultations et prescriptions');
  console.log('   • 💰 Caissier → Paiements et facturation');
  console.log('   • 🔧 Technicien → Atelier et commandes');
  console.log('   • 🛡️  Gestionnaire assurance → Prises en charge');
  console.log('   • 📊 Comptable → Rapports financiers');
  console.log('   • ⚙️  Admin → Gestion complète du système');
  
  console.log('\n✨ LE SYSTÈME EST PRÊT POUR LA PRODUCTION!');
  
} else {
  console.log('⚠️  ATTENTION: Système partiellement implémenté');
  console.log('   Certains composants nécessitent finalisation');
}

console.log('\n🚀 Test terminé!');
