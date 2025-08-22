#!/usr/bin/env node

/**
 * Script d'initialisation des fournisseurs CALEX'OPTIC
 * Configure SIVO et Verre en Franc dans la base de données
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Configuration des fournisseurs
const SUPPLIERS_CONFIG = [
  {
    name: 'SIVO',
    contact: 'Service Commercial SIVO',
    email: 'commandes@sivo.cm',
    phone: '+237 233 42 12 34',
    address: 'Zone Industrielle, Douala, Cameroun',
    specialties: ['Verres progressifs', 'Anti-reflet', 'Verres correcteurs', 'Verres bifocaux'],
    isActive: true
  },
  {
    name: 'Verre en Franc',
    contact: 'Import International Verres',
    email: 'commandes@verreenfranc.cm',
    phone: '+237 233 45 67 89',
    address: 'Quartier Bastos, Yaoundé, Cameroun',
    specialties: ['Verres haute précision', 'Traitements spéciaux', 'Verres photochromiques', 'Verres spécialisés'],
    isActive: true
  }
];

async function initializeSuppliers() {
  try {
    console.log('🏭 Initialisation des fournisseurs CALEX\'OPTIC...\n');
    
    await prisma.$connect();
    console.log('✅ Connexion à la base de données établie');
    
    for (const supplierData of SUPPLIERS_CONFIG) {
      try {
        const supplier = await prisma.supplier.upsert({
          where: { name: supplierData.name },
          update: {
            contact: supplierData.contact,
            email: supplierData.email,
            phone: supplierData.phone,
            address: supplierData.address,
            specialties: supplierData.specialties,
            isActive: supplierData.isActive
          },
          create: supplierData
        });
        
        console.log(`✅ Fournisseur "${supplier.name}" configuré`);
        console.log(`   Contact: ${supplier.contact}`);
        console.log(`   Email: ${supplier.email}`);
        console.log(`   Téléphone: ${supplier.phone}`);
        console.log(`   Spécialités: ${supplier.specialties.slice(0, 2).join(', ')}...`);
        console.log('');
      } catch (error) {
        console.error(`❌ Erreur pour le fournisseur "${supplierData.name}":`, error.message);
      }
    }
    
    // Vérifier le résultat final
    const allSuppliers = await prisma.supplier.findMany({
      where: { isActive: true }
    });
    
    console.log(`📊 Total des fournisseurs actifs: ${allSuppliers.length}`);
    console.log('\n🎉 Configuration des fournisseurs terminée avec succès!');
    
  } catch (error) {
    console.error('💥 Erreur lors de l\'initialisation:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter le script
initializeSuppliers().catch(console.error);
