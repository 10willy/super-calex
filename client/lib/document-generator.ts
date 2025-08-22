/**
 * CALEX'OPTIC - Document Generation System
 * 
 * This file handles PDF generation for receipts, proformas, reports,
 * and other documents with MySQL database integration.
 */

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { Patient, Payment, Consultation, InsuranceClaim, User } from '@shared/api';

export interface DocumentTemplate {
  type: 'receipt' | 'proforma' | 'report' | 'card' | 'prescription';
  data: any;
  options?: {
    format?: 'A4' | 'A5' | 'card';
    orientation?: 'portrait' | 'landscape';
    margins?: { top: number; right: number; bottom: number; left: number };
  };
}

export class DocumentGenerator {
  private pdf: jsPDF;
  
  constructor() {
    this.pdf = new jsPDF();
  }

  // Generate receipt for payments
  async generateReceipt(payment: Payment, patient: Patient, user: User): Promise<string> {
    this.pdf = new jsPDF();
    
    // Header
    this.addHeader();
    
    // Receipt content
    this.pdf.setFontSize(16);
    this.pdf.text('REÇU DE PAIEMENT', 105, 50, { align: 'center' });
    
    // Receipt number and date
    this.pdf.setFontSize(10);
    this.pdf.text(`Reçu N°: ${payment.id.slice(-8).toUpperCase()}`, 20, 70);
    this.pdf.text(`Date: ${new Date(payment.paymentDate || payment.createdAt).toLocaleDateString('fr-FR')}`, 150, 70);
    
    // Patient information
    this.pdf.setFontSize(12);
    this.pdf.text('INFORMATIONS PATIENT:', 20, 90);
    this.pdf.setFontSize(10);
    this.pdf.text(`Nom: ${patient.firstName} ${patient.lastName}`, 20, 100);
    this.pdf.text(`Téléphone: ${patient.phone}`, 20, 110);
    this.pdf.text(`Ville: ${patient.city}`, 20, 120);
    if (patient.email) {
      this.pdf.text(`Email: ${patient.email}`, 20, 130);
    }
    
    // Payment details
    this.pdf.setFontSize(12);
    this.pdf.text('DÉTAILS DU PAIEMENT:', 20, 150);
    
    // Table headers
    this.pdf.setFillColor(240, 240, 240);
    this.pdf.rect(20, 160, 170, 10, 'F');
    this.pdf.setFontSize(10);
    this.pdf.text('Description', 25, 167);
    this.pdf.text('Type', 100, 167);
    this.pdf.text('Montant (FCFA)', 140, 167);
    
    // Payment row
    this.pdf.text(this.getPaymentDescription(payment.type), 25, 177);
    this.pdf.text(this.getPaymentTypeLabel(payment.type), 100, 177);
    this.pdf.text(payment.amountPaid.toString(), 140, 177);
    
    // Total
    this.pdf.setFontSize(12);
    this.pdf.text('TOTAL PAYÉ:', 100, 200);
    this.pdf.setFontSize(14);
    this.pdf.text(`${payment.amountPaid} FCFA`, 140, 200);
    
    // Footer
    this.addFooter(user);
    
    return this.pdf.output('datauristring');
  }

