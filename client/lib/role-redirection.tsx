/**
 * Role-Based Redirection System
 * Automatically redirects users to their primary modules after login
 */

import { UserRole } from '@shared/api';

// Define primary modules for each business role
export const ROLE_PRIMARY_MODULES: Record<UserRole, string> = {
  admin: '/', // Dashboard for admin
  commercial: '/prospects', // Sales prospects for commercial
  receptionist: '/patients', // Patient management for receptionist
  doctor: '/consultations', // Medical consultations for doctor
  cashier: '/payments', // Payment processing for cashier
  technician: '/workshop', // Workshop/lens orders for technician
  insurance_manager: '/insurance', // Insurance claims for insurance manager
  accountant: '/payments' // Financial management for accountant
};

// Define role-specific dashboard messages
export const ROLE_WELCOME_MESSAGES: Record<UserRole, string> = {
  admin: 'Tableau de bord administrateur - Vue d\'ensemble complète',
  commercial: 'Espace commercial - Gestion des prospects et rendez-vous',
  receptionist: 'Accueil & réception - Gestion des patients et rendez-vous',
  doctor: 'Espace médical - Consultations et prescriptions',
  cashier: 'Caisse - Gestion des paiements et facturation',
  technician: 'Atelier - Commandes de verres et production',
  insurance_manager: 'Assurance - Traitement des demandes de prise en charge',
  accountant: 'Comptabilité - Suivi financier et rapports'
};

// Define role-specific quick actions
export const ROLE_QUICK_ACTIONS: Record<UserRole, Array<{
  title: string;
  description: string;
  href: string;
  icon?: string;
}>> = {
  admin: [
    { title: 'Créer utilisateur', description: 'Ajouter un nouvel utilisateur', href: '/user-management' },
    { title: 'Voir rapports', description: 'Consulter les rapports système', href: '/reports' },
    { title: 'Gérer les rôles', description: 'Configuration des permissions', href: '/role-management' }
  ],
  commercial: [
    { title: 'Nouveau prospect', description: 'Ajouter un prospect', href: '/prospects/new' },
    { title: 'Planning RDV', description: 'Voir les rendez-vous', href: '/prospects' },
    { title: 'Suivi ventes', description: 'Performance commerciale', href: '/reports/sales' }
  ],
  receptionist: [
    { title: 'Nouveau patient', description: 'Enregistrer un patient', href: '/patients/new' },
    { title: 'Planning', description: 'Gestion des rendez-vous', href: '/consultations' },
    { title: 'Accueil', description: 'Vue d\'ensemble patients', href: '/patients' }
  ],
  doctor: [
    { title: 'Nouvelle consultation', description: 'Démarrer une consultation', href: '/consultations/new' },
    { title: 'Patients du jour', description: 'Voir les consultations', href: '/consultations' },
    { title: 'Prescriptions', description: 'Gérer les ordonnances', href: '/consultations' }
  ],
  cashier: [
    { title: 'Nouveau paiement', description: 'Traiter un paiement', href: '/payments/new' },
    { title: 'Paiements en attente', description: 'Factures non soldées', href: '/payments' },
    { title: 'Reçus', description: 'Imprimer les reçus', href: '/payments' }
  ],
  technician: [
    { title: 'Nouvelle commande', description: 'Commander des verres', href: '/workshop/new' },
    { title: 'Suivi production', description: 'État des commandes', href: '/workshop' },
    { title: 'Réception', description: 'Marquer comme reçu', href: '/workshop' }
  ],
  insurance_manager: [
    { title: 'Nouvelle demande', description: 'Traiter une demande assurance', href: '/insurance/new' },
    { title: 'Demandes en cours', description: 'Suivre les dossiers', href: '/insurance' },
    { title: 'Proformas', description: 'Générer les proformas', href: '/insurance' }
  ],
  accountant: [
    { title: 'Rapports financiers', description: 'Vue comptable globale', href: '/reports/financial' },
    { title: 'Paiements', description: 'Suivi des encaissements', href: '/payments' },
    { title: 'Facturation', description: 'Gestion des factures', href: '/payments' }
  ]
};

/**
 * Get the primary module path for a user role
 */
export function getRolePrimaryModule(role: UserRole): string {
  return ROLE_PRIMARY_MODULES[role] || '/';
}

/**
 * Get welcome message for a user role
 */
export function getRoleWelcomeMessage(role: UserRole): string {
  return ROLE_WELCOME_MESSAGES[role] || 'Bienvenue dans CALEX\'OPTIC';
}

/**
 * Get quick actions for a user role
 */
export function getRoleQuickActions(role: UserRole) {
  return ROLE_QUICK_ACTIONS[role] || [];
}

/**
 * Check if a user should be redirected to their primary module
 * This can be used to automatically redirect users after login
 */
export function shouldRedirectToRoleModule(role: UserRole, currentPath: string): boolean {
  // Don't redirect if already on the primary module or dashboard
  if (currentPath === '/' || currentPath === getRolePrimaryModule(role)) {
    return false;
  }
  
  // Redirect non-admin users to their primary module if they're not already there
  return role !== 'admin';
}

/**
 * Get role-specific navigation items
 */
export function getRoleNavigation(role: UserRole): Array<{
  title: string;
  href: string;
  description: string;
}> {
  const baseNavigation = [
    { title: 'Tableau de bord', href: '/', description: 'Vue d\'ensemble' }
  ];

  const roleSpecificNav: Record<UserRole, Array<{ title: string; href: string; description: string }>> = {
    admin: [
      { title: 'Patients', href: '/patients', description: 'Gestion des patients' },
      { title: 'Utilisateurs', href: '/user-management', description: 'Gestion des comptes' },
      { title: 'Rôles', href: '/role-management', description: 'Configuration des permissions' },
      { title: 'Rapports', href: '/reports', description: 'Rapports système' }
    ],
    commercial: [
      { title: 'Prospects', href: '/prospects', description: 'Gestion commerciale' },
      { title: 'Patients', href: '/patients', description: 'Base clients' }
    ],
    receptionist: [
      { title: 'Patients', href: '/patients', description: 'Gestion des patients' },
      { title: 'Consultations', href: '/consultations', description: 'Planning des RDV' }
    ],
    doctor: [
      { title: 'Consultations', href: '/consultations', description: 'Consultations médicales' },
      { title: 'Patients', href: '/patients', description: 'Dossiers patients' }
    ],
    cashier: [
      { title: 'Paiements', href: '/payments', description: 'Gestion financière' },
      { title: 'Patients', href: '/patients', description: 'Informations clients' }
    ],
    technician: [
      { title: 'Atelier', href: '/workshop', description: 'Production et commandes' },
      { title: 'Patients', href: '/patients', description: 'Dossiers techniques' }
    ],
    insurance_manager: [
      { title: 'Assurance', href: '/insurance', description: 'Demandes de prise en charge' },
      { title: 'Patients', href: '/patients', description: 'Dossiers assurance' }
    ],
    accountant: [
      { title: 'Paiements', href: '/payments', description: 'Suivi financier' },
      { title: 'Rapports', href: '/reports', description: 'Rapports comptables' }
    ]
  };

  return [...baseNavigation, ...roleSpecificNav[role]];
}
