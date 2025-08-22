import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Plus,
  Search,
  Shield,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Euro,
  Download,
  Send,
  AlertTriangle,
  Building,
  User,
  Calendar,
  Edit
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
import { useAuth } from '@/lib/auth';
import { generateProformaPDF, downloadPDF } from '@/lib/pdf-generator';
import { emitInsuranceProcessed } from '@/lib/record-events';
import type { InsuranceClaim, Patient, Prescription, Consultation } from '@shared/api';

export default function Insurance() {
  const { user, token } = useAuth();
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedClaim, setSelectedClaim] = useState<InsuranceClaim | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [showClaimDetails, setShowClaimDetails] = useState(false);
  const [isCreatingClaim, setIsCreatingClaim] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [statusToUpdate, setStatusToUpdate] = useState<string>('');
  const [approvalNumber, setApprovalNumber] = useState<string>('');
  
  // New claim form state
  const [newClaim, setNewClaim] = useState({
    patientId: '',
    consultationId: '',
    coverageAmount: '',
    notes: ''
  });

  // Mock data
  useEffect(() => {
    const mockClaims: InsuranceClaim[] = [
      {
        id: '1',
        patientId: '1',
        consultationId: '1',
        proformaUrl: '/proforma/proforma-001.pdf',
        coverageAmount: 210000,
        approvalNumber: 'MG2024-001234',
        status: 'approved',
        submittedDate: new Date('2024-01-19'),
        processedDate: new Date('2024-01-21'),
        notes: 'Prise en charge validée pour verres progressifs',
        createdAt: new Date('2024-01-19'),
        updatedAt: new Date('2024-01-21'),
      },
      {
        id: '2',
        patientId: '3',
        consultationId: '3',
        proformaUrl: '/proforma/proforma-002.pdf',
        coverageAmount: 175000,
        status: 'processing',
        submittedDate: new Date('2024-01-22'),
        notes: 'En cours d\'analyse par la mutuelle',
        createdAt: new Date('2024-01-22'),
        updatedAt: new Date('2024-01-22'),
      },
      {
        id: '3',
        patientId: '1',
        consultationId: '2',
        proformaUrl: '/proforma/proforma-003.pdf',
        coverageAmount: 125000,
        status: 'submitted',
        submittedDate: new Date('2024-01-23'),
        notes: 'Dossier transmis - en attente de réponse',
        createdAt: new Date('2024-01-23'),
        updatedAt: new Date('2024-01-23'),
      }
    ];
    
    setClaims(mockClaims);
    fetchPatients();
    setIsLoading(false);
  }, []);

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

  const getPatientInsurance = (patientId: string): string => {
    const patient = patients.find(p => p.id === patientId);
    return patient?.insuranceInfo?.company || 'Non renseignée';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      submitted: { label: 'Soumis', variant: 'secondary' as const, icon: Send },
      processing: { label: 'En cours', variant: 'default' as const, icon: Clock },
      approved: { label: 'Approuvé', variant: 'outline' as const, icon: CheckCircle },
      rejected: { label: 'Refusé', variant: 'destructive' as const, icon: XCircle }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.submitted;
    const IconComponent = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const resetClaimForm = () => {
    setNewClaim({
      patientId: '',
      consultationId: '',
      coverageAmount: '',
      notes: ''
    });
    setIsCreatingClaim(false);
  };

  const handleCreateClaim = async () => {
    try {
      setIsCreatingClaim(true);

      // Validate required fields
      if (!newClaim.patientId || !newClaim.coverageAmount) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Validate amount
      const amount = parseFloat(newClaim.coverageAmount);
      if (isNaN(amount) || amount <= 0) {
        alert('Veuillez entrer un montant valide');
        return;
      }

      // Get patient information
      const selectedPatient = patients.find(p => p.id === newClaim.patientId);
      if (!selectedPatient) {
        alert('Patient sélectionné introuvable');
        return;
      }

      // Generate proforma PDF
      const patient = selectedPatient;

      // Create mock prescription data for the proforma
      const mockPrescription: Prescription = {
        id: `pres-${Date.now()}`,
        consultationId: newClaim.consultationId || 'new',
        rightEye: { sphere: 0, cylinder: 0, axis: 0 },
        leftEye: { sphere: 0, cylinder: 0, axis: 0 },
        frameType: 'Standard',
        lensType: 'Progressive',
        specialNotes: newClaim.notes || 'Nouvelle demande de prise en charge',
        createdAt: new Date(),
      };

      // Create temporary claim for PDF generation
      const tempClaim: InsuranceClaim = {
        id: `temp-${Date.now()}`,
        patientId: patient.id,
        consultationId: newClaim.consultationId || 'new',
        proformaUrl: '',
        coverageAmount: amount,
        status: 'submitted',
        submittedDate: new Date(),
        notes: newClaim.notes,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Generate PDF
      const pdf = generateProformaPDF(patient, mockPrescription, tempClaim);
      const proformaUrl = `/proforma/proforma-${Date.now()}.pdf`;

      // Create new claim object
      const newInsuranceClaim: InsuranceClaim = {
        id: Date.now().toString(),
        patientId: newClaim.patientId,
        consultationId: newClaim.consultationId || 'new',
        proformaUrl,
        coverageAmount: amount,
        status: 'submitted',
        submittedDate: new Date(),
        notes: newClaim.notes,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Add to claims list
      setClaims(prevClaims => [newInsuranceClaim, ...prevClaims]);

      // Emit event for dashboard update
      const selectedPatientObj = patients.find(p => p.id === newClaim.patientId);
      if (selectedPatientObj) {
        emitInsuranceProcessed({
          id: newInsuranceClaim.id,
          patientId: newInsuranceClaim.patientId,
          patientName: `${selectedPatientObj.firstName} ${selectedPatientObj.lastName}`,
          coverageAmount: newInsuranceClaim.coverageAmount,
          status: newInsuranceClaim.status
        });
      }

      // Reset form and close dialog
      resetClaimForm();
      setShowClaimDialog(false);

      // Download the generated proforma
      downloadPDF(pdf, `proforma-${newInsuranceClaim.id}.pdf`);

      alert('Demande de prise en charge créée avec succès ! Le proforma a été génér�� et téléchargé.');

    } catch (error) {
      console.error('Error creating insurance claim:', error);
      alert('Erreur lors de la création de la demande. Veuillez réessayer.');
    } finally {
      setIsCreatingClaim(false);
    }
  };

  const filteredClaims = claims.filter(claim => {
    const patientName = getPatientName(claim.patientId).toLowerCase();
    const insurance = getPatientInsurance(claim.patientId).toLowerCase();
    const matchesSearch = 
      patientName.includes(searchTerm.toLowerCase()) ||
      insurance.includes(searchTerm.toLowerCase()) ||
      claim.approvalNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      filterStatus === 'all' || claim.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const generateProformaHandler = (claim: InsuranceClaim) => {
    const patient = patients.find(p => p.id === claim.patientId);
    if (patient) {
      // Mock prescription data - in real app, fetch from API
      const mockPrescription: Prescription = {
        id: '1',
        consultationId: claim.consultationId,
        rightEye: { sphere: -1.25, cylinder: -0.50, axis: 90, addition: 1.00 },
        leftEye: { sphere: -1.50, cylinder: -0.25, axis: 85, addition: 1.00 },
        frameType: 'Progressive',
        lensType: 'Anti-reflet',
        specialNotes: 'Adaptation progressive recommandée',
        createdAt: new Date(),
      };

      const pdfData = generateProformaPDF(patient, mockPrescription, claim);
      const filename = `proforma-${patient.lastName}-${claim.id}.pdf`;
      downloadPDF(pdfData, filename);
    }
  };

  const handleStatusUpdate = () => {
    if (!selectedClaim || !statusToUpdate) return;

    const updatedClaims = claims.map(claim => {
      if (claim.id === selectedClaim.id) {
        const updatedClaim = {
          ...claim,
          status: statusToUpdate,
          updatedAt: new Date(),
        };

        // Add approval number and processed date for approved claims
        if (statusToUpdate === 'approved') {
          updatedClaim.approvalNumber = approvalNumber || `MG2024-${Date.now().toString().slice(-6)}`;
          updatedClaim.processedDate = new Date();
        }

        return updatedClaim;
      }
      return claim;
    });

    setClaims(updatedClaims);
    setShowStatusDialog(false);
    setShowClaimDetails(false);
    setStatusToUpdate('');
    setApprovalNumber('');

    alert('Statut mis à jour avec succès!');
  };

  const openStatusDialog = (claim: InsuranceClaim) => {
    setSelectedClaim(claim);
    setStatusToUpdate(claim.status);
    setApprovalNumber(claim.approvalNumber || '');
    setShowStatusDialog(true);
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
                  <p className="text-xs text-slate-500">Gestion Assurance</p>
                </div>
              </div>
            </div>
            
            <Button onClick={() => {
              resetClaimForm();
              setShowClaimDialog(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Demande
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
                placeholder="Rechercher par patient, assurance ou numéro..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtre statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les dossiers</SelectItem>
                <SelectItem value="submitted">Soumis</SelectItem>
                <SelectItem value="processing">En cours</SelectItem>
                <SelectItem value="approved">Approuvés</SelectItem>
                <SelectItem value="rejected">Refusés</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Shield className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Total Dossiers</p>
                  <p className="text-2xl font-bold text-slate-900">{claims.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Approuvés</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {claims.filter(c => c.status === 'approved').length}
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
                  <p className="text-sm font-medium text-slate-600">En cours</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {claims.filter(c => c.status === 'processing').length}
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
                  <p className="text-sm font-medium text-slate-600">Montant Total</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {claims.reduce((sum, c) => sum + (c.coverageAmount || 0), 0).toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Claims Table */}
        <Card>
          <CardHeader>
            <CardTitle>Demandes de Prise en Charge</CardTitle>
            <CardDescription>
              Gérez les dossiers d'assurance et les factures proforma
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Assurance</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Date Soumission</TableHead>
                  <TableHead>N° Approbation</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClaims.map((claim) => (
                  <TableRow key={claim.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-slate-400" />
                        <span className="font-medium">
                          {getPatientName(claim.patientId)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Building className="h-4 w-4 mr-2 text-slate-400" />
                        <span className="text-sm">
                          {getPatientInsurance(claim.patientId)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">
                        {claim.coverageAmount?.toLocaleString('fr-FR')} FCFA
                      </span>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(claim.status)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(claim.submittedDate).toLocaleDateString('fr-FR')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-mono">
                        {claim.approvalNumber || '-'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => generateProformaHandler(claim)}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          PDF
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openStatusDialog(claim)}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Statut
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedClaim(claim);
                            setShowClaimDetails(true);
                          }}
                        >
                          <FileText className="h-4 w-4 mr-1" />
                          Détails
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredClaims.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Aucune demande trouvée</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* New Claim Dialog */}
      <Dialog open={showClaimDialog} onOpenChange={(open) => {
        if (!open) resetClaimForm();
        setShowClaimDialog(open);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouvelle Demande de Prise en Charge</DialogTitle>
            <DialogDescription>
              Créer une demande d'assurance pour un patient
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="patient">Patient Assuré *</Label>
              <Select
                value={newClaim.patientId}
                onValueChange={(value) => setNewClaim({...newClaim, patientId: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un patient assuré" />
                </SelectTrigger>
                <SelectContent>
                  {patients.filter(p => p.isInsured).map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.firstName} {patient.lastName} - {patient.insuranceInfo?.company || 'Assurance non renseignée'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="consultation">Consultation</Label>
              <Select
                value={newClaim.consultationId}
                onValueChange={(value) => setNewClaim({...newClaim, consultationId: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une consultation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Consultation du 25/01/2024</SelectItem>
                  <SelectItem value="2">Consultation du 22/01/2024</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="amount">Montant de Prise en Charge (FCFA) *</Label>
              <Input
                id="amount"
                type="number"
                min="0"
                step="100"
                value={newClaim.coverageAmount}
                onChange={(e) => setNewClaim({...newClaim, coverageAmount: e.target.value})}
                placeholder="150000"
                className="text-right"
              />
              <p className="text-xs text-slate-500 mt-1">
                Montant en francs CFA (ex: 150000 pour 150.000 FCFA)
              </p>
            </div>
            
            <div className="col-span-2">
              <Label htmlFor="notes">Notes / Observations</Label>
              <Textarea
                id="notes"
                value={newClaim.notes}
                onChange={(e) => setNewClaim({...newClaim, notes: e.target.value})}
                placeholder="Détails sur la demande, pièces jointes..."
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              resetClaimForm();
              setShowClaimDialog(false);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleCreateClaim}
              disabled={!newClaim.patientId || !newClaim.coverageAmount || isCreatingClaim}
            >
              {isCreatingClaim ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Création en cours...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Créer la demande
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Claim Details Dialog */}
      <Dialog open={showClaimDetails} onOpenChange={setShowClaimDetails}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Dossier d'Assurance - {selectedClaim && getPatientName(selectedClaim.patientId)}
            </DialogTitle>
            <DialogDescription>
              Détails de la demande de prise en charge
            </DialogDescription>
          </DialogHeader>

          {selectedClaim && (
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="details">Détails</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
                <TabsTrigger value="history">Historique</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Informations Patient</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div><strong>Patient:</strong> {getPatientName(selectedClaim.patientId)}</div>
                      <div><strong>Assurance:</strong> {getPatientInsurance(selectedClaim.patientId)}</div>
                      <div><strong>N° Adhésion:</strong> {patients.find(p => p.id === selectedClaim.patientId)?.insuranceInfo?.membershipNumber || 'N/A'}</div>
                      <div><strong>Assuré Principal:</strong> {patients.find(p => p.id === selectedClaim.patientId)?.insuranceInfo?.principalInsuredName || 'N/A'}</div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Demande de Prise en Charge</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div><strong>Montant:</strong> {selectedClaim.coverageAmount?.toLocaleString('fr-FR')} FCFA</div>
                      <div><strong>Statut:</strong> {getStatusBadge(selectedClaim.status)}</div>
                      <div><strong>Date Soumission:</strong> {new Date(selectedClaim.submittedDate).toLocaleDateString('fr-FR')}</div>
                      {selectedClaim.processedDate && (
                        <div><strong>Date Traitement:</strong> {new Date(selectedClaim.processedDate).toLocaleDateString('fr-FR')}</div>
                      )}
                      {selectedClaim.approvalNumber && (
                        <div><strong>N° Approbation:</strong> <span className="font-mono">{selectedClaim.approvalNumber}</span></div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                
                {selectedClaim.notes && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Notes et Observations</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">{selectedClaim.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="documents" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Documents Générés</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 mr-3 text-blue-600" />
                          <div>
                            <p className="font-medium">Facture Proforma</p>
                            <p className="text-sm text-slate-600">Générée le {new Date(selectedClaim.submittedDate).toLocaleDateString('fr-FR')}</p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => generateProformaHandler(selectedClaim)}>
                          <Download className="h-4 w-4 mr-1" />
                          Télécharger
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Historique du Dossier</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-start space-x-3">
                        <div className="bg-blue-100 p-2 rounded-full">
                          <Send className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">Dossier soumis</p>
                          <p className="text-sm text-slate-600">
                            {new Date(selectedClaim.submittedDate).toLocaleDateString('fr-FR')} - Demande transmise à l'assurance
                          </p>
                        </div>
                      </div>
                      
                      {selectedClaim.status === 'processing' && (
                        <div className="flex items-start space-x-3">
                          <div className="bg-orange-100 p-2 rounded-full">
                            <Clock className="h-4 w-4 text-orange-600" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">En cours de traitement</p>
                            <p className="text-sm text-slate-600">
                              Dossier en cours d'analyse par l'assurance
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {selectedClaim.status === 'approved' && selectedClaim.processedDate && (
                        <div className="flex items-start space-x-3">
                          <div className="bg-green-100 p-2 rounded-full">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">Dossier approuvé</p>
                            <p className="text-sm text-slate-600">
                              {new Date(selectedClaim.processedDate).toLocaleDateString('fr-FR')} - Prise en charge validée
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Status Update Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier le Statut</DialogTitle>
            <DialogDescription>
              Changez le statut de la demande de prise en charge
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="status">Nouveau Statut</Label>
              <Select value={statusToUpdate} onValueChange={setStatusToUpdate}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="submitted">Soumis</SelectItem>
                  <SelectItem value="processing">En cours</SelectItem>
                  <SelectItem value="approved">Approuvé</SelectItem>
                  <SelectItem value="rejected">Refusé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {statusToUpdate === 'approved' && (
              <div>
                <Label htmlFor="approval">N° d'Approbation</Label>
                <Input
                  id="approval"
                  value={approvalNumber}
                  onChange={(e) => setApprovalNumber(e.target.value)}
                  placeholder="Ex: MG2024-123456"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Laissez vide pour générer automatiquement
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStatusDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleStatusUpdate} disabled={!statusToUpdate}>
              Mettre à jour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
