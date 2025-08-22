import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

async function addPasswordFieldAndSeedUsers() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'calex_optic'
    });

    console.log('✅ Connexion à la base de données établie');

    // Vérifier si colonne password existe
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'password'
    `, [process.env.DB_NAME || 'calex_optic']);

    if (columns.length === 0) {
      await connection.execute(`
        ALTER TABLE users ADD COLUMN password VARCHAR(255) NOT NULL DEFAULT ''
      `);
      console.log('✅ Colonne password ajoutée à la table users');
    } else {
      console.log('⚠️ La colonne password existe déjà');
    }

    // Hash du mot de passe par défaut
    const defaultPassword = 'calex2024';
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(defaultPassword, saltRounds);

    // Seed ou met à jour les utilisateurs
    await createDefaultUsersIfNotExist(connection, hashedPassword);

    console.log('✅ Migration et seed terminés avec succès !');
    console.log(`⚠️ Mot de passe par défaut pour tous les utilisateurs : ${defaultPassword}`);
    console.log('⚠️ Demandez aux utilisateurs de changer leur mot de passe à la première connexion');

  } catch (error) {
    console.error('❌ Erreur lors de la migration et seed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Connexion fermée');
    }
  }
}

async function createDefaultUsersIfNotExist(connection, hashedPassword) {
  const defaultUsers = [
    { email: "admin@calexoptic.com", firstName: "Dr", lastName: "CALEX", role: "admin", isActive: true },
    { email: "commercial@calexoptic.com", firstName: "Pierre", lastName: "Laurent", role: "commercial", isActive: true },
    { email: "doctor@calexoptic.com", firstName: "Dr. Marie", lastName: "Bernard", role: "doctor", isActive: true },
    { email: "receptionist@calexoptic.com", firstName: "Sophie", lastName: "Moreau", role: "receptionist", isActive: true },
    { email: "technician@calexoptic.com", firstName: "Jean", lastName: "Dupont", role: "technician", isActive: true },
    { email: "cashier@calexoptic.com", firstName: "Marie", lastName: "Tagne", role: "cashier", isActive: true },
    { email: "insurance@calexoptic.com", firstName: "Paul", lastName: "Fokou", role: "insurance_manager", isActive: true }
  ];

  for (const user of defaultUsers) {
    // Vérifier si l'utilisateur existe déjà
    const [rows] = await connection.execute('SELECT id FROM users WHERE email = ?', [user.email]);
    if (rows.length === 0) {
      // Insérer nouvel utilisateur
      await connection.execute(
        `INSERT INTO users (email, first_name, last_name, role, is_active, password) VALUES (?, ?, ?, ?, ?, ?)`,
        [user.email, user.firstName, user.lastName, user.role, user.isActive ? 1 : 0, hashedPassword]
      );
      console.log(`✅ Utilisateur créé : ${user.email}`);
    } else {
      // Mettre à jour le mot de passe si utilisateur existe déjà
      await connection.execute(
        `UPDATE users SET password = ? WHERE email = ?`,
        [hashedPassword, user.email]
      );
      console.log(`🔄 Mot de passe mis à jour pour : ${user.email}`);
    }
  }
}

// Exécuter migration + seed
addPasswordFieldAndSeedUsers();
