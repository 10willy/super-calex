import { Request, Response, RequestHandler } from 'express';
import { enhancedAuthUtils } from '../lib/auth';

// Réinitialise l'authentification et s'assure que les utilisateurs par défaut existent
export const resetAuth: RequestHandler = async (req, res) => {
  try {
    console.log('🔄 Réinitialisation de l\'authentification...');
    
    // Vérifier si les utilisateurs par défaut existent
    const defaultUsers = [
      { email: 'admin@calexoptic.com', role: 'admin' },
      { email: 'commercial@calexoptic.com', role: 'commercial' },
      { email: 'doctor@calexoptic.com', role: 'doctor' },
      { email: 'receptionist@calexoptic.com', role: 'receptionist' }
    ];
    
    const existingUsers = [];
    const missingUsers = [];
    
    for (const defaultUser of defaultUsers) {
      try {
        const user = await enhancedAuthUtils.findUserWithPassword(defaultUser.email);
        if (user) {
          existingUsers.push({ email: defaultUser.email, role: user.role, found: true });
        } else {
          missingUsers.push(defaultUser);
        }
      } catch (error) {
        missingUsers.push(defaultUser);
      }
    }
    
    console.log('👥 Utilisateurs existants:', existingUsers.length);
    console.log('❌ Utilisateurs manquants:', missingUsers.length);
    
    // Créer les utilisateurs manquants
    const createdUsers = [];
    for (const missingUser of missingUsers) {
      try {
        const userData = {
          email: missingUser.email,
          firstName: missingUser.role === 'admin' ? 'Admin' : 
                     missingUser.role === 'commercial' ? 'Commercial' :
                     missingUser.role === 'doctor' ? 'Dr.' : 'Receptionist',
          lastName: missingUser.role === 'admin' ? 'CALEX' : 
                    missingUser.role === 'commercial' ? 'User' :
                    missingUser.role === 'doctor' ? 'Doctor' : 'User',
          role: missingUser.role,
          password: missingUser.role === 'admin' ? 'Admin@2024!' :
                    missingUser.role === 'commercial' ? 'Commercial@2024!' :
                    missingUser.role === 'doctor' ? 'Doctor@2024!' : 'Receptionist@2024!',
          isActive: true
        };
        
        const newUser = await enhancedAuthUtils.createUser(userData);
        createdUsers.push(newUser);
        console.log(`✅ Utilisateur créé: ${userData.email}`);
      } catch (error) {
        console.error(`❌ Erreur création ${missingUser.email}:`, error.message);
      }
    }
    
    res.json({
      success: true,
      data: {
        existingUsers: existingUsers.length,
        createdUsers: createdUsers.length,
        totalUsers: existingUsers.length + createdUsers.length,
        users: [
          ...existingUsers.map(u => ({ ...u, status: 'existing' })),
          ...createdUsers.map(u => ({ 
            email: u.email, 
            role: u.role, 
            found: true, 
            status: 'created' 
          }))
        ],
        defaultCredentials: {
          admin: 'admin@calexoptic.com / Admin@2024!',
          commercial: 'commercial@calexoptic.com / Commercial@2024!',
          doctor: 'doctor@calexoptic.com / Doctor@2024!',
          receptionist: 'receptionist@calexoptic.com / Receptionist@2024!'
        }
      },
      message: 'Authentification réinitialisée avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur reset auth:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la réinitialisation',
      details: error.message
    });
  }
};

// Endpoint public pour obtenir un token temporaire d'admin
export const getAdminToken: RequestHandler = async (req, res) => {
  try {
    const { masterKey } = req.body;
    
    // Clé maître temporaire pour debug
    const MASTER_KEY = 'CALEX_ADMIN_2024_RESET';
    
    if (masterKey !== MASTER_KEY) {
      return res.status(401).json({
        success: false,
        error: 'Clé maître invalide'
      });
    }
    
    // Trouver l'admin
    const adminUser = await enhancedAuthUtils.findUserWithPassword('admin@calexoptic.com');
    
    if (!adminUser) {
      return res.status(404).json({
        success: false,
        error: 'Utilisateur admin non trouvé',
        solution: 'Utilisez /api/auth/reset d\'abord'
      });
    }
    
    const { authUtils } = await import('../lib/auth.js');
    const { password, ...publicUser } = adminUser;
    const token = authUtils.generateToken(publicUser);
    
    res.json({
      success: true,
      user: publicUser,
      token,
      message: 'Token admin temporaire généré',
      warning: 'Ce token est temporaire et à usage de debug uniquement'
    });
    
  } catch (error) {
    console.error('❌ Erreur get admin token:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la génération du token',
      details: error.message
    });
  }
};

export default {
  resetAuth,
  getAdminToken
};
