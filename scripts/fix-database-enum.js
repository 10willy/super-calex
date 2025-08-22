#!/usr/bin/env node

/**
 * Script pour corriger l'enum UserRole dans la base de données
 * Migre les valeurs de majuscules vers minuscules
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrateUserRoleEnum() {
  console.log('🔧 Début de la migration de l\'enum UserRole...');

  try {
    // Test de connexion à la base de données
    await prisma.$connect();
    console.log('✅ Connexion à la base de données réussie');

    // Vérifier les utilisateurs existants
    const users = await prisma.user.findMany();
    console.log(`📊 Trouvé ${users.length} utilisateurs dans la base de données`);

    if (users.length > 0) {
      console.log('👥 Utilisateurs actuels:');
      users.forEach(user => {
        console.log(`   - ${user.email}: ${user.role} (${user.firstName} ${user.lastName})`);
      });

      console.log('\n🔄 Mise à jour des rôles utilisateur...');
      
      // Mapping des anciens rôles vers les nouveaux
      const roleMapping = {
        'ADMIN': 'admin',
        'COMMERCIAL': 'commercial',
        'RECEPTIONIST': 'receptionist',
        'DOCTOR': 'doctor',
        'CASHIER': 'cashier',
        'TECHNICIAN': 'technician',
        'INSURANCE_MANAGER': 'insurance_manager',
        'ACCOUNTANT': 'accountant'
      };

      // Mettre à jour chaque utilisateur
      for (const user of users) {
        const newRole = roleMapping[user.role] || user.role.toLowerCase();
        
        if (newRole !== user.role) {
          try {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: newRole }
            });
            console.log(`   ✅ ${user.email}: ${user.role} → ${newRole}`);
          } catch (error) {
            console.log(`   ⚠️  ${user.email}: Erreur lors de la mise à jour - ${error.message}`);
          }
        } else {
          console.log(`   ✅ ${user.email}: ${user.role} (déjà correct)`);
        }
      }
    }

    // Vérifier le résultat
    const updatedUsers = await prisma.user.findMany();
    console.log('\n📊 État final des utilisateurs:');
    updatedUsers.forEach(user => {
      console.log(`   - ${user.email}: ${user.role} (${user.firstName} ${user.lastName})`);
    });

    console.log('\n✅ Migration de l\'enum UserRole terminée avec succès!');

  } catch (error) {
    console.error('❌ Erreur lors de la migration:', error);
    
    if (error.code === 'P1001' || error.message.includes('Can\'t reach database server')) {
      console.error('\n💡 Solutions possibles:');
      console.error('   1. Vérifiez que XAMPP MySQL est démarré');
      console.error('   2. Vérifiez la variable DATABASE_URL dans .env');
      console.error('   3. Créez la base de données "calex_optic" si elle n\'existe pas');
    }
    
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter la migration
migrateUserRoleEnum()
  .then(() => {
    console.log('\n🎉 Migration terminée!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration échouée:', error.message);
    process.exit(1);
  });
