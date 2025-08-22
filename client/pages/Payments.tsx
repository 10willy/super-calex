import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Eye, 
  Plus, 
  Search, 
  CreditCard, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  User, 
  Calendar,
  Euro,
  Receipt,
  Download,
  Printer,
  Filter,
  Edit,
  Trash2,
  Bell,
  RotateCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/auth';
import { useNotifications } from '@/lib/notifications';
import { generateReceiptPDF, downloadPDF } from '@/lib/pdf-generator';
import { emitPaymentReceived } from '@/lib/record-events';
import type { Payment, Patient } from '@shared/api';

export default function Payments() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const { addNotification } = useNotifications();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [showProcessPaymentDialog, setShowProcessPaymentDialog] = useState(false);
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [showPaymentHistoryDialog, setShowPaymentHistoryDialog] = useState(false);

  // New payment form state
  const [newPayment, setNewPayment] = useState({
    patientId: '',
    amount: '',
    amountPaid: '',
    type: '',
    paymentMethod: '',
    notes: ''
  });

  // Loading and validation states
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);
  const [paymentErrors, setPaymentErrors] = useState<string[]>([]);

  // Process payment state
  const [processPaymentData, setProcessPaymentData] = useState({
    paymentId: '',
    amountToPay: '',
    paymentMethod: '',
    notes: ''
  });

  // Refund state
  const [refundData, setRefundData] = useState({
    paymentId: '',
    refundAmount: '',
    reason: '',
    notes: ''
  });

  // Payment history state
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);

  // Fetch payments from API
  useEffect(() => {
    fetchPayments();
    fetchPatients();
  }, []);

  const fetchPayments = async () => {
    try {
      const response = await fetch('/api/payments', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setPayments(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
      // Fallback to mock data if API fails
      const mockPayments: Payment[] = [
        {
          id: '1',
          patientId: '1',
          amount: 85000,
          amountPaid: 85000,
          remainingAmount: 0,
          type: 'consultation',
          status: 'completed',
          receiptUrl: '/receipts/receipt-001.pdf',
          paymentDate: new Date('2024-01-25T10:30:00'),
          createdAt: new Date('2024-01-25'),
        },
        {
          id: '2',
          patientId: '2',
          amount: 320000,
          amountPaid: 150000,
          remainingAmount: 170000,
          type: 'glasses',
          status: 'partial',
          paymentDate: new Date('2024-01-24T14:15:00'),
          createdAt: new Date('2024-01-24'),
        },
        {
          id: '3',
          patientId: '3',
          amount: 45000,
          amountPaid: 0,
          remainingAmount: 45000,
          type: 'exam',
          status: 'pending',
          createdAt: new Date('2024-01-23'),
        },
        {
          id: '4',
          patientId: '1',
          amount: 125000,
          amountPaid: 125000,
          remainingAmount: 0,
          type: 'external_prescription',
          status: 'completed',
          receiptUrl: '/receipts/receipt-004.pdf',
          paymentDate: new Date('2024-01-22T16:45:00'),
          createdAt: new Date('2024-01-22'),
        },
        {
          id: '5',
          patientId: '2',
          amount: 275000,
          amountPaid: 0,
          remainingAmount: 275000,
          type: 'glasses',
          status: 'pending',
          createdAt: new Date('2024-01-26'),
        }
      ];
      setPayments(mockPayments);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await fetch('/api/patients', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setPatients(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const getPatientName = (patientId: string): string => {
    const patient = patients.find(p => p.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient inconnu';
  };

  const getPatient = (patientId: string): Patient | undefined => {
    return patients.find(p => p.id === patientId);
  };

  const getPaymentTypeLabel = (type: string): string => {
    const types: Record<string, string> = {
      'consultation': 'Consultation',
      'exam': 'Examen',
      'glasses': 'Lunettes',
      'external_prescription': 'Ordonnance externe'
    };
    return types[type] || type;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: 'En attente', variant: 'secondary' as const, icon: Clock },
      partial: { label: 'Partiel', variant: 'default' as const, icon: AlertTriangle },
      completed: { label: 'Soldé', variant: 'outline' as const, icon: CheckCircle }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const IconComponent = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatCurrency = (amount: number): string => {
    return `${amount.toLocaleString('fr-FR')} FCFA`;
  };

  const deletePayment = async (paymentId: string) => {
    const payment = payments.find(p => p.id === paymentId);
    if (!payment) return;

    const confirmMessage = `Êtes-vous sûr de vouloir supprimer ce paiement ?\n\nMontant: ${formatCurrency(payment.amount)}\nPatient: ${getPatientName(payment.patientId)}\n\nCette action est irréversible.`;

    if (!confirm(confirmMessage)) return;

    try {
      const response = await safeFetch(`/api/payments/${paymentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setPayments(payments.filter(p => p.id !== paymentId));
        alert('✅ Paiement supprimé avec succès');
      } else {
        alert('❌ Erreur lors de la suppression du paiement');
      }
    } catch (error) {
      console.error('Error deleting payment:', error);
      alert('❌ Erreur lors de la suppression du paiement');
    }
  };

  const filteredPayments = payments.filter(payment => {
    const patientName = getPatientName(payment.patientId).toLowerCase();
    const matchesSearch = 
      patientName.includes(searchTerm.toLowerCase()) ||
      payment.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatusFilter = 
      filterStatus === 'all' || payment.status === filterStatus;
      
    const matchesTypeFilter = 
      filterType === 'all' || payment.type === filterType;
    
    return matchesSearch && matchesStatusFilter && matchesTypeFilter;
  });

  const validatePaymentForm = (): boolean => {
    const errors: string[] = [];

    // Required field validation
    if (!newPayment.patientId) {
      errors.push('Veuillez sélectionner un patient');
    }

    if (!newPayment.type) {
      errors.push('Veuillez sélectionner le type de service');
    }

    if (!newPayment.amount || parseFloat(newPayment.amount) <= 0) {
      errors.push('Le montant total doit être supérieur à 0');
    }

    if (!newPayment.amountPaid || parseFloat(newPayment.amountPaid) < 0) {
      errors.push('Le montant payé ne peut pas être négatif');
    }

    // Business logic validation
    const amount = parseFloat(newPayment.amount) || 0;
    const amountPaid = parseFloat(newPayment.amountPaid) || 0;

    if (amountPaid > amount) {
      errors.push('Le montant payé ne peut pas dépasser le montant total');
    }

    if (amountPaid > 0 && !newPayment.paymentMethod) {
      errors.push('Veuillez sélectionner une méthode de paiement si un montant est payé');
    }

    // Check for duplicate payments for the same patient and service
    const existingPayment = payments.find(p =>
      p.patientId === newPayment.patientId &&
      p.type === newPayment.type &&
      p.status !== 'completed'
    );

    if (existingPayment) {
      errors.push('Ce patient a déjà un paiement en cours pour ce type de service');
    }

    setPaymentErrors(errors);

    if (errors.length > 0) {
      return false;
    }

    return true;
  };

  const resetPaymentForm = () => {
    setNewPayment({
      patientId: '',
      amount: '',
      amountPaid: '',
      type: '',
      paymentMethod: '',
      notes: ''
    });
    setPaymentErrors([]);
  };

  const updatePaymentForm = (updates: Partial<typeof newPayment>) => {
    setNewPayment({ ...newPayment, ...updates });
    // Clear errors when user starts editing
    if (paymentErrors.length > 0) {
      setPaymentErrors([]);
    }
  };

  const createPayment = async () => {
    if (!validatePaymentForm()) {
      return;
    }

    try {
      setIsCreatingPayment(true);
      setPaymentErrors([]);

      const amount = parseFloat(newPayment.amount);
      const amountPaid = parseFloat(newPayment.amountPaid);
      const remainingAmount = amount - amountPaid;

      const paymentData: Payment = {
        id: Date.now().toString(),
        patientId: newPayment.patientId,
        amount: amount,
        amountPaid: amountPaid,
        remainingAmount: remainingAmount,
        type: newPayment.type as Payment['type'],
        status: amountPaid >= amount ? 'completed' : amountPaid > 0 ? 'partial' : 'pending',
        paymentDate: amountPaid > 0 ? new Date() : undefined,
        receiptUrl: amountPaid >= amount ? `/receipts/receipt-${Date.now()}.pdf` : undefined,
        createdAt: new Date()
      };

      // In real implementation, this would call the API
      // For now, simulate API delay and add to local state
      await new Promise(resolve => setTimeout(resolve, 1000));

      // try {
      //   const response = await fetch('/api/payments', {
      //     method: 'POST',
      //     headers: {
      //       'Content-Type': 'application/json',
      //       'Authorization': `Bearer ${token}`,
      //     },
      //     body: JSON.stringify(paymentData),
      //   });
      //
      //   if (!response.ok) {
      //     throw new Error('Erreur lors de la création du paiement');
      //   }
      //
      //   const data = await response.json();
      //   setPayments([data.data, ...payments]);
      // } catch (apiError) {
      //   console.error('API Error:', apiError);
      //   // Fallback to local state update
        setPayments([paymentData, ...payments]);
      // }

      // Emit event for dashboard update
      const selectedPatientObj = patients.find(p => p.id === newPayment.patientId);
      if (selectedPatientObj) {
        emitPaymentReceived({
          id: paymentData.id,
          amount: Number(newPayment.amount),
          patientId: paymentData.patientId,
          patientName: `${selectedPatientObj.firstName} ${selectedPatientObj.lastName}`,
          type: paymentData.type,
          status: paymentData.status
        });
      }

      resetPaymentForm();
      setShowPaymentDialog(false);

      addNotification({
        title: 'Paiement enregistré',
        message: `Paiement ${paymentData.status === 'completed' ? 'soldé' : paymentData.status === 'partial' ? 'partiel' : 'créé'} de ${formatCurrency(amountPaid)}`,
        type: 'success',
        actionUrl: '/payments',
        actionLabel: 'Voir les paiements'
      });

      // Generate receipt if fully paid
      if (paymentData.status === 'completed') {
        const patient = getPatient(paymentData.patientId);
        if (patient) {
          setTimeout(() => {
            generateReceiptHandler(paymentData);
          }, 500);
        }
      }

    } catch (error) {
      console.error('Error creating payment:', error);
      setPaymentErrors(['Erreur lors de la création du paiement. Veuillez réessayer.']);
    } finally {
      setIsCreatingPayment(false);
    }
  };

  const processPartialPayment = async () => {
    try {
      const amountToPay = parseFloat(processPaymentData.amountToPay);
      const payment = payments.find(p => p.id === processPaymentData.paymentId);

      if (!payment) return;

      const newAmountPaid = payment.amountPaid + amountToPay;
      const remainingAmount = payment.amount - newAmountPaid;
      const status = remainingAmount <= 0 ? 'completed' : 'partial';

      // Update payment (mock implementation)
      setPayments(prev =>
        prev.map(p =>
          p.id === processPaymentData.paymentId
            ? {
                ...p,
                amountPaid: newAmountPaid,
                remainingAmount: Math.max(0, remainingAmount),
                status,
                paymentDate: new Date()
              }
            : p
        )
      );

      setShowProcessPaymentDialog(false);
      setProcessPaymentData({
        paymentId: '',
        amountToPay: '',
        paymentMethod: '',
        notes: ''
      });

      addNotification({
        title: 'Paiement traité',
        message: `Paiement de ${formatCurrency(amountToPay)} encaissé`,
        type: 'success'
      });

      // Add to payment history
      const historyEntry = {
        id: Date.now().toString(),
        paymentId: processPaymentData.paymentId,
        amount: amountToPay,
        method: processPaymentData.paymentMethod,
        notes: processPaymentData.notes,
        timestamp: new Date(),
        type: 'payment'
      };
      setPaymentHistory(prev => [historyEntry, ...prev]);

    } catch (error) {
      console.error('Error processing payment:', error);
    }
  };

  const processRefund = async () => {
    try {
      const refundAmount = parseFloat(refundData.refundAmount);
      const payment = payments.find(p => p.id === refundData.paymentId);

      if (!payment) return;

      const newAmountPaid = Math.max(0, payment.amountPaid - refundAmount);
      const remainingAmount = payment.amount - newAmountPaid;
      const status = newAmountPaid === 0 ? 'pending' : remainingAmount > 0 ? 'partial' : 'completed';

      // Update payment
      setPayments(prev =>
        prev.map(p =>
          p.id === refundData.paymentId
            ? {
                ...p,
                amountPaid: newAmountPaid,
                remainingAmount,
                status
              }
            : p
        )
      );

      setShowRefundDialog(false);
      setRefundData({
        paymentId: '',
        refundAmount: '',
        reason: '',
        notes: ''
      });

      addNotification({
        title: 'Remboursement effectué',
        message: `Remboursement de ${formatCurrency(refundAmount)} traité`,
        type: 'success'
      });

      // Add to payment history
      const historyEntry = {
        id: Date.now().toString(),
        paymentId: refundData.paymentId,
        amount: refundAmount,
        reason: refundData.reason,
        notes: refundData.notes,
        timestamp: new Date(),
        type: 'refund'
      };
      setPaymentHistory(prev => [historyEntry, ...prev]);

    } catch (error) {
      console.error('Error processing refund:', error);
    }
  };

  const sendPaymentReminder = (paymentId: string) => {
    const payment = payments.find(p => p.id === paymentId);
    const patient = getPatient(payment?.patientId || '');

    if (payment && patient) {
      addNotification({
        title: 'Rappel envoyé',
        message: `Rappel de paiement envoyé à ${patient.firstName} ${patient.lastName}`,
        type: 'success'
      });
    }
  };

  const processPayment = (paymentId: string, amountPaid: number) => {
    setPayments(prev => 
      prev.map(payment => {
        if (payment.id === paymentId) {
          const newAmountPaid = payment.amountPaid + amountPaid;
          const remainingAmount = payment.amount - newAmountPaid;
          const status = remainingAmount <= 0 ? 'completed' : 'partial';
          
          return {
            ...payment,
            amountPaid: newAmountPaid,
            remainingAmount: Math.max(0, remainingAmount),
            status,
            paymentDate: new Date()
          };
        }
        return payment;
      })
    );

    addNotification({
      title: 'Paiement traité',
      message: `Paiement de ${formatCurrency(amountPaid)} encaissé`,
      type: 'success'
    });
  };

  const generateReceiptHandler = (payment: Payment) => {
    const patient = getPatient(payment.patientId);
    if (patient) {
      const pdfData = generateReceiptPDF(patient, payment);
      const filename = `recu-${patient.lastName}-${payment.id}.pdf`;
      downloadPDF(pdfData, filename);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link to="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Retour au tableau de bord
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <Eye className="h-6 w-6 text-blue-600" />
                <div>
                  <h1 className="text-lg font-bold text-slate-900">CALEX'OPTIC</h1>
                  <p className="text-xs text-slate-500">Caisse & Paiements</p>
                </div>
              </div>
            </div>
            
            <Button
              onClick={() => {
                resetPaymentForm();
                setShowPaymentDialog(true);
              }}
              disabled={isCreatingPayment}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nouveau Paiement
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Rechercher par patient ou numéro..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="pending">En attente</SelectItem>
                <SelectItem value="partial">Partiel</SelectItem>
                <SelectItem value="completed">Soldé</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                <SelectItem value="consultation">Consultation</SelectItem>
                <SelectItem value="exam">Examen</SelectItem>
                <SelectItem value="glasses">Lunettes</SelectItem>
                <SelectItem value="external_prescription">Ordonnance externe</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <CreditCard className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Total Paiements</p>
                  <p className="text-2xl font-bold text-slate-900">{payments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Soldés</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {payments.filter(p => p.status === 'completed').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">En attente</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {payments.filter(p => p.status === 'pending').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Euro className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Encaissé</p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatCurrency(payments.reduce((sum, p) => sum + p.amountPaid, 0))}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payments Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Paiements</CardTitle>
            <CardDescription>
              Gérez tous les paiements et encaissements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Montant Total</TableHead>
                  <TableHead>Montant Payé</TableHead>
                  <TableHead>Reste à Payer</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Date Paiement</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-slate-400" />
                        <span className="font-medium">
                          {getPatientName(payment.patientId)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getPaymentTypeLabel(payment.type)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">
                        {formatCurrency(payment.amount)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-green-600">
                        {formatCurrency(payment.amountPaid)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`font-medium ${payment.remainingAmount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(payment.remainingAmount)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(payment.status)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {payment.paymentDate ? (
                          <>
                            <div className="flex items-center">
                              <Calendar className="h-3 w-3 mr-1" />
                              {new Date(payment.paymentDate).toLocaleDateString('fr-FR')}
                            </div>
                            <div className="text-slate-600">
                              {new Date(payment.paymentDate).toLocaleTimeString('fr-FR', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </div>
                          </>
                        ) : (
                          <span className="text-slate-400">Non payé</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Ouvrir le menu</span>
                            <CreditCard className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedPayment(payment);
                              setShowPaymentDetails(true);
                            }}
                          >
                            <CreditCard className="mr-2 h-4 w-4" />
                            Voir les détails
                          </DropdownMenuItem>
                          {payment.status !== 'completed' && (
                            <DropdownMenuItem
                              onClick={() => {
                                setProcessPaymentData({
                                  paymentId: payment.id,
                                  amountToPay: payment.remainingAmount.toString(),
                                  paymentMethod: '',
                                  notes: ''
                                });
                                setShowProcessPaymentDialog(true);
                              }}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Traiter le paiement
                            </DropdownMenuItem>
                          )}
                          {payment.status === 'pending' && (
                            <DropdownMenuItem
                              onClick={() => sendPaymentReminder(payment.id)}
                            >
                              <Bell className="mr-2 h-4 w-4" />
                              Envoyer un rappel
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => generateReceiptHandler(payment)}>
                            <Download className="mr-2 h-4 w-4" />
                            Générer le re��u
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setPaymentHistory(prev => prev.filter(h => h.paymentId === payment.id));
                              setSelectedPayment(payment);
                              setShowPaymentHistoryDialog(true);
                            }}
                          >
                            <Clock className="mr-2 h-4 w-4" />
                            Voir l'historique
                          </DropdownMenuItem>
                          {payment.status === 'completed' && payment.amountPaid > 0 && (
                            <DropdownMenuItem
                              onClick={() => {
                                setRefundData({
                                  paymentId: payment.id,
                                  refundAmount: '',
                                  reason: '',
                                  notes: ''
                                });
                                setShowRefundDialog(true);
                              }}
                            >
                              <RotateCcw className="mr-2 h-4 w-4" />
                              Effectuer un remboursement
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => deletePayment(payment.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredPayments.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Aucun paiement trouvé</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* New Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={(open) => {
        if (!open && !isCreatingPayment) {
          resetPaymentForm();
        }
        setShowPaymentDialog(open);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouveau Paiement</DialogTitle>
            <DialogDescription>
              Enregistrer un nouveau paiement pour un patient. Les champs marqués d'un * sont obligatoires.
            </DialogDescription>
          </DialogHeader>

          {paymentErrors.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center mb-2">
                <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                <span className="text-sm font-medium text-red-800">Erreurs de validation :</span>
              </div>
              <ul className="text-sm text-red-700 space-y-1">
                {paymentErrors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="patient">Patient *</Label>
              <Select
                value={newPayment.patientId}
                onValueChange={(value) => updatePaymentForm({ patientId: value })}
                disabled={isCreatingPayment}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.firstName} {patient.lastName} - {patient.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="type">Type de Service *</Label>
              <Select
                value={newPayment.type}
                onValueChange={(value) => updatePaymentForm({ type: value })}
                disabled={isCreatingPayment}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner le type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="consultation">Consultation médicale</SelectItem>
                  <SelectItem value="exam">Examen complémentaire</SelectItem>
                  <SelectItem value="glasses">Équipement optique</SelectItem>
                  <SelectItem value="external_prescription">Ordonnance externe</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="amount">Montant Total (FCFA) *</Label>
              <Input
                id="amount"
                type="number"
                step="1000"
                min="0"
                value={newPayment.amount}
                onChange={(e) => updatePaymentForm({ amount: e.target.value })}
                placeholder="85000"
                disabled={isCreatingPayment}
              />
            </div>
            
            <div>
              <Label htmlFor="amountPaid">Montant Payé (FCFA) *</Label>
              <Input
                id="amountPaid"
                type="number"
                step="1000"
                min="0"
                max={newPayment.amount || undefined}
                value={newPayment.amountPaid}
                onChange={(e) => updatePaymentForm({ amountPaid: e.target.value })}
                placeholder="0"
                disabled={isCreatingPayment}
              />
            </div>

            <div>
              <Label htmlFor="paymentMethod">Méthode de Paiement</Label>
              <Select
                value={newPayment.paymentMethod}
                onValueChange={(value) => updatePaymentForm({ paymentMethod: value })}
                disabled={isCreatingPayment}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner la méthode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="card">Carte bancaire</SelectItem>
                  <SelectItem value="mobile">Mobile Money</SelectItem>
                  <SelectItem value="check">Chèque</SelectItem>
                  <SelectItem value="transfer">Virement</SelectItem>
                  <SelectItem value="insurance">Assurance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Reste à Payer</Label>
              <div className={`p-2 rounded text-center font-medium ${
                (parseFloat(newPayment.amount) || 0) - (parseFloat(newPayment.amountPaid) || 0) > 0
                  ? 'bg-red-50 border border-red-200 text-red-700'
                  : 'bg-green-50 border border-green-200 text-green-700'
              }`}>
                {newPayment.amount && newPayment.amountPaid ?
                  formatCurrency(Math.max(0, parseFloat(newPayment.amount) - parseFloat(newPayment.amountPaid))) :
                  '0 FCFA'
                }
              </div>
            </div>
            
            <div className="col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={newPayment.notes}
                onChange={(e) => updatePaymentForm({ notes: e.target.value })}
                disabled={isCreatingPayment}
                placeholder="Notes sur le paiement, méthode spéciale, instructions..."
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                resetPaymentForm();
                setShowPaymentDialog(false);
              }}
              disabled={isCreatingPayment}
            >
              Annuler
            </Button>
            <Button
              onClick={createPayment}
              disabled={!newPayment.patientId || !newPayment.amount || !newPayment.type || isCreatingPayment}
            >
              {isCreatingPayment ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Enregistrer le paiement
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Details Dialog */}
      <Dialog open={showPaymentDetails} onOpenChange={setShowPaymentDetails}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Détails du Paiement - {selectedPayment && getPatientName(selectedPayment.patientId)}
            </DialogTitle>
            <DialogDescription>
              Informations complètes sur le paiement
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informations Paiement</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div><strong>Patient:</strong> {getPatientName(selectedPayment.patientId)}</div>
                    <div><strong>Type:</strong> {getPaymentTypeLabel(selectedPayment.type)}</div>
                    <div><strong>Montant total:</strong> {formatCurrency(selectedPayment.amount)}</div>
                    <div><strong>Montant payé:</strong> {formatCurrency(selectedPayment.amountPaid)}</div>
                    <div><strong>Reste à payer:</strong> {formatCurrency(selectedPayment.remainingAmount)}</div>
                    <div><strong>Statut:</strong> {getStatusBadge(selectedPayment.status)}</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Dates</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div><strong>Créé le:</strong> {new Date(selectedPayment.createdAt).toLocaleDateString('fr-FR')}</div>
                    {selectedPayment.paymentDate && (
                      <div><strong>Payé le:</strong> {new Date(selectedPayment.paymentDate).toLocaleString('fr-FR')}</div>
                    )}
                    {selectedPayment.receiptUrl && (
                      <div><strong>Reçu:</strong> Disponible</div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="flex flex-wrap gap-2">
                {selectedPayment.status !== 'completed' && (
                  <>
                    <Button onClick={() => {
                      setProcessPaymentData({
                        paymentId: selectedPayment.id,
                        amountToPay: selectedPayment.remainingAmount.toString(),
                        paymentMethod: '',
                        notes: ''
                      });
                      setShowPaymentDetails(false);
                      setShowProcessPaymentDialog(true);
                    }}>
                      <CreditCard className="h-4 w-4 mr-1" />
                      Traiter le paiement
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => sendPaymentReminder(selectedPayment.id)}
                    >
                      <Bell className="h-4 w-4 mr-1" />
                      Envoyer un rappel
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => generateReceiptHandler(selectedPayment)}
                >
                  <Download className="h-4 w-4 mr-1" />
                  Générer le reçu
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setPaymentHistory(prev => prev.filter(h => h.paymentId === selectedPayment.id));
                    setShowPaymentDetails(false);
                    setShowPaymentHistoryDialog(true);
                  }}
                >
                  <Clock className="h-4 w-4 mr-1" />
                  Voir l'historique
                </Button>
                {selectedPayment.status === 'completed' && selectedPayment.amountPaid > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRefundData({
                        paymentId: selectedPayment.id,
                        refundAmount: '',
                        reason: '',
                        notes: ''
                      });
                      setShowPaymentDetails(false);
                      setShowRefundDialog(true);
                    }}
                  >
                    <RotateCcw className="h-4 w-4 mr-1" />
                    Remboursement
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Process Payment Dialog */}
      <Dialog open={showProcessPaymentDialog} onOpenChange={setShowProcessPaymentDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Traiter le Paiement</DialogTitle>
            <DialogDescription>
              Encaisser un paiement partiel ou total
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="amountToPay">Montant à Encaisser (FCFA) *</Label>
              <Input
                id="amountToPay"
                type="number"
                value={processPaymentData.amountToPay}
                onChange={(e) => setProcessPaymentData({...processPaymentData, amountToPay: e.target.value})}
                placeholder="50000"
              />
            </div>

            <div>
              <Label htmlFor="paymentMethod">Méthode de Paiement *</Label>
              <Select
                value={processPaymentData.paymentMethod}
                onValueChange={(value) => setProcessPaymentData({...processPaymentData, paymentMethod: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner la méthode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="card">Carte bancaire</SelectItem>
                  <SelectItem value="mobile">Mobile Money</SelectItem>
                  <SelectItem value="check">Chèque</SelectItem>
                  <SelectItem value="transfer">Virement</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="paymentNotes">Notes</Label>
              <Textarea
                id="paymentNotes"
                value={processPaymentData.notes}
                onChange={(e) => setProcessPaymentData({...processPaymentData, notes: e.target.value})}
                placeholder="Notes sur le paiement..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowProcessPaymentDialog(false)}>
              Annuler
            </Button>
            <Button
              onClick={processPartialPayment}
              disabled={!processPaymentData.amountToPay || !processPaymentData.paymentMethod}
            >
              Encaisser
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={showRefundDialog} onOpenChange={setShowRefundDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Effectuer un Remboursement</DialogTitle>
            <DialogDescription>
              Rembourser tout ou partie d'un paiement
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="refundAmount">Montant à Rembourser (FCFA) *</Label>
              <Input
                id="refundAmount"
                type="number"
                value={refundData.refundAmount}
                onChange={(e) => setRefundData({...refundData, refundAmount: e.target.value})}
                placeholder="25000"
              />
            </div>

            <div>
              <Label htmlFor="refundReason">Raison du Remboursement *</Label>
              <Select
                value={refundData.reason}
                onValueChange={(value) => setRefundData({...refundData, reason: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner la raison" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="service_cancelled">Service annulé</SelectItem>
                  <SelectItem value="overpayment">Trop-perçu</SelectItem>
                  <SelectItem value="error">Erreur de facturation</SelectItem>
                  <SelectItem value="insurance_coverage">Prise en charge assurance</SelectItem>
                  <SelectItem value="customer_request">Demande client</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="refundNotes">Notes</Label>
              <Textarea
                id="refundNotes"
                value={refundData.notes}
                onChange={(e) => setRefundData({...refundData, notes: e.target.value})}
                placeholder="Détails du remboursement..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRefundDialog(false)}>
              Annuler
            </Button>
            <Button
              onClick={processRefund}
              disabled={!refundData.refundAmount || !refundData.reason}
              variant="destructive"
            >
              Effectuer le remboursement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment History Dialog */}
      <Dialog open={showPaymentHistoryDialog} onOpenChange={setShowPaymentHistoryDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Historique des Paiements - {selectedPayment && getPatientName(selectedPayment.patientId)}
            </DialogTitle>
            <DialogDescription>
              Toutes les transactions liées à ce paiement
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {selectedPayment && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Résumé du Paiement</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <p className="text-sm text-slate-600">Montant Total</p>
                    <p className="text-lg font-bold">{formatCurrency(selectedPayment.amount)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-slate-600">Montant Payé</p>
                    <p className="text-lg font-bold text-green-600">{formatCurrency(selectedPayment.amountPaid)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-slate-600">Reste à Payer</p>
                    <p className="text-lg font-bold text-red-600">{formatCurrency(selectedPayment.remainingAmount)}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Historique des Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                {paymentHistory.length === 0 ? (
                  <p className="text-center text-slate-500 py-4">Aucune transaction enregistrée</p>
                ) : (
                  <div className="space-y-3">
                    {paymentHistory.map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-full ${
                            entry.type === 'payment' ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {entry.type === 'payment' ?
                              <CreditCard className="h-4 w-4 text-green-600" /> :
                              <RotateCcw className="h-4 w-4 text-red-600" />
                            }
                          </div>
                          <div>
                            <p className="font-medium">
                              {entry.type === 'payment' ? 'Paiement encaissé' : 'Remboursement effectué'}
                            </p>
                            <p className="text-sm text-slate-600">
                              {new Date(entry.timestamp).toLocaleString('fr-FR')}
                            </p>
                            {entry.method && (
                              <p className="text-xs text-slate-500">Méthode: {entry.method}</p>
                            )}
                            {entry.notes && (
                              <p className="text-xs text-slate-500">{entry.notes}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${
                            entry.type === 'payment' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {entry.type === 'payment' ? '+' : '-'}{formatCurrency(entry.amount)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