  // Generate insurance proforma
  async generateProforma(claim: InsuranceClaim, patient: Patient, consultation: Consultation): Promise<string> {
    this.pdf = new jsPDF();
    
    // Header
    this.addHeader();
    
    // Proforma title
    this.pdf.setFontSize(16);
    this.pdf.text('FACTURE PROFORMA', 105, 50, { align: 'center' });
    
    // Document info
    this.pdf.setFontSize(10);
    this.pdf.text(`Facture N°: PRO-${claim.id.slice(-8).toUpperCase()}`, 20, 70);
    this.pdf.text(`Date: ${new Date(claim.submittedDate).toLocaleDateString('fr-FR')}`, 150, 70);
    
    // Patient and insurance info
    this.pdf.setFontSize(12);
    this.pdf.text('INFORMATIONS PATIENT:', 20, 90);
    this.pdf.setFontSize(10);
    this.pdf.text(`Nom: ${patient.firstName} ${patient.lastName}`, 20, 100);
    this.pdf.text(`Téléphone: ${patient.phone}`, 20, 110);
    
    if (patient.insuranceInfo) {
      this.pdf.setFontSize(12);
      this.pdf.text('INFORMATIONS ASSURANCE:', 20, 130);
      this.pdf.setFontSize(10);
      this.pdf.text(`Compagnie: ${patient.insuranceInfo.company}`, 20, 140);
      this.pdf.text(`N° Adhérent: ${patient.insuranceInfo.membershipNumber}`, 20, 150);
      this.pdf.text(`Assuré Principal: ${patient.insuranceInfo.principalInsuredName}`, 20, 160);
    }
    
    // Services table
    this.pdf.setFontSize(12);
    this.pdf.text('SERVICES RENDUS:', 20, 180);
    
    // Table headers
    this.pdf.setFillColor(240, 240, 240);
    this.pdf.rect(20, 190, 170, 10, 'F');
    this.pdf.setFontSize(10);
    this.pdf.text('Description', 25, 197);
    this.pdf.text('Date', 100, 197);
    this.pdf.text('Montant (FCFA)', 140, 197);
    
    // Consultation row
    this.pdf.text('Consultation médicale', 25, 207);
    this.pdf.text(new Date(consultation.date).toLocaleDateString('fr-FR'), 100, 207);
    this.pdf.text((claim.coverageAmount || 0).toString(), 140, 207);
    
    // Total
    this.pdf.setFontSize(12);
    this.pdf.text('MONTANT TOTAL:', 100, 230);
    this.pdf.setFontSize(14);
    this.pdf.text(`${claim.coverageAmount || 0} FCFA`, 140, 230);
    
    // Footer with signature area
    this.pdf.setFontSize(10);
    this.pdf.text('Signature du médecin:', 20, 260);
    this.pdf.text('Cachet du cabinet:', 120, 260);
    
    this.addFooter();
    
    return this.pdf.output('datauristring');
  }

  // Generate patient card
  async generatePatientCard(patient: Patient): Promise<string> {
    this.pdf = new jsPDF('landscape', 'mm', [85.6, 53.98]); // Credit card size
    
    // Card background
    this.pdf.setFillColor(245, 247, 250);
    this.pdf.rect(0, 0, 85.6, 53.98, 'F');
    
    // Header
    this.pdf.setFontSize(8);
    this.pdf.setTextColor(37, 99, 235);
    this.pdf.text('CALEX\'OPTIC', 5, 8);
    this.pdf.text('Cabinet d\'Optique Médical', 5, 12);
    
    // Patient info
    this.pdf.setTextColor(0, 0, 0);
    this.pdf.setFontSize(10);
    this.pdf.text(`${patient.firstName} ${patient.lastName}`, 5, 22);
    this.pdf.setFontSize(8);
    this.pdf.text(`Tel: ${patient.phone}`, 5, 28);
    this.pdf.text(`Ville: ${patient.city}`, 5, 32);
    
    // Patient ID
    this.pdf.setFontSize(6);
    this.pdf.text(`ID: ${patient.id.slice(-8).toUpperCase()}`, 5, 48);
    
    // QR Code placeholder (in real implementation, use a QR code library)
    this.pdf.rect(60, 15, 20, 20);
    this.pdf.setFontSize(6);
    this.pdf.text('QR CODE', 65, 26, { align: 'center' });
    
    return this.pdf.output('datauristring');
  }

