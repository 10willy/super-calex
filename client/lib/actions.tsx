/**
 * CALEX'OPTIC - Comprehensive Action Handlers
 * 
 * This file contains all button click handlers, validations, and state management
 * for the entire CALEX'OPTIC application with MySQL database integration.
 */

import { toast } from "sonner";
import { useAuth } from '@/lib/auth';
import { useRBAC } from '@/lib/rbac-auth';
import { generateReceiptPDF, generateProformaPDF } from '@/lib/pdf-generator';
import { validateCameroonianPhone } from '@/lib/validation';
import { safeFetch } from '@/lib/error-handling';
import type { 
  Patient, 
  Consultation, 
  Payment, 
  Prospect, 
  InsuranceClaim,
  User,
  LensOrder,
  Prescription
} from '@shared/api';

export interface ActionConfig {
  requiresAuth: boolean;
  requiredRoles?: string[];
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
  loadingMessage: string;
  successMessage: string;
  errorMessage: string;
}

export class ActionManager {
  private token: string | null;
  private user: any;
  private canAccessModule: (module: string) => boolean;
  private userRole: string;

  constructor(token: string | null, user: any, canAccessModule: (module: string) => boolean, userRole: string) {
    this.token = token;
    this.user = user;
    this.canAccessModule = canAccessModule;
    this.userRole = userRole;
  }

