/**
 * CALEX'OPTIC - Action Modals and Forms
 * 
 * This file contains all modal components and forms that support
 * button actions with validation and state management.
 */

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, Loader2, Upload, Download, CreditCard, User, FileText } from 'lucide-react';
import { useActionManager, validatePaymentForm, validateConsultationForm } from '@/lib/actions';
import type { Patient, Payment, Consultation, Prospect, User as UserType } from '@shared/api';

// PAYMENT MODAL
interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient?: Patient;
  onSuccess?: (payment: Payment) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, patient, onSuccess }) => {
  const [formData, setFormData] = useState({
    amount: '',
    type: '',
    notes: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const actionManager = useActionManager();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;

    const paymentData = {
      patientId: patient.id,
      amount: parseFloat(formData.amount),
      amountPaid: parseFloat(formData.amount),
      remainingAmount: 0,
      type: formData.type as any,
      status: 'completed' as const,
      paymentDate: new Date()
    };

    const validationErrors = validatePaymentForm(paymentData);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    setErrors([]);

    try {
      const result = await actionManager.processPayment(paymentData);
      onSuccess?.(result.payment);
      onClose();
      setFormData({ amount: '', type: '', notes: '' });
    } catch (error) {
      setErrors(['Erreur lors du traitement du paiement']);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Traiter un paiement
          </DialogTitle>
          <DialogDescription>
            {patient ? `Patient: ${patient.firstName} ${patient.lastName}` : 'Sélectionnez un patient'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium text-red-800">Erreurs de validation:</span>
              </div>
              <ul className="mt-1 text-sm text-red-700 list-disc list-inside">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="amount">Montant (FCFA)</Label>
            <Input
              id="amount"
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              placeholder="0"
              min="0"
              step="0.01"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Type de paiement</Label>
            <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner le type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CONSULTATION">Consultation</SelectItem>
                <SelectItem value="EXAM">Examen</SelectItem>
                <SelectItem value="GLASSES">Lunettes</SelectItem>
                <SelectItem value="EXTERNAL_PRESCRIPTION">Ordonnance externe</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optionnel)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Notes additionnelles..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Traiter le paiement
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// PARTIAL PAYMENT MODAL
interface PartialPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment?: Payment;
  onSuccess?: (payment: Payment) => void;
}

export const PartialPaymentModal: React.FC<PartialPaymentModalProps> = ({ isOpen, onClose, payment, onSuccess }) => {
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const actionManager = useActionManager();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    const paymentAmount = parseFloat(amount);
    if (paymentAmount <= 0 || paymentAmount > Number(payment.remainingAmount)) {
      toast.error('Montant invalide');
      return;
    }

    setIsLoading(true);
    try {
      const result = await actionManager.processPartialPayment(payment.id, paymentAmount);
      onSuccess?.(result);
      onClose();
      setAmount('');
    } catch (error) {
      // Error handled by action manager
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Paiement partiel</DialogTitle>
          <DialogDescription>
            Montant restant: {payment?.remainingAmount} FCFA
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="partial-amount">Montant à encaisser (FCFA)</Label>
            <Input
              id="partial-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              min="0"
              max={Number(payment?.remainingAmount)}
              step="0.01"
              required
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Encaisser
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// REFUND MODAL
interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment?: Payment;
  onSuccess?: (refund: Payment) => void;
}

export const RefundModal: React.FC<RefundModalProps> = ({ isOpen, onClose, payment, onSuccess }) => {
  const [formData, setFormData] = useState({
    amount: '',
    reason: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  const actionManager = useActionManager();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    const refundAmount = parseFloat(formData.amount);
    if (refundAmount <= 0 || refundAmount > Number(payment.amountPaid)) {
      toast.error('Montant de remboursement invalide');
      return;
    }

    setIsLoading(true);
    try {
      const result = await actionManager.processRefund(payment.id, {
        amount: refundAmount,
        reason: formData.reason
      });
      onSuccess?.(result);
      onClose();
      setFormData({ amount: '', reason: '' });
    } catch (error) {
      // Error handled by action manager
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Remboursement</DialogTitle>
          <DialogDescription>
            Montant payé: {payment?.amountPaid} FCFA
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="refund-amount">Montant à rembourser (FCFA)</Label>
            <Input
              id="refund-amount"
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              placeholder="0"
              min="0"
              max={Number(payment?.amountPaid)}
              step="0.01"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="refund-reason">Raison du remboursement</Label>
            <Textarea
              id="refund-reason"
              value={formData.reason}
              onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
              placeholder="Raison du remboursement..."
              required
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Effectuer le remboursement
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// PATIENT CREATION MODAL
interface PatientCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (patient: Patient) => void;
}

export const PatientCreationModal: React.FC<PatientCreationModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    city: '',
    neighborhood: '',
    address: '',
    isInsured: false,
    insuranceCompany: '',
    employerCompany: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const actionManager = useActionManager();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const patientData = {
      ...formData,
      dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth) : undefined,
      email: formData.email || undefined,
      neighborhood: formData.neighborhood || undefined,
      address: formData.address || undefined,
      acquisitionSource: 'DIRECT' as const,
      insuranceInfo: formData.isInsured ? {
        company: formData.insuranceCompany,
        employerCompany: formData.employerCompany || undefined,
        membershipNumber: '',
        principalInsuredName: `${formData.firstName} ${formData.lastName}`
      } : undefined
    };

    setIsLoading(true);
    setErrors([]);

    try {
      const patient = await actionManager.createPatient(patientData as any);
      onSuccess?.(patient);
      onClose();
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        city: '',
        neighborhood: '',
        address: '',
        isInsured: false,
        insuranceCompany: '',
        employerCompany: ''
      });
    } catch (error: any) {
      setErrors([error?.message || 'Erreur lors de la création du patient']);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Nouveau Patient
          </DialogTitle>
          <DialogDescription>
            Créer un nouveau dossier patient
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium text-red-800">Erreurs de validation:</span>
              </div>
              <ul className="mt-1 text-sm text-red-700 list-disc list-inside">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">Prénom *</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Nom *</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone *</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dateOfBirth">Date de naissance</Label>
            <Input
              id="dateOfBirth"
              type="date"
              value={formData.dateOfBirth}
              onChange={(e) => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">Ville *</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="neighborhood">Quartier</Label>
              <Input
                id="neighborhood"
                value={formData.neighborhood}
                onChange={(e) => setFormData(prev => ({ ...prev, neighborhood: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Adresse complète</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              rows={2}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isInsured"
              checked={formData.isInsured}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isInsured: !!checked }))}
            />
            <Label htmlFor="isInsured">Patient assuré</Label>
          </div>

          {formData.isInsured && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="insuranceCompany">Compagnie d'assurance</Label>
                <Input
                  id="insuranceCompany"
                  value={formData.insuranceCompany}
                  onChange={(e) => setFormData(prev => ({ ...prev, insuranceCompany: e.target.value }))}
                  placeholder="Nom de la compagnie d'assurance"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="employerCompany">Société/Employeur</Label>
                <Input
                  id="employerCompany"
                  value={formData.employerCompany}
                  onChange={(e) => setFormData(prev => ({ ...prev, employerCompany: e.target.value }))}
                  placeholder="Nom de la société ou employeur"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Créer le patient
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// FILE IMPORT MODAL
interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  title: string;
  description: string;
  acceptedFormats: string;
}

export const ImportModal: React.FC<ImportModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess, 
  title, 
  description, 
  acceptedFormats 
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const actionManager = useActionManager();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    setFile(selectedFile || null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setIsLoading(true);
    try {
      await actionManager.importPatients(file);
      onSuccess?.();
      onClose();
      setFile(null);
    } catch (error) {
      // Error handled by action manager
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="file">Fichier</Label>
            <Input
              id="file"
              type="file"
              accept={acceptedFormats}
              onChange={handleFileChange}
              required
            />
            <p className="text-sm text-gray-500">
              Formats acceptés: {acceptedFormats}
            </p>
          </div>

          {file && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="text-sm">{file.name}</span>
                  <Badge variant="outline" className="ml-auto">
                    {(file.size / 1024).toFixed(1)} KB
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Annuler
            </Button>
            <Button type="submit" disabled={!file || isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Importer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// CONFIRMATION MODAL
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  isDestructive?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirmer",
  isDestructive = false
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className={`h-5 w-5 ${isDestructive ? 'text-red-500' : 'text-yellow-500'}`} />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button 
            variant={isDestructive ? "destructive" : "default"} 
            onClick={onConfirm}
          >
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