  // Generate comprehensive report
  async generateReport(data: {
    title: string;
    period: string;
    stats: any;
    tables?: Array<{
      title: string;
      headers: string[];
      rows: string[][];
    }>;
  }): Promise<string> {
    this.pdf = new jsPDF();
    
    // Header
    this.addHeader();
    
    // Report title
    this.pdf.setFontSize(16);
    this.pdf.text(data.title, 105, 50, { align: 'center' });
    this.pdf.setFontSize(12);
    this.pdf.text(`Période: ${data.period}`, 105, 60, { align: 'center' });
    
    let yPosition = 80;
    
    // Statistics section
    this.pdf.setFontSize(14);
    this.pdf.text('STATISTIQUES:', 20, yPosition);
    yPosition += 15;
    
    this.pdf.setFontSize(10);
    Object.entries(data.stats).forEach(([key, value]) => {
      this.pdf.text(`${key}: ${value}`, 20, yPosition);
      yPosition += 8;
    });
    
    // Tables
    if (data.tables) {
      data.tables.forEach(table => {
        yPosition += 10;
        
        // Check if we need a new page
        if (yPosition > 250) {
          this.pdf.addPage();
          yPosition = 30;
        }
        
        this.pdf.setFontSize(12);
        this.pdf.text(table.title, 20, yPosition);
        yPosition += 10;
        
        // Table headers
        this.pdf.setFillColor(240, 240, 240);
        this.pdf.rect(20, yPosition, 170, 8, 'F');
        this.pdf.setFontSize(9);
        
        const colWidth = 170 / table.headers.length;
        table.headers.forEach((header, index) => {
          this.pdf.text(header, 25 + (index * colWidth), yPosition + 5);
        });
        yPosition += 8;
        
        // Table rows
        table.rows.forEach(row => {
          row.forEach((cell, index) => {
            this.pdf.text(cell.toString(), 25 + (index * colWidth), yPosition + 5);
          });
          yPosition += 6;
        });
      });
    }
    
    this.addFooter();
    
    return this.pdf.output('datauristring');
  }

  // Generate prescription
  async generatePrescription(consultation: Consultation, patient: Patient, doctor: User): Promise<string> {
    this.pdf = new jsPDF();
    
    // Header
    this.addHeader();
    
    // Prescription title
    this.pdf.setFontSize(16);
    this.pdf.text('ORDONNANCE MÉDICALE', 105, 50, { align: 'center' });
    
    // Date and doctor info
    this.pdf.setFontSize(10);
    this.pdf.text(`Date: ${new Date(consultation.date).toLocaleDateString('fr-FR')}`, 20, 70);
    this.pdf.text(`Dr. ${doctor.firstName} ${doctor.lastName}`, 150, 70);
    
    // Patient info
    this.pdf.setFontSize(12);
    this.pdf.text('PATIENT:', 20, 90);
    this.pdf.setFontSize(10);
    this.pdf.text(`${patient.firstName} ${patient.lastName}`, 20, 100);
    this.pdf.text(`Âge: ${patient.age || 'Non spécifié'} ans`, 20, 110);
    
    // Prescription details
    if (consultation.prescription) {
      this.pdf.setFontSize(12);
      this.pdf.text('PRESCRIPTION OPTIQUE:', 20, 130);
      
      // Right eye
      this.pdf.setFontSize(10);
      this.pdf.text('ŒIL DROIT (OD):', 20, 150);
      this.pdf.text(`Sphère: ${consultation.prescription.rightSphere || 'N/A'}`, 20, 160);
      this.pdf.text(`Cylindre: ${consultation.prescription.rightCylinder || 'N/A'}`, 20, 170);
      this.pdf.text(`Axe: ${consultation.prescription.rightAxis || 'N/A'}°`, 20, 180);
      
      // Left eye
      this.pdf.text('ŒIL GAUCHE (OG):', 110, 150);
      this.pdf.text(`Sphère: ${consultation.prescription.leftSphere || 'N/A'}`, 110, 160);
      this.pdf.text(`Cylindre: ${consultation.prescription.leftCylinder || 'N/A'}`, 110, 170);
      this.pdf.text(`Axe: ${consultation.prescription.leftAxis || 'N/A'}°`, 110, 180);
      
      // Additional info
      if (consultation.prescription.frameType) {
        this.pdf.text(`Type de monture: ${consultation.prescription.frameType}`, 20, 200);
      }
      if (consultation.prescription.lensType) {
        this.pdf.text(`Type de verre: ${consultation.prescription.lensType}`, 20, 210);
      }
    }
    
    // Medical notes
    this.pdf.setFontSize(12);
    this.pdf.text('NOTES MÉDICALES:', 20, 230);
    this.pdf.setFontSize(10);
    const notes = consultation.medicalNotes || 'Aucune note spécifique';
    this.pdf.text(this.wrapText(notes, 170), 20, 240);
    
    // Signature
    this.pdf.text('Signature du médecin:', 120, 270);
    
    this.addFooter();
    
    return this.pdf.output('datauristring');
  }