  // Generic API call method with error handling
  private async apiCall(url: string, options: RequestInit = {}) {
    if (!this.token) {
      throw new Error('Authentication required');
    }

    const response = await safeFetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  // Validation helper
  private validateAction(config: ActionConfig, module?: string): boolean {
    if (config.requiresAuth && !this.token) {
      toast.error('Vous devez être connect�� pour effectuer cette action');
      return false;
    }

    if (module && !this.canAccessModule(module)) {
      toast.error('Vous n\'avez pas les permissions pour accéder à ce module');
      return false;
    }

    if (config.requiredRoles && !config.requiredRoles.includes(this.userRole)) {
      toast.error('Vous n\'avez pas les permissions pour effectuer cette action');
      return false;
    }

    return true;
  }

  // Confirmation helper
  private async getConfirmation(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      const confirmed = window.confirm(message);
      resolve(confirmed);
    });
  }

  // Execute action with validation and error handling
  async executeAction(
    actionFn: () => Promise<any>,
    config: ActionConfig,
    module?: string
  ): Promise<any> {
    if (!this.validateAction(config, module)) {
      return null;
    }

    if (config.requiresConfirmation && config.confirmationMessage) {
      const confirmed = await this.getConfirmation(config.confirmationMessage);
      if (!confirmed) {
        return null;
      }
    }

    const loadingToast = toast.loading(config.loadingMessage);

    try {
      const result = await actionFn();
      toast.dismiss(loadingToast);
      toast.success(config.successMessage);
      return result;
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error(config.errorMessage + ': ' + (error as Error).message);
      throw error;
    }
  }

  // PATIENT ACTIONS

  async createPatient(patientData: Partial<Patient>): Promise<Patient> {
    return this.executeAction(
      async () => {
        // Validate here centrally
        const errors = validatePatientForm(patientData);
        if (errors.length > 0) {
          throw new Error(errors.join(' | '));
        }

        // Normalize payload for backend
        const normalized = {
          firstName: patientData.firstName!.trim(),
          lastName: patientData.lastName!.trim(),
          phone: patientData.phone!.trim(),
          city: patientData.city!.trim(),
          email: patientData.email || undefined,
          dateOfBirth: patientData.dateOfBirth || undefined,
          age: typeof patientData.age === 'number' ? patientData.age : undefined,
          address: patientData.address || undefined,
          neighborhood: patientData.neighborhood || undefined,
          isInsured: !!patientData.isInsured,
          insuranceInfo: patientData.isInsured ? (patientData as any).insuranceInfo : undefined,
        };

        const result = await this.apiCall('/api/patients', {
          method: 'POST',
          body: JSON.stringify(normalized),
        });
        return result.data as Patient;
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist', 'doctor'],
        loadingMessage: 'Création du patient...',
        successMessage: 'Patient créé avec succès',
        errorMessage: 'Erreur lors de la création du patient',
      },
      'patients'
    );
  }

  async updatePatient(patientId: string, patientData: Partial<Patient>): Promise<Patient> {
    return this.executeAction(
      async () => {
        const result = await this.apiCall(`/api/patients/${patientId}`, {
          method: 'PUT',
          body: JSON.stringify(patientData),
        });
        return result.data as Patient;
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist', 'doctor'],
        loadingMessage: 'Mise à jour du patient...',
        successMessage: 'Patient mis à jour avec succès',
        errorMessage: 'Erreur lors de la mise à jour du patient',
      },
      'patients'
    );
  }

  async deletePatient(patientId: string): Promise<void> {
    return this.executeAction(
      () => this.apiCall(`/api/patients/${patientId}`, {
        method: 'DELETE',
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin'],
        requiresConfirmation: true,
        confirmationMessage: 'Êtes-vous sûr de vouloir supprimer ce patient ? Cette action est irréversible.',
        loadingMessage: 'Suppression du patient...',
        successMessage: 'Patient supprimé avec succès',
        errorMessage: 'Erreur lors de la suppression du patient',
      },
      'patients'
    );
  }

  async exportPatients(): Promise<void> {
    return this.executeAction(
      async () => {
        const response = await this.apiCall('/api/patients/export');
        const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `patients-export-${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist'],
        loadingMessage: 'Exportation des patients...',
        successMessage: 'Export téléchargé avec succès',
        errorMessage: 'Erreur lors de l\'exportation',
      },
      'patients'
    );
  }

  async importPatients(file: File): Promise<void> {
    return this.executeAction(
      async () => {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch('/api/patients/import', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.token}`,
          },
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Import failed');
        }

        return response.json();
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist'],
        loadingMessage: 'Importation des patients...',
        successMessage: 'Patients importés avec succès',
        errorMessage: 'Erreur lors de l\'importation',
      },
      'patients'
    );
  }

  // CONSULTATION ACTIONS

  async createConsultation(consultationData: Partial<Consultation>): Promise<Consultation> {
    return this.executeAction(
      () => this.apiCall('/api/consultations', {
        method: 'POST',
        body: JSON.stringify(consultationData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'doctor', 'receptionist'],
        loadingMessage: 'Création de la consultation...',
        successMessage: 'Consultation créée avec succès',
        errorMessage: 'Erreur lors de la création de la consultation',
      },
      'consultations'
    );
  }

  async updateConsultation(consultationId: string, consultationData: Partial<Consultation>): Promise<Consultation> {
    return this.executeAction(
      () => this.apiCall(`/api/consultations/${consultationId}`, {
        method: 'PUT',
        body: JSON.stringify(consultationData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'doctor'],
        loadingMessage: 'Mise à jour de la consultation...',
        successMessage: 'Consultation mise à jour avec succès',
        errorMessage: 'Erreur lors de la mise à jour de la consultation',
      },
      'consultations'
    );
  }

  async createPrescription(consultationId: string, prescriptionData: Partial<Prescription>): Promise<Prescription> {
    return this.executeAction(
      () => this.apiCall('/api/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          consultationId,
          ...prescriptionData
        }),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'doctor'],
        loadingMessage: 'Création de l\'ordonnance...',
        successMessage: 'Ordonnance créée avec succès',
        errorMessage: 'Erreur lors de la création de l\'ordonnance',
      },
      'consultations'
    );
  }

  // PAYMENT ACTIONS

  async processPayment(paymentData: Partial<Payment>): Promise<{ payment: Payment; receipt: string }> {
    return this.executeAction(
      async () => {
        const result = await this.apiCall('/api/payments', {
          method: 'POST',
          body: JSON.stringify(paymentData),
        });

        // Generate receipt automatically
        const receipt = await this.generateReceipt(result.data);
        
        return { payment: result.data, receipt };
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'cashier', 'receptionist'],
        loadingMessage: 'Traitement du paiement...',
        successMessage: 'Paiement traité avec succès',
        errorMessage: 'Erreur lors du traitement du paiement',
      },
      'payments'
    );
  }

  async processPartialPayment(paymentId: string, amount: number): Promise<Payment> {
    return this.executeAction(
      () => this.apiCall(`/api/payments/${paymentId}/partial`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'cashier', 'receptionist'],
        loadingMessage: 'Traitement du paiement partiel...',
        successMessage: 'Paiement partiel traité avec succès',
        errorMessage: 'Erreur lors du traitement du paiement partiel',
      },
      'payments'
    );
  }

  async processRefund(paymentId: string, refundData: { amount: number; reason: string }): Promise<Payment> {
    return this.executeAction(
      () => this.apiCall(`/api/payments/${paymentId}/refund`, {
        method: 'POST',
        body: JSON.stringify(refundData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'cashier'],
        requiresConfirmation: true,
        confirmationMessage: `Êtes-vous sûr de vouloir effectuer un remboursement de ${refundData.amount} FCFA ?`,
        loadingMessage: 'Traitement du remboursement...',
        successMessage: 'Remboursement effectué avec succès',
        errorMessage: 'Erreur lors du remboursement',
      },
      'payments'
    );
  }

  async generateReceipt(payment: Payment): Promise<string> {
    return this.executeAction(
      async () => {
        // We only have patientId on Payment type; fetch minimal patient data if needed
        const patient = await this.apiCall(`/api/patients/${payment.patientId}`);
        const pdfData = generateReceiptPDF(patient.data, payment);

        // Save receipt to server
        await this.apiCall(`/api/payments/${payment.id}/receipt`, {
          method: 'POST',
          body: JSON.stringify({ receiptData: pdfData }),
        });

        return pdfData;
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'cashier', 'receptionist'],
        loadingMessage: 'Génération du reçu...',
        successMessage: 'Reçu généré avec succès',
        errorMessage: 'Erreur lors de la génération du reçu',
      },
      'payments'
    );
  }

  // PROSPECT ACTIONS

  async createProspect(prospectData: Partial<Prospect>): Promise<Prospect> {
    return this.executeAction(
      () => this.apiCall('/api/prospects', {
        method: 'POST',
        body: JSON.stringify(prospectData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'commercial'],
        loadingMessage: 'Création du prospect...',
        successMessage: 'Prospect créé avec succès',
        errorMessage: 'Erreur lors de la création du prospect',
      },
      'prospects'
    );
  }

  async convertProspectToPatient(prospectId: string, conversionData?: any): Promise<{ patient: Patient; conversion: any }> {
    return this.executeAction(
      () => this.apiCall(`/api/prospects/${prospectId}/convert`, {
        method: 'POST',
        body: JSON.stringify(conversionData || {}),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'commercial', 'receptionist'],
        requiresConfirmation: true,
        confirmationMessage: 'Convertir ce prospect en patient ?',
        loadingMessage: 'Conversion du prospect...',
        successMessage: 'Prospect converti en patient avec succès',
        errorMessage: 'Erreur lors de la conversion du prospect',
      },
      'prospects'
    );
  }

  // INSURANCE ACTIONS

  async createInsuranceClaim(claimData: Partial<InsuranceClaim>): Promise<InsuranceClaim> {
    return this.executeAction(
      () => this.apiCall('/api/insurance/claims', {
        method: 'POST',
        body: JSON.stringify(claimData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'insurance_manager', 'receptionist'],
        loadingMessage: 'Création de la demande d\'assurance...',
        successMessage: 'Demande d\'assurance créée avec succès',
        errorMessage: 'Erreur lors de la création de la demande',
      },
      'insurance'
    );
  }

  async generateProforma(claimId: string): Promise<string> {
    return this.executeAction(
      async () => {
        const claim = await this.apiCall(`/api/insurance/claims/${claimId}`);
        
        const pdfData = generateProformaPDF(claim.data.patient, claim.data.consultation.prescription, claim.data);

        // Save proforma to server
        await this.apiCall(`/api/insurance/claims/${claimId}/proforma`, {
          method: 'POST',
          body: JSON.stringify({ proformaData: pdfData }),
        });

        return pdfData;
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'insurance_manager', 'receptionist'],
        loadingMessage: 'Génération de la facture proforma...',
        successMessage: 'Facture proforma générée avec succès',
        errorMessage: 'Erreur lors de la génération de la facture',
      },
      'insurance'
    );
  }

  // USER MANAGEMENT ACTIONS

  async createUser(userData: Partial<User>): Promise<User> {
    return this.executeAction(
      () => this.apiCall('/api/users', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin'],
        loadingMessage: 'Création de l\'utilisateur...',
        successMessage: 'Utilisateur créé avec succès',
        errorMessage: 'Erreur lors de la création de l\'utilisateur',
      },
      'user-management'
    );
  }

  async updateUser(userId: string, userData: Partial<User>): Promise<User> {
    return this.executeAction(
      () => this.apiCall(`/api/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(userData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin'],
        loadingMessage: 'Mise à jour de l\'utilisateur...',
        successMessage: 'Utilisateur mis à jour avec succès',
        errorMessage: 'Erreur lors de la mise à jour de l\'utilisateur',
      },
      'user-management'
    );
  }

  async deleteUser(userId: string): Promise<void> {
    return this.executeAction(
      () => this.apiCall(`/api/users/${userId}`, {
        method: 'DELETE',
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin'],
        requiresConfirmation: true,
        confirmationMessage: 'Êtes-vous sûr de vouloir supprimer cet utilisateur ?',
        loadingMessage: 'Suppression de l\'utilisateur...',
        successMessage: 'Utilisateur supprimé avec succès',
        errorMessage: 'Erreur lors de la suppression de l\'utilisateur',
      },
      'user-management'
    );
  }

  // LENS ORDER ACTIONS

  async createLensOrder(orderData: Partial<LensOrder>): Promise<LensOrder> {
    return this.executeAction(
      () => this.apiCall('/api/lens-orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'technician', 'doctor'],
        loadingMessage: 'Création de la commande de verres...',
        successMessage: 'Commande de verres créée avec succès',
        errorMessage: 'Erreur lors de la création de la commande',
      },
      'workshop'
    );
  }

  async updateLensOrderStatus(orderId: string, status: string): Promise<LensOrder> {
    return this.executeAction(
      () => this.apiCall(`/api/lens-orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'technician'],
        loadingMessage: 'Mise à jour du statut...',
        successMessage: 'Statut mis à jour avec succès',
        errorMessage: 'Erreur lors de la mise à jour du statut',
      },
      'workshop'
    );
  }

  // NOTIFICATION ACTIONS

  async sendAppointmentReminders(): Promise<void> {
    return this.executeAction(
      () => this.apiCall('/api/appointments/reminders', {
        method: 'POST',
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist'],
        loadingMessage: 'Envoi des rappels...',
        successMessage: 'Rappels envoyés avec succès',
        errorMessage: 'Erreur lors de l\'envoi des rappels',
      },
      'patients'
    );
  }

  async generatePatientCards(): Promise<void> {
    return this.executeAction(
      async () => {
        const result = await this.apiCall('/api/patients/cards', {
          method: 'POST',
        });

        // Download the generated cards
        const blob = new Blob([result.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `patient-cards-${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist'],
        loadingMessage: 'Génération des cartes...',
        successMessage: 'Cartes générées avec succès',
        errorMessage: 'Erreur lors de la génération des cartes',
      },
      'patients'
    );
  }

  async generatePatientReport(): Promise<void> {
    return this.executeAction(
      async () => {
        const result = await this.apiCall('/api/patients/report', {
          method: 'POST',
        });

        // Download the report
        const blob = new Blob([result.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `patient-report-${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      {
        requiresAuth: true,
        requiredRoles: ['admin', 'receptionist'],
        loadingMessage: 'Génération du rapport...',
        successMessage: 'Rapport généré avec succès',
        errorMessage: 'Erreur lors de la génération du rapport',
      },
      'patients'
    );
  }

  async cleanupInactiveRecords(): Promise<void> {
    return this.executeAction(
      () => this.apiCall('/api/patients/cleanup', {
        method: 'POST',
      }),
      {
        requiresAuth: true,
        requiredRoles: ['admin'],
        requiresConfirmation: true,
        confirmationMessage: 'Êtes-vous sûr de vouloir nettoyer les dossiers inactifs ? Cette action est irréversible.',
        loadingMessage: 'Nettoyage en cours...',
        successMessage: 'Nettoyage effectué avec succès',
        errorMessage: 'Erreur lors du nettoyage',
      },
      'patients'
    );
  }
}

// Hook to use action manager
export function useActionManager() {
  const { user, token } = useAuth();
  const { canAccessModule, userRole } = useRBAC();

  return new ActionManager(token, user, canAccessModule, userRole);
}

// Form validation helpers
export const validatePatientForm = (data: Partial<Patient>): string[] => {
  const errors: string[] = [];
  
  const firstName = data.firstName?.trim();
  const lastName = data.lastName?.trim();
  const phone = data.phone?.trim();
  const city = data.city?.trim();

  if (!firstName) errors.push('Le prénom est requis');
  if (!lastName) errors.push('Le nom est requis');
  if (!phone) {
    errors.push('Le téléphone est requis');
  } else if (!validateCameroonianPhone(phone)) {
    errors.push('Le téléphone doit être au format camerounais: +2376XXXXXXXX ou +2377XXXXXXXX');
  }
  if (!city) errors.push('La ville est requise');
  
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push('Format d\'email invalide');
  }
  
  return errors;
};

export const validatePaymentForm = (data: Partial<Payment>): string[] => {
  const errors: string[] = [];
  
  if (!data.patientId) errors.push('Patient requis');
  if (!data.amount || data.amount <= 0) errors.push('Montant invalide');
  if (!data.type) errors.push('Type de paiement requis');
  
  return errors;
};

export const validateConsultationForm = (data: Partial<Consultation>): string[] => {
  const errors: string[] = [];
  
  if (!data.patientId) errors.push('Patient requis');
  if (!data.doctorId) errors.push('Médecin requis');
  if (!data.date) errors.push('Date requise');
  if (!data.medicalNotes?.trim()) errors.push('Notes médicales requises');
  
  return errors;
};
