import { Request, Response, RequestHandler } from 'express';
import { ApiResponse } from '@shared/api';
import { authUtils, enhancedAuthUtils } from '../lib/auth';

// Debug endpoint pour l'authentification
export const authDebug: RequestHandler = async (req: any, res) => {
  try {
    console.log('🔍 Debug authentification...');
    
    const authHeader = req.headers.authorization;
    console.log('📋 Authorization header:', authHeader ? 'Present' : 'Missing');
    
    if (!authHeader) {
      return res.json({
        success: false,
        debug: {
          error: 'No authorization header',
          headers: Object.keys(req.headers),
          solution: 'Ajoutez un header Authorization: Bearer <token>'
        }
      });
    }
    
    if (!authHeader.startsWith('Bearer ')) {
      return res.json({
        success: false,
        debug: {
          error: 'Invalid authorization format',
          received: authHeader.substring(0, 20) + '...',
          expected: 'Bearer <token>',
          solution: 'Format: Authorization: Bearer <votre_token>'
        }
      });
    }
    
    const token = authHeader.substring(7);
    console.log('🎫 Token:', token.substring(0, 20) + '...');
    
    try {
      const decoded = authUtils.verifyToken(token);
      console.log('✅ Token décodé:', decoded);
      
      // Essayer de trouver l'utilisateur
      let user = await authUtils.findUserById(decoded.id);
      
      if (!user && decoded.email) {
        console.log('🔄 Tentative avec enhanced auth...');
        const userWithPassword = await enhancedAuthUtils.findUserWithPassword(decoded.email);
        if (userWithPassword) {
          const { password, ...publicUser } = userWithPassword;
          user = publicUser;
        }
      }
      
      if (user) {
        return res.json({
          success: true,
          debug: {
            message: 'Authentification réussie',
            user: {
              id: user.id,
              email: user.email,
              role: user.role,
              isActive: user.isActive
            },
            token: {
              valid: true,
              decoded: decoded
            }
          }
        });
      } else {
        return res.json({
          success: false,
          debug: {
            error: 'Utilisateur non trouvé',
            decodedToken: decoded,
            solution: 'L\'utilisateur n\'existe pas ou n\'est pas actif'
          }
        });
      }
      
    } catch (tokenError) {
      console.error('❌ Erreur token:', tokenError);
      return res.json({
        success: false,
        debug: {
          error: 'Token invalide',
          details: tokenError.message,
          solution: 'Reconnectez-vous pour obtenir un nouveau token'
        }
      });
    }
    
  } catch (error) {
    console.error('❌ Erreur debug auth:', error);
    res.status(500).json({
      success: false,
      debug: {
        error: 'Erreur interne',
        details: error.message
      }
    });
  }
};

// Endpoint pour se connecter avec des identifiants de test
export const loginTest: RequestHandler = async (req, res) => {
  try {
    console.log('🧪 Test de connexion...');
    
    const { email = 'admin@calexoptic.com', password = 'Admin@2024!' } = req.body;
    
    console.log(`🔐 Tentative de connexion: ${email}`);
    
    // Essayer de trouver l'utilisateur
    const userWithPassword = await enhancedAuthUtils.findUserWithPassword(email);
    
    if (!userWithPassword) {
      return res.status(401).json({
        success: false,
        error: 'Utilisateur non trouvé',
        debug: {
          email,
          availableUsers: ['admin@calexoptic.com', 'commercial@calexoptic.com', 'doctor@calexoptic.com']
        }
      });
    }
    
    // Vérifier le mot de passe
    const isValidPassword = await authUtils.verifyPassword(password, userWithPassword.password);
    
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Mot de passe incorrect',
        debug: {
          email,
          hint: 'Mot de passe par défaut: Admin@2024!'
        }
      });
    }
    
    // Générer un token
    const { password: _, ...publicUser } = userWithPassword;
    const token = authUtils.generateToken(publicUser);
    
    console.log('✅ Connexion réussie pour:', email);
    
    res.json({
      success: true,
      user: publicUser,
      token,
      message: 'Connexion réussie'
    });
    
  } catch (error) {
    console.error('❌ Erreur login test:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la connexion',
      details: error.message
    });
  }
};

export default {
  authDebug,
  loginTest
};