  // Helper methods
  private addHeader() {
    // Logo area (placeholder)
    this.pdf.setFillColor(37, 99, 235);
    this.pdf.circle(30, 25, 8, 'F');
    this.pdf.setTextColor(255, 255, 255);
    this.pdf.setFontSize(12);
    this.pdf.text('C', 28, 28);
    
    // Cabinet info
    this.pdf.setTextColor(0, 0, 0);
    this.pdf.setFontSize(16);
    this.pdf.text('CALEX\'OPTIC', 45, 20);
    this.pdf.setFontSize(10);
    this.pdf.text('Cabinet d\'Optique Médical', 45, 28);
    this.pdf.text('Tél: +237 696 XX XX XX | Email: contact@calexoptic.cm', 45, 35);
    
    // Line separator
    this.pdf.setDrawColor(200, 200, 200);
    this.pdf.line(20, 40, 190, 40);
  }

  private addFooter(user?: User) {
    const pageHeight = this.pdf.internal.pageSize.height;
    
    // Line separator
    this.pdf.setDrawColor(200, 200, 200);
    this.pdf.line(20, pageHeight - 25, 190, pageHeight - 25);
    
    // Footer text
    this.pdf.setFontSize(8);
    this.pdf.setTextColor(100, 100, 100);
    this.pdf.text('Merci de votre confiance - CALEX\'OPTIC', 105, pageHeight - 15, { align: 'center' });
    
    if (user) {
      this.pdf.text(`Traité par: ${user.firstName} ${user.lastName}`, 20, pageHeight - 10);
    }
    
    this.pdf.text(`Généré le: ${new Date().toLocaleString('fr-FR')}`, 190, pageHeight - 10, { align: 'right' });
  }

  private getPaymentDescription(type: string): string {
    const descriptions = {
      'CONSULTATION': 'Consultation médicale',
      'EXAM': 'Examen complémentaire',
      'GLASSES': 'Lunettes et monture',
      'EXTERNAL_PRESCRIPTION': 'Ordonnance externe'
    };
    return descriptions[type] || type;
  }

  private getPaymentTypeLabel(type: string): string {
    const labels = {
      'CONSULTATION': 'Consultation',
      'EXAM': 'Examen',
      'GLASSES': 'Équipement',
      'EXTERNAL_PRESCRIPTION': 'Prescription'
    };
    return labels[type] || type;
  }

  private wrapText(text: string, maxWidth: number): string {
    // Simple text wrapping (in real implementation, use proper text wrapping)
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';
    
    words.forEach(word => {
      if ((currentLine + word).length <= maxWidth / 2) { // Rough character estimation
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    });
    
    if (currentLine) lines.push(currentLine);
    
    return lines.join('\n');
  }
}

// Export functions for easy use
export const generateReceipt = async (payment: Payment, patient: Patient, user: User): Promise<string> => {
  const generator = new DocumentGenerator();
  return generator.generateReceipt(payment, patient, user);
};

export const generateProforma = async (claim: InsuranceClaim, patient: Patient, consultation: Consultation): Promise<string> => {
  const generator = new DocumentGenerator();
  return generator.generateProforma(claim, patient, consultation);
};

export const generatePatientCard = async (patient: Patient): Promise<string> => {
  const generator = new DocumentGenerator();
  return generator.generatePatientCard(patient);
};

export const generateReport = async (data: any): Promise<string> => {
  const generator = new DocumentGenerator();
  return generator.generateReport(data);
};

export const generatePrescription = async (consultation: Consultation, patient: Patient, doctor: User): Promise<string> => {
  const generator = new DocumentGenerator();
  return generator.generatePrescription(consultation, patient, doctor);
};

// File download helper
export const downloadFile = (dataUri: string, filename: string) => {
  const link = document.createElement('a');
  link.href = dataUri;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Convert data URI to blob for server upload
export const dataUriToBlob = (dataUri: string): Blob => {
  const byteString = atob(dataUri.split(',')[1]);
  const mimeString = dataUri.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  
  return new Blob([ab], { type: mimeString });
};
