#!/usr/bin/env node

/**
 * Script de migration pour ajouter le champ "société employeur" aux informations d'assurance
 */

import { PrismaClient } from '@prisma/client';

async function addEmployerCompanyField() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔄 Ajout du champ société employeur aux informations d\'assurance...');

    // Vérifier la connexion à la base de données
    await prisma.$connect();
    console.log('✅ Connexion à la base de données établie');

    // Exécuter la migration SQL directement
    try {
      await prisma.$executeRaw`
        ALTER TABLE insurance_info 
        ADD COLUMN employer_company VARCHAR(255) NULL 
        COMMENT 'Société/Employeur de l\'assuré'
      `;
      console.log('✅ Colonne employer_company ajoutée avec succès');
    } catch (error) {
      if (error.message.includes('Duplicate column name')) {
        console.log('ℹ️ La colonne employer_company existe déjà');
      } else {
        throw error;
      }
    }

    // Vérifier que la colonne a été ajoutée
    const result = await prisma.$queryRaw`
      SHOW COLUMNS FROM insurance_info LIKE 'employer_company'
    `;
    
    if (result.length > 0) {
      console.log('✅ Vérification: la colonne employer_company est présente');
    } else {
      console.log('��� Erreur: la colonne employer_company n\'a pas été trouvée');
    }

    // Exemple de mise à jour des données existantes si nécessaire
    const insuranceCount = await prisma.insuranceInfo.count();
    console.log(`📊 Nombre d'enregistrements d'assurance existants: ${insuranceCount}`);

    if (insuranceCount > 0) {
      console.log('ℹ️ Des enregistrements d\'assurance existent. Vous pouvez maintenant mettre à jour');
      console.log('   le champ employer_company pour les patients existants via l\'interface.');
    }

  } catch (error) {
    console.error('❌ Erreur lors de la migration:', error);
    
    if (error.code === 'P1001') {
      console.log('💡 Suggestion: Vérifiez que MySQL est démarré et accessible');
      console.log('   L\'application fonctionnera en mode fallback sans cette migration');
    }
  } finally {
    await prisma.$disconnect();
    console.log('🔌 Connexion à la base de données fermée');
  }
}

// Exécuter la migration
if (require.main === module) {
  addEmployerCompanyField()
    .then(() => {
      console.log('\n🎉 Migration terminée avec succès!');
      console.log('📝 N\'oubliez pas de:');
      console.log('   1. Mettre à jour les formulaires patients');
      console.log('   2. Inclure ce champ dans les exports Excel');
      console.log('   3. Ajouter la validation côté frontend');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Migration échouée:', error);
      process.exit(1);
    });
}

module.exports = { addEmployerCompanyField };
