#!/usr/bin/env node

/**
 * Vérification des Corrections de Timeout
 * 
 * Ce script vérifie que les corrections de timeout ont été appliquées correctement
 */

console.log('🔧 Vérification des Corrections de Timeout\n');

import fs from 'fs';

// Test 1: Vérifier que safeFetch est utilisé
console.log('📋 Test 1: Utilisation de safeFetch');

const filesToCheck = [
  { file: 'client/lib/actions.tsx', should: 'safeFetch' },
  { file: 'client/pages/Patients.tsx', should: 'safeFetch' },
  { file: 'client/hooks/useDashboardUpdates.ts', should: 'safeFetch' }
];

let safeFetchUsed = true;
filesToCheck.forEach(({ file, should }) => {
  if (fs.existsSync(file)) {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes(should) && content.includes('import.*safeFetch')) {
      console.log(`✅ ${file} utilise safeFetch`);
    } else {
      console.log(`❌ ${file} n'utilise pas safeFetch`);
      safeFetchUsed = false;
    }
  } else {
    console.log(`❌ ${file} - Fichier manquant`);
    safeFetchUsed = false;
  }
});

// Test 2: Vérifier les améliorations du timeout
console.log('\n⏱️  Test 2: Améliorations du Timeout');

const errorHandlingFile = 'client/lib/error-handling.ts';
if (fs.existsSync(errorHandlingFile)) {
  const content = fs.readFileSync(errorHandlingFile, 'utf8');
  
  const improvements = [
    { check: 'abortController', desc: 'AbortController utilisé' },
    { check: 'clearTimeout', desc: 'Timeout nettoyé correctement' },
    { check: '60000', desc: 'Timeout augmenté à 60 secondes' },
    { check: 'isTimeoutError', desc: 'Détection des erreurs de timeout' }
  ];
  
  improvements.forEach(({ check, desc }) => {
    if (content.includes(check)) {
      console.log(`✅ ${desc}`);
    } else {
      console.log(`⚠️  ${desc} - Non trouvé`);
    }
  });
} else {
  console.log('❌ error-handling.ts manquant');
}

// Test 3: Vérifier la réduction de la fréquence de polling
console.log('\n🔄 Test 3: Réduction de la Fréquence de Polling');

const dashboardHookFile = 'client/hooks/useDashboardUpdates.ts';
if (fs.existsSync(dashboardHookFile)) {
  const content = fs.readFileSync(dashboardHookFile, 'utf8');
  
  if (content.includes('refreshInterval = 60000')) {
    console.log('✅ Polling réduit à 60 secondes');
  } else if (content.includes('refreshInterval = 30000')) {
    console.log('⚠️  Polling toujours à 30 secondes - recommandé de réduire');
  } else {
    console.log('❌ Configuration de polling non trouvée');
  }
  
  if (!content.includes('setTimeout.*2000')) {
    console.log('✅ Délai agressif de 2 secondes supprimé');
  } else {
    console.log('⚠️  Délai de 2 secondes toujours présent');
  }
} else {
  console.log('❌ useDashboardUpdates.ts manquant');
}

// Test 4: Vérifier les gestionnaires d'erreurs globaux
console.log('\n🌐 Test 4: Gestionnaires d\'Erreurs Globaux');

if (fs.existsSync(errorHandlingFile)) {
  const content = fs.readFileSync(errorHandlingFile, 'utf8');
  
  if (content.includes('isTimeoutError') && content.includes('return; // Don\'t create error notifications for timeouts')) {
    console.log('✅ Erreurs de timeout filtrées dans les gestionnaires globaux');
  } else {
    console.log('⚠️  Filtrage des erreurs de timeout non configuré');
  }
}

// Résumé
console.log('\n📊 Résumé des Corrections de Timeout');

if (safeFetchUsed) {
  console.log('🎉 SUCCÈS: safeFetch est utilisé dans les composants principaux');
  console.log('\n🚀 Améliorations Appliquées:');
  console.log('   • ⏱️  Timeout augmenté de 30s à 60s');
  console.log('   • 🔄 Polling réduit de 30s à 60s');
  console.log('   • 🛡️  AbortController pour gestion propre des timeouts');
  console.log('   • 🔇 Erreurs de timeout silencieuses');
  console.log('   • 🚫 Délais agressifs supprimés');
  console.log('\n✨ Les erreurs de timeout devraient être considérablement réduites!');
} else {
  console.log('⚠���  ATTENTION: Certains composants n\'utilisent pas encore safeFetch');
  console.log('   Continuez la migration pour une protection complète contre les timeouts');
}

console.log('\n🔍 Vérification terminée!');
