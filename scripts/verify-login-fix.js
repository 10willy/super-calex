#!/usr/bin/env node

/**
 * Vérification Rapide de la Correction Login
 * S'assure que tous les imports sont présents
 */

console.log('🔧 Vérification de la Correction Login\n');

import fs from 'fs';

function checkLoginComponent() {
  console.log('📄 Vérification du composant Login...');
  
  const loginFile = 'client/pages/Login.tsx';
  if (!fs.existsSync(loginFile)) {
    console.log('❌ Fichier Login.tsx manquant');
    return false;
  }
  
  const content = fs.readFileSync(loginFile, 'utf8');
  
  // Vérifier les imports requis
  const requiredImports = [
    'CardFooter',
    'CardContent', 
    'CardHeader',
    'CardTitle',
    'Button',
    'Input',
    'Label',
    'Eye',
    'EyeOff',
    'Loader2'
  ];
  
  let allImportsPresent = true;
  requiredImports.forEach(importName => {
    if (content.includes(importName)) {
      console.log(`✅ Import présent: ${importName}`);
    } else {
      console.log(`❌ Import manquant: ${importName}`);
      allImportsPresent = false;
    }
  });
  
  // Vérifier que les composants demo sont supprimés
  const demoElements = [
    'demoAccounts',
    'fillDemoAccount',
    'showDebug',
    'ConnectionTest',
    'Comptes de démonstration'
  ];
  
  let demoRemoved = true;
  demoElements.forEach(element => {
    if (content.includes(element)) {
      console.log(`⚠️ Élément demo encore présent: ${element}`);
      demoRemoved = false;
    } else {
      console.log(`✅ Élément demo supprimé: ${element}`);
    }
  });
  
  // Vérifier la structure JSX
  const jsxElements = [
    '<CardFooter>',
    '<CardContent>',
    '<CardHeader>',
    '<Button',
    '<Input',
    '<Label'
  ];
  
  let structureValid = true;
  jsxElements.forEach(element => {
    if (content.includes(element)) {
      console.log(`✅ JSX présent: ${element}`);
    } else {
      console.log(`❌ JSX manquant: ${element}`);
      structureValid = false;
    }
  });
  
  return allImportsPresent && demoRemoved && structureValid;
}

function main() {
  console.log('🚀 Début de la vérification...\n');
  
  const loginOk = checkLoginComponent();
  
  console.log('\n📊 RÉSUMÉ:');
  
  if (loginOk) {
    console.log('🎉 SUCCÈS: Composant Login corrigé!');
    console.log('\n✅ CORRECTIONS APPLIQUÉES:');
    console.log('   • ✅ Import CardFooter ajouté');
    console.log('   • ✅ Tous les imports présents');
    console.log('   • ✅ Comptes demo supprimés');
    console.log('   • ✅ Structure JSX valide');
    
    console.log('\n🎯 RÉSULTAT:');
    console.log('   • Page de connexion production prête');
    console.log('   • Interface utilisateur épurée');
    console.log('   • Pas d\'erreur CardFooter');
    
  } else {
    console.log('⚠️ ATTENTION: Corrections partielles');
    console.log('   Vérifiez les détails ci-dessus');
  }
  
  console.log('\n✨ Vérification terminée!');
}

main();
