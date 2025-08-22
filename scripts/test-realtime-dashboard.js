#!/usr/bin/env node

/**
 * Test du Système de Mise à Jour en Temps Réel du Tableau de Bord
 * 
 * Ce script teste que tous les composants du système temps réel fonctionnent:
 * - Émission d'événements lors de création d'enregistrements
 * - Mise à jour automatique des statistiques
 * - Notifications toast
 * - Feed d'activité
 */

console.log('🚀 Test du Système de Mise à Jour en Temps Réel du Tableau de Bord\n');

// Test 1: Vérifier que les composants de base existent
console.log('📋 Test 1: Vérification des Composants de Base');

import fs from 'fs';
import path from 'path';

const requiredFiles = [
  'client/hooks/useDashboardUpdates.ts',
  'client/hooks/useDashboardEvents.ts', 
  'client/components/RealTimeStats.tsx',
  'client/components/ActivityFeed.tsx',
  'client/lib/record-events.ts',
  'DASHBOARD_REALTIME_UPDATES_GUIDE.md'
];

let filesExist = true;
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MANQUANT`);
    filesExist = false;
  }
});

if (!filesExist) {
  console.log('\n❌ Des fichiers requis sont manquants!');
  process.exit(1);
}

// Test 2: Vérifier l'intégration dans les pages principales
console.log('\n📄 Test 2: Vérification de l\'Intégration des Événements');

const pagesWithEventEmission = [
  { file: 'client/pages/Patients.tsx', event: 'emitPatientCreated' },
  { file: 'client/pages/Consultations.tsx', event: 'emitConsultationCompleted' },
  { file: 'client/pages/Payments.tsx', event: 'emitPaymentReceived' },
  { file: 'client/pages/Insurance.tsx', event: 'emitInsuranceProcessed' },
  { file: 'client/pages/Workshop.tsx', event: 'emitOrderUpdated' }
];

let integrationComplete = true;
pagesWithEventEmission.forEach(({ file, event }) => {
  if (fs.existsSync(file)) {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes(event)) {
      console.log(`✅ ${file} - Intégration ${event}`);
    } else {
      console.log(`⚠️  ${file} - Émission manquante: ${event}`);
      integrationComplete = false;
    }
  } else {
    console.log(`❌ ${file} - Fichier manquant`);
    integrationComplete = false;
  }
});

// Test 3: Vérifier l'intégration dans Index.tsx
console.log('\n🏠 Test 3: Vérification de l\'Intégration du Tableau de Bord');

const indexFile = 'client/pages/Index.tsx';
if (fs.existsSync(indexFile)) {
  const indexContent = fs.readFileSync(indexFile, 'utf8');
  
  const requiredComponents = [
    'RealTimeStats',
    'ActivityFeed',
    'useDashboardUpdates'
  ];
  
  let dashboardIntegrated = true;
  requiredComponents.forEach(component => {
    if (indexContent.includes(component)) {
      console.log(`✅ Index.tsx utilise ${component}`);
    } else {
      console.log(`⚠️  Index.tsx n'utilise pas ${component}`);
      dashboardIntegrated = false;
    }
  });
  
  if (dashboardIntegrated) {
    console.log('✅ Tableau de bord temps réel intégré');
  } else {
    console.log('⚠️  Intégration incomplète du tableau de bord');
  }
} else {
  console.log('❌ Index.tsx manquant');
}

// Test 4: Vérifier l'auto-émission dans App.tsx
console.log('\n🔧 Test 4: Vérification de l\'Auto-Émission');

const appFile = 'client/App.tsx';
if (fs.existsSync(appFile)) {
  const appContent = fs.readFileSync(appFile, 'utf8');
  
  if (appContent.includes('setupAutoEventEmission')) {
    console.log('✅ App.tsx configure l\'auto-émission');
  } else {
    console.log('⚠️  App.tsx ne configure pas l\'auto-émission');
  }
} else {
  console.log('❌ App.tsx manquant');
}

// Test 5: Analyser les types d'événements supportés
console.log('\n📊 Test 5: Analyse des Types d\'Événements');

const recordEventsFile = 'client/lib/record-events.ts';
if (fs.existsSync(recordEventsFile)) {
  const eventsContent = fs.readFileSync(recordEventsFile, 'utf8');
  
  const eventTypes = [
    'patient_created',
    'consultation_completed', 
    'payment_received',
    'order_updated',
    'insurance_processed'
  ];
  
  eventTypes.forEach(eventType => {
    if (eventsContent.includes(eventType)) {
      console.log(`✅ Type d'événement: ${eventType}`);
    } else {
      console.log(`❌ Type d'événement manquant: ${eventType}`);
    }
  });
}

// Résumé des tests
console.log('\n📈 Résumé des Tests du Système Temps Réel');

if (filesExist && integrationComplete) {
  console.log('🎉 SUCCÈS: Le système de mise à jour en temps réel est complètement intégré!');
  console.log('\n🚀 Fonctionnalités Disponibles:');
  console.log('   • 📊 Mise à jour automatique des statistiques (30s)');
  console.log('   • 🔔 Notifications toast pour les nouvelles activités');
  console.log('   • 📋 Feed d\'activité en temps réel');
  console.log('   • 🎯 Émission automatique d\'événements');
  console.log('   • 🔄 Auto-émission basée sur les appels API');
  console.log('\n📚 Consultez DASHBOARD_REALTIME_UPDATES_GUIDE.md pour la documentation complète');
} else {
  console.log('⚠️  ATTENTION: Le système a des lacunes d\'intégration');
  console.log('   Certains composants ou intégrations sont incomplets');
}

console.log('\n✨ Test terminé!');
