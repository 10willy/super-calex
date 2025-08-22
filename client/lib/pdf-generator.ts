import jsPDF from 'jspdf';
import type { Patient, Payment, Prescription, InsuranceClaim, LensOrder, Supplier } from '@shared/api';

export class PDFGenerator {
  private doc: jsPDF;

  constructor() {
    this.doc = new jsPDF();
  }

  // Common header for all documents
  private addHeader(title: string) {
    this.doc.setFontSize(20);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('CALEX\'OPTIC', 20, 25);

    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text('Cabinet d\'Optique Médical', 20, 32);
    this.doc.text('Face Ecole de Police', 20, 38);
    this.doc.text('Yaoundé, Cameroun - Tél: 696150429', 20, 44);
    this.doc.text('Email: contact@calexoptic.com', 20, 50);
    
    // Title
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(title, 20, 60);
    
    // Date
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, 150, 60);
    
    // Line separator
    this.doc.line(20, 70, 190, 70);
  }

  // Generate payment receipt
  generateReceipt(patient: Patient, payment: Payment): string {
    this.doc = new jsPDF();
    this.addHeader('REÇU DE PAIEMENT');
    
    let yPos = 85;
    
    // Patient info
    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Patient:', 20, yPos);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`${patient.firstName} ${patient.lastName}`, 50, yPos);
    
    yPos += 8;
    this.doc.text('Téléphone:', 20, yPos);
    this.doc.text(patient.phone, 50, yPos);
    
    if (patient.email) {
      yPos += 8;
      this.doc.text('Email:', 20, yPos);
      this.doc.text(patient.email, 50, yPos);
    }
    
    yPos += 15;
    
    // Payment details
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Détails du Paiement:', 20, yPos);
    
    yPos += 10;
    this.doc.setFont('helvetica', 'normal');
    
    // Payment table
    const tableData = [
      ['Type de service', this.getPaymentTypeLabel(payment.type)],
      ['Montant total', `${payment.amount.toLocaleString('fr-FR')} FCFA`],
      ['Montant payé', `${payment.amountPaid.toLocaleString('fr-FR')} FCFA`],
      ['Reste à payer', `${payment.remainingAmount.toLocaleString('fr-FR')} FCFA`],
      ['Statut', payment.status === 'completed' ? 'Soldé' : 'Partiel']
    ];
    
    tableData.forEach(([label, value]) => {
      this.doc.text(label + ':', 20, yPos);
      this.doc.text(value, 100, yPos);
      yPos += 8;
    });
    
    yPos += 15;
    
    // Footer
    this.doc.setFontSize(10);
    this.doc.text('Merci de votre confiance', 20, yPos);
    this.doc.text('CALEX\'OPTIC - Face Ecole de Police, Yaoundé - Tél: 696150429', 20, yPos + 10);
    
    // Receipt number
    this.doc.text(`Reçu N°: ${payment.id}`, 150, 250);
    
    return this.doc.output('datauristring');
  }

  // Generate proforma invoice for insurance
  generateProformaInvoice(patient: Patient, prescription: Prescription, claim: InsuranceClaim): string {
    this.doc = new jsPDF();
    this.addHeader('FACTURE PROFORMA');
    
    let yPos = 85;
    
    // Patient and insurance info
    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Patient Assuré:', 20, yPos);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`${patient.firstName} ${patient.lastName}`, 70, yPos);
    
    yPos += 8;
    this.doc.text('Assurance:', 20, yPos);
    this.doc.text(patient.insuranceInfo?.company || 'Non renseignée', 70, yPos);
    
    yPos += 8;
    this.doc.text('N° Adhésion:', 20, yPos);
    this.doc.text(patient.insuranceInfo?.membershipNumber || 'N/A', 70, yPos);
    
    yPos += 15;
    
    // Prescription details
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Prescription Optique:', 20, yPos);
    
    yPos += 10;
    this.doc.setFont('helvetica', 'normal');
    
    // Eye data table
    const eyeData = [
      ['', 'Sphère', 'Cylindre', 'Axe', 'Addition'],
      ['Œil Droit', 
        prescription.rightEye.sphere?.toString() || '0', 
        prescription.rightEye.cylinder?.toString() || '0',
        prescription.rightEye.axis?.toString() || '0',
        prescription.rightEye.addition?.toString() || '0'
      ],
      ['Œil Gauche', 
        prescription.leftEye.sphere?.toString() || '0', 
        prescription.leftEye.cylinder?.toString() || '0',
        prescription.leftEye.axis?.toString() || '0',
        prescription.leftEye.addition?.toString() || '0'
      ]
    ];
    
    // Draw table
    const tableStartY = yPos;
    const rowHeight = 8;
    const colWidths = [30, 30, 30, 30, 30];
    
    eyeData.forEach((row, rowIndex) => {
      let xPos = 20;
      row.forEach((cell, colIndex) => {
        if (rowIndex === 0) {
          this.doc.setFont('helvetica', 'bold');
        } else {
          this.doc.setFont('helvetica', 'normal');
        }
        this.doc.text(cell, xPos, yPos);
        xPos += colWidths[colIndex];
      });
      yPos += rowHeight;
    });
    
    yPos += 10;
    
    // Equipment details
    if (prescription.frameType) {
      this.doc.text('Type de monture:', 20, yPos);
      this.doc.text(prescription.frameType, 80, yPos);
      yPos += 8;
    }
    
    if (prescription.lensType) {
      this.doc.text('Type de verres:', 20, yPos);
      this.doc.text(prescription.lensType, 80, yPos);
      yPos += 8;
    }
    
    if (prescription.specialNotes) {
      yPos += 5;
      this.doc.text('Notes spéciales:', 20, yPos);
      yPos += 8;
      this.doc.text(prescription.specialNotes, 20, yPos);
    }
    
    yPos += 20;
    
    // Coverage amount
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Montant de la prise en charge:', 20, yPos);
    this.doc.text(`${claim.coverageAmount.toLocaleString('fr-FR')} FCFA`, 120, yPos);
    
    yPos += 15;
    
    // Footer
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text('Cette facture proforma est destin��e à votre assurance', 20, yPos);
    this.doc.text('pour la prise en charge de vos soins optiques.', 20, yPos + 8);
    
    // Invoice number
    this.doc.text(`Facture Proforma N°: ${claim.id}`, 150, 280);
    
    return this.doc.output('datauristring');
  }

  // Generate prescription document
  generatePrescription(patient: Patient, prescription: Prescription, doctorName: string): string {
    this.doc = new jsPDF();
    this.addHeader('ORDONNANCE OPTIQUE');
    
    let yPos = 85;
    
    // Doctor info
    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Médecin:', 20, yPos);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(doctorName, 60, yPos);
    
    yPos += 15;
    
    // Patient info
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Patient:', 20, yPos);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`${patient.firstName} ${patient.lastName}`, 60, yPos);
    
    yPos += 8;
    this.doc.text('Né(e) le:', 20, yPos);
    this.doc.text(patient.dateOfBirth?.toLocaleDateString('fr-FR') || 'Non renseigné', 60, yPos);
    
    yPos += 20;
    
    // Prescription details with professional layout
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(14);
    this.doc.text('CORRECTION OPTIQUE', 20, yPos);
    
    yPos += 15;
    this.doc.setFontSize(12);
    
    // Create professional prescription table
    const headers = ['', 'Sphère', 'Cylindre', 'Axe', 'Addition'];
    const rightEye = ['OD (Œil Droit)', 
      prescription.rightEye.sphere?.toFixed(2) || '0.00', 
      prescription.rightEye.cylinder?.toFixed(2) || '0.00',
      prescription.rightEye.axis?.toString() || '0°',
      prescription.rightEye.addition?.toFixed(2) || '0.00'
    ];
    const leftEye = ['OG (Œil Gauche)', 
      prescription.leftEye.sphere?.toFixed(2) || '0.00', 
      prescription.leftEye.cylinder?.toFixed(2) || '0.00',
      prescription.leftEye.axis?.toString() || '0°',
      prescription.leftEye.addition?.toFixed(2) || '0.00'
    ];
    
    // Draw prescription table with borders
    const tableX = 20;
    const tableY = yPos;
    const cellWidth = 30;
    const cellHeight = 10;
    
    // Headers
    this.doc.setFont('helvetica', 'bold');
    headers.forEach((header, i) => {
      this.doc.rect(tableX + i * cellWidth, tableY, cellWidth, cellHeight);
      this.doc.text(header, tableX + i * cellWidth + 2, tableY + 7);
    });
    
    // Right eye
    this.doc.setFont('helvetica', 'normal');
    rightEye.forEach((value, i) => {
      this.doc.rect(tableX + i * cellWidth, tableY + cellHeight, cellWidth, cellHeight);
      this.doc.text(value, tableX + i * cellWidth + 2, tableY + cellHeight + 7);
    });
    
    // Left eye
    leftEye.forEach((value, i) => {
      this.doc.rect(tableX + i * cellWidth, tableY + 2 * cellHeight, cellWidth, cellHeight);
      this.doc.text(value, tableX + i * cellWidth + 2, tableY + 2 * cellHeight + 7);
    });
    
    yPos += 50;
    
    // Additional recommendations
    if (prescription.frameType || prescription.lensType || prescription.specialNotes) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.text('RECOMMANDATIONS:', 20, yPos);
      yPos += 10;
      
      this.doc.setFont('helvetica', 'normal');
      if (prescription.frameType) {
        this.doc.text(`• Type de monture: ${prescription.frameType}`, 25, yPos);
        yPos += 8;
      }
      if (prescription.lensType) {
        this.doc.text(`• Type de verres: ${prescription.lensType}`, 25, yPos);
        yPos += 8;
      }
      if (prescription.specialNotes) {
        this.doc.text(`• Notes: ${prescription.specialNotes}`, 25, yPos);
        yPos += 8;
      }
    }
    
    yPos += 20;
    
    // Signature area
    this.doc.text('Signature du médecin:', 120, yPos);
    this.doc.line(120, yPos + 15, 180, yPos + 15);
    
    // Prescription number and date
    this.doc.setFontSize(10);
    this.doc.text(`Ordonnance N°: ${prescription.id}`, 20, 280);
    this.doc.text(`Date: ${new Date(prescription.createdAt).toLocaleDateString('fr-FR')}`, 120, 280);
    
    return this.doc.output('datauristring');
  }

  // Generate order document for suppliers
  generateOrder(order: LensOrder, patient: Patient, prescription: Prescription, supplier: Supplier): string {
    this.doc = new jsPDF();
    this.addHeader('BON DE COMMANDE VERRES');

    let yPos = 85;

    // Order info header
    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('N° Commande:', 20, yPos);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(order.trackingNumber || order.id, 70, yPos);

    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Date:', 130, yPos);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(new Date(order.orderDate).toLocaleDateString('fr-FR'), 150, yPos);

    yPos += 15;

    // Supplier info
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('FOURNISSEUR:', 20, yPos);
    yPos += 8;
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(supplier.name, 20, yPos);
    yPos += 6;
    this.doc.text(supplier.contact, 20, yPos);
    yPos += 6;
    this.doc.text(supplier.email, 20, yPos);
    yPos += 6;
    this.doc.text(supplier.phone, 20, yPos);

    yPos += 15;

    // Patient info
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('PATIENT:', 20, yPos);
    yPos += 8;
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`${patient.firstName} ${patient.lastName}`, 20, yPos);
    yPos += 6;
    this.doc.text(`Téléphone: ${patient.phone}`, 20, yPos);
    yPos += 6;
    this.doc.text(`Ville: ${patient.city}`, 20, yPos);

    yPos += 20;

    // Prescription details
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(14);
    this.doc.text('SPÉCIFICATIONS OPTIQUES', 20, yPos);

    yPos += 15;
    this.doc.setFontSize(12);

    // Prescription table with borders
    const tableX = 20;
    const tableY = yPos;
    const cellWidth = 30;
    const cellHeight = 12;

    // Table headers
    const headers = ['', 'Sphère', 'Cylindre', 'Axe', 'Addition'];
    this.doc.setFont('helvetica', 'bold');
    headers.forEach((header, i) => {
      this.doc.rect(tableX + i * cellWidth, tableY, cellWidth, cellHeight);
      this.doc.text(header, tableX + i * cellWidth + 2, tableY + 8);
    });

    // Right eye data
    const rightEyeData = ['OD',
      prescription.rightEye.sphere?.toFixed(2) || '0.00',
      prescription.rightEye.cylinder?.toFixed(2) || '0.00',
      `${prescription.rightEye.axis || 0}°`,
      prescription.rightEye.addition?.toFixed(2) || '0.00'
    ];

    this.doc.setFont('helvetica', 'normal');
    rightEyeData.forEach((value, i) => {
      this.doc.rect(tableX + i * cellWidth, tableY + cellHeight, cellWidth, cellHeight);
      this.doc.text(value, tableX + i * cellWidth + 2, tableY + cellHeight + 8);
    });

    // Left eye data
    const leftEyeData = ['OG',
      prescription.leftEye.sphere?.toFixed(2) || '0.00',
      prescription.leftEye.cylinder?.toFixed(2) || '0.00',
      `${prescription.leftEye.axis || 0}°`,
      prescription.leftEye.addition?.toFixed(2) || '0.00'
    ];

    leftEyeData.forEach((value, i) => {
      this.doc.rect(tableX + i * cellWidth, tableY + 2 * cellHeight, cellWidth, cellHeight);
      this.doc.text(value, tableX + i * cellWidth + 2, tableY + 2 * cellHeight + 8);
    });

    yPos += 55;

    // Frame and lens specifications
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('SPÉCIFICATIONS TECHNIQUES:', 20, yPos);
    yPos += 10;

    this.doc.setFont('helvetica', 'normal');
    if (prescription.frameType) {
      this.doc.text(`• Type de monture: ${prescription.frameType}`, 25, yPos);
      yPos += 8;
    }
    if (prescription.lensType) {
      this.doc.text(`• Type de verres: ${prescription.lensType}`, 25, yPos);
      yPos += 8;
    }

    yPos += 10;

    // Order details
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('DÉTAILS DE LA COMMANDE:', 20, yPos);
    yPos += 10;

    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`• Montant: ${order.cost.toLocaleString('fr-FR')} FCFA`, 25, yPos);
    yPos += 8;

    if (order.expectedDelivery) {
      this.doc.text(`• Livraison souhaitée: ${new Date(order.expectedDelivery).toLocaleDateString('fr-FR')}`, 25, yPos);
      yPos += 8;
    }

    // Priority indicator
    const priorityLabels = {
      urgent: 'URGENT - Priorité maximale',
      normal: 'Normal',
      low: 'Faible priorité'
    };
    const priority = (order as any).priority || 'normal';
    const priorityLabel = priorityLabels[priority as keyof typeof priorityLabels] || 'Normal';
    this.doc.text(`• Priorité: ${priorityLabel}`, 25, yPos);
    yPos += 15;

    // Special notes
    if (order.notes) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.text('INSTRUCTIONS SPÉCIALES:', 20, yPos);
      yPos += 10;
      this.doc.setFont('helvetica', 'normal');

      // Split long notes into multiple lines
      const noteLines = this.doc.splitTextToSize(order.notes, 150);
      noteLines.forEach((line: string) => {
        this.doc.text(line, 25, yPos);
        yPos += 6;
      });
      yPos += 10;
    }

    // Footer with signature area
    yPos = Math.max(yPos, 240);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Signature CALEX\'OPTIC:', 20, yPos);
    this.doc.line(20, yPos + 15, 80, yPos + 15);

    this.doc.text('Accusé de réception fournisseur:', 110, yPos);
    this.doc.line(110, yPos + 15, 180, yPos + 15);

    // Order number at bottom
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`Bon de commande N°: ${order.trackingNumber || order.id}`, 20, 280);
    this.doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, 120, 280);

    return this.doc.output('datauristring');
  }

  private getPaymentTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      'consultation': 'Consultation médicale',
      'exam': 'Examen complémentaire',
      'glasses': 'Équipement optique',
      'external_prescription': 'Ordonnance externe'
    };
    return labels[type] || type;
  }

  // Download PDF
  downloadPDF(filename: string): void {
    this.doc.save(filename);
  }

  // Get PDF as blob for server upload
  getPDFBlob(): Blob {
    return this.doc.output('blob');
  }
}

// Utility functions for easy access
export const generateReceiptPDF = (patient: Patient, payment: Payment): string => {
  const generator = new PDFGenerator();
  return generator.generateReceipt(patient, payment);
};

export const generateProformaPDF = (patient: Patient, prescription: Prescription, claim: InsuranceClaim): string => {
  const generator = new PDFGenerator();
  return generator.generateProformaInvoice(patient, prescription, claim);
};

export const generatePrescriptionPDF = (patient: Patient, prescription: Prescription, doctorName: string): string => {
  const generator = new PDFGenerator();
  return generator.generatePrescription(patient, prescription, doctorName);
};

export const generateOrderPDF = (order: LensOrder, patient: Patient, prescription: Prescription, supplier: Supplier): string => {
  const generator = new PDFGenerator();
  return generator.generateOrder(order, patient, prescription, supplier);
};

export const downloadPDF = (pdfData: string, filename: string): void => {
  const link = document.createElement('a');
  link.href = pdfData;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
