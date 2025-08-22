import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Plus,
  Search,
  Calendar,
  Clock,
  User,
  FileText,
  Stethoscope,
  Edit,
  Save,
  X,
  Printer,
  ChevronRight,
  Activity,
  AlertCircle,
  CheckCircle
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
import { generatePrescriptionPDF, downloadPDF } from '@/lib/pdf-generator';
import { emitConsultationCompleted } from '@/lib/record-events';
import type { Consultation, Patient, Prescription, Exam } from '@shared/api';

export default function Consultations() {
  const { user, token } = useAuth();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewConsultationDialog, setShowNewConsultationDialog] = useState(false);
  const [showConsultationDetails, setShowConsultationDetails] = useState(false);
  const [isCreatingConsultation, setIsCreatingConsultation] = useState(false);

  // New consultation form state
  const [newConsultation, setNewConsultation] = useState({
    patientId: '',
    date: '',
    time: '',
    medicalNotes: '',
    status: 'scheduled' as const
  });

  // Prescription state
  const [prescription, setPrescription] = useState({
    rightEye: { sphere: 0, cylinder: 0, axis: 0, addition: 0 },
    leftEye: { sphere: 0, cylinder: 0, axis: 0, addition: 0 },
    frameType: '',
    lensType: '',
    specialNotes: ''
  });

  // Exams state
  const [exams, setExams] = useState<Exam[]>([]);
  const [newExam, setNewExam] = useState({
    type: '',
    description: '',
    cost: ''
  });

  // Loading states
  const [isSavingPrescription, setIsSavingPrescription] = useState(false);
  const [prescriptionSaved, setPrescriptionSaved] = useState(false);
  const [prescriptionErrors, setPrescriptionErrors] = useState<string[]>([]);
  const [isAddingExam, setIsAddingExam] = useState(false);

  useEffect(() => {
    fetchConsultations();
    fetchPatients();
  }, []);

  // Fetch exams when consultation is selected
  useEffect(() => {
    if (selectedConsultation?.id) {
      fetchExamsForConsultation(selectedConsultation.id);
    }
  }, [selectedConsultation?.id]);

  const fetchConsultations = async () => {
    try {
      // Mock data for development
      const mockConsultations: Consultation[] = [
        {
          id: '1',
          patientId: '1',
          doctorId: user?.id || '3',
          date: new Date('2024-01-25T09:30:00'),
          medicalNotes: 'Examen de routine. Vision légèrement dégradée pour la lecture. Prescription de verres progressifs recommandée.',
          status: 'completed',
          createdAt: new Date('2024-01-25'),
          updatedAt: new Date('2024-01-25'),
        },
        {
          id: '2',
          patientId: '2',
          doctorId: user?.id || '3',
          date: new Date('2024-01-25T14:00:00'),
          medicalNotes: 'Première consultation. Myopie légère détectée. Examen de fond d\'œil à prévoir.',
          status: 'scheduled',
          createdAt: new Date('2024-01-24'),
          updatedAt: new Date('2024-01-24'),
        },
        {
          id: '3',
          patientId: '3',
          doctorId: user?.id || '3',
          date: new Date('2024-01-25T16:30:00'),
          medicalNotes: '',
          status: 'scheduled',
          createdAt: new Date('2024-01-24'),
          updatedAt: new Date('2024-01-24'),
        }
      ];
      setConsultations(mockConsultations);
    } catch (error) {
      console.error('Error fetching consultations:', error);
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

  const fetchExamsForConsultation = async (consultationId: string) => {
    try {
      const response = await fetch(`/api/exams/consultation/${consultationId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setExams(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching exams:', error);
    }
  };

  const handleAddExam = async () => {
    // Validation des champs
    if (!selectedConsultation?.id) {
      alert('Aucune consultation sélectionnée');
      return;
    }

    if (!newExam.type || !newExam.description || !newExam.cost) {
      alert('Veuillez remplir tous les champs obligatoires (Type, Description, Coût)');
      return;
    }

    const cost = parseFloat(newExam.cost);
    if (isNaN(cost) || cost <= 0) {
      alert('Veuillez entrer un coût valide supérieur à 0');
      return;
    }

    try {
      setIsAddingExam(true);

      console.log('🔍 Création d\'un nouvel examen:', {
        consultationId: selectedConsultation.id,
        type: newExam.type,
        description: newExam.description,
        cost: cost
      });

      const response = await fetch('/api/exams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          consultationId: selectedConsultation.id,
          type: newExam.type,
          description: newExam.description,
          cost: cost
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Add to local state - the API returns the created exam with full details
        const newExamData = {
          ...data.data,
          // Ensure we have the proper structure
          cost: data.data.cost || cost,
          status: data.data.status || 'ORDERED',
          createdAt: data.data.createdAt || new Date().toISOString()
        };

        setExams(prevExams => [newExamData, ...prevExams]);

        // Reset form
        setNewExam({ type: '', description: '', cost: '' });

        alert(`✅ Examen "${newExam.type}" ajouté avec succès !\\nCoût: ${cost.toLocaleString('fr-FR')} FCFA`);
      } else {
        console.error('Error response:', data);
        alert(data.error || `❌ Erreur lors de l'ajout de l'examen: ${response.status}`);
      }
    } catch (error) {
      console.error('Error adding exam:', error);
      alert('❌ Erreur de connexion lors de l\'ajout de l\'examen');
    } finally {
      setIsAddingExam(false);
    }
  };

  const getPatientName = (patientId: string): string => {
    const patient = patients.find(p => p.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient inconnu';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      scheduled: { label: 'Programmée', variant: 'secondary' as const },
      in_progress: { label: 'En cours', variant: 'default' as const },
      completed: { label: 'Terminée', variant: 'outline' as const }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.scheduled;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const filteredConsultations = consultations.filter(consultation => {
    const patientName = getPatientName(consultation.patientId).toLowerCase();
    return patientName.includes(searchTerm.toLowerCase()) ||
           consultation.medicalNotes.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const resetConsultationForm = () => {
    const today = new Date().toISOString().split('T')[0];
    setNewConsultation({
      patientId: '',
      date: today,
      time: '',
      medicalNotes: '',
      status: 'scheduled'
    });
  };

  const handleCreateConsultation = async () => {
    try {
      setIsCreatingConsultation(true);

      // Validate required fields
      if (!newConsultation.patientId || !newConsultation.date || !newConsultation.time) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Combine date and time
      const consultationDateTime = new Date(`${newConsultation.date}T${newConsultation.time}`);

      // Check if date is in the past
      if (consultationDateTime < new Date()) {
        alert('La date et l\'heure de consultation ne peuvent pas être dans le passé');
        return;
      }

      // Check for scheduling conflicts (within 30 minutes)
      const conflictingConsultation = consultations.find(c => {
        const existingDate = new Date(c.date);
        const timeDifference = Math.abs(existingDate.getTime() - consultationDateTime.getTime());
        const thirtyMinutes = 30 * 60 * 1000; // 30 minutes in milliseconds
        return timeDifference < thirtyMinutes && c.status !== 'completed';
      });

      if (conflictingConsultation) {
        const conflictTime = new Date(conflictingConsultation.date).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        });
        const conflictPatient = getPatientName(conflictingConsultation.patientId);
        if (!confirm(`Attention: Il y a déjà une consultation prévue à ${conflictTime} avec ${conflictPatient}. Voulez-vous tout de même programmer cette consultation ?`)) {
          return;
        }
      }

      // Create new consultation object
      const newConsultationObj: Consultation = {
        id: Date.now().toString(),
        patientId: newConsultation.patientId,
        doctorId: user?.id || '3',
        date: consultationDateTime,
        medicalNotes: newConsultation.medicalNotes,
        status: 'scheduled',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // In a real app, this would make an API call
      // const response = await fetch('/api/consultations', {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${token}`,
      //   },
      //   body: JSON.stringify(newConsultationObj),
      // });

      // For now, add to local state
      setConsultations(prevConsultations => [newConsultationObj, ...prevConsultations]);

      // Emit event for dashboard update
      const selectedPatientObj = patients.find(p => p.id === newConsultation.patientId);
      if (selectedPatientObj) {
        emitConsultationCompleted({
          id: newConsultationObj.id,
          patientId: newConsultationObj.patientId,
          patientName: `${selectedPatientObj.firstName} ${selectedPatientObj.lastName}`,
          diagnosis: newConsultation.diagnosis
        });
      }

      // Reset form and close dialog
      resetConsultationForm();
      setShowNewConsultationDialog(false);

      alert('Consultation programmée avec succès !');

    } catch (error) {
      console.error('Error creating consultation:', error);
      alert('Erreur lors de la création de la consultation. Veuillez réessayer.');
    } finally {
      setIsCreatingConsultation(false);
    }
  };

  const startConsultation = (consultation: Consultation) => {
    setSelectedConsultation(consultation);
    setSelectedPatient(patients.find(p => p.id === consultation.patientId) || null);

    // Load existing prescription if available
    if (consultation.prescription) {
      setPrescription({
        rightEye: consultation.prescription.rightEye,
        leftEye: consultation.prescription.leftEye,
        frameType: consultation.prescription.frameType || '',
        lensType: consultation.prescription.lensType || '',
        specialNotes: consultation.prescription.specialNotes || ''
      });
      setPrescriptionSaved(true);
    } else {
      // Reset prescription form for new consultation
      setPrescription({
        rightEye: { sphere: 0, cylinder: 0, axis: 0, addition: 0 },
        leftEye: { sphere: 0, cylinder: 0, axis: 0, addition: 0 },
        frameType: '',
        lensType: '',
        specialNotes: ''
      });
      setPrescriptionSaved(false);
    }

    setShowConsultationDetails(true);
  };

  const generatePrescriptionPDFHandler = () => {
    if (selectedPatient && prescription && user) {
      const prescriptionData: Prescription = {
        id: Date.now().toString(),
        consultationId: selectedConsultation?.id || '',
        rightEye: prescription.rightEye,
        leftEye: prescription.leftEye,
        frameType: prescription.frameType,
        lensType: prescription.lensType,
        specialNotes: prescription.specialNotes,
        createdAt: new Date(),
      };

      const pdfData = generatePrescriptionPDF(
        selectedPatient,
        prescriptionData,
        `${user.firstName} ${user.lastName}`
      );

      const filename = `prescription-${selectedPatient.lastName}-${new Date().toISOString().split('T')[0]}.pdf`;
      downloadPDF(pdfData, filename);
    }
  };

  const validatePrescription = (): boolean => {
    const errors: string[] = [];

    // Check if any values are set
    const hasRightEyeData = prescription.rightEye.sphere !== 0 ||
                           prescription.rightEye.cylinder !== 0 ||
                           prescription.rightEye.axis !== 0 ||
                           prescription.rightEye.addition !== 0;

    const hasLeftEyeData = prescription.leftEye.sphere !== 0 ||
                          prescription.leftEye.cylinder !== 0 ||
                          prescription.leftEye.axis !== 0 ||
                          prescription.leftEye.addition !== 0;

    if (!hasRightEyeData && !hasLeftEyeData) {
      errors.push('Veuillez renseigner au moins une correction pour un œil');
    }

    // Validate axis values (0-180)
    if (prescription.rightEye.axis < 0 || prescription.rightEye.axis > 180) {
      errors.push('L\'axe de l\'œil droit doit être compris entre 0 et 180 degrés');
    }

    if (prescription.leftEye.axis < 0 || prescription.leftEye.axis > 180) {
      errors.push('L\'axe de l\'œil gauche doit être compris entre 0 et 180 degrés');
    }

    // Validate sphere and cylinder ranges (typical ranges)
    if (prescription.rightEye.sphere < -30 || prescription.rightEye.sphere > 30) {
      errors.push('La sphère de l\'œil droit doit être comprise entre -30 et +30');
    }

    if (prescription.leftEye.sphere < -30 || prescription.leftEye.sphere > 30) {
      errors.push('La sphère de l\'œil gauche doit être comprise entre -30 et +30');
    }

    if (prescription.rightEye.cylinder < -10 || prescription.rightEye.cylinder > 0) {
      errors.push('Le cylindre de l\'œil droit doit être compris entre -10 et 0');
    }

    if (prescription.leftEye.cylinder < -10 || prescription.leftEye.cylinder > 0) {
      errors.push('Le cylindre de l\'œil gauche doit être compris entre -10 et 0');
    }

    setPrescriptionErrors(errors);

    if (errors.length > 0) {
      alert(errors.join('\\n'));
      return false;
    }

    return true;
  };

  const handleSavePrescription = async () => {
    if (!selectedConsultation || !selectedPatient) {
      alert('Erreur: Consultation ou patient manquant');
      return;
    }

    // Clear previous errors
    setPrescriptionErrors([]);

    if (!validatePrescription()) {
      return;
    }

    try {
      setIsSavingPrescription(true);

      const prescriptionData: Prescription = {
        id: Date.now().toString(),
        consultationId: selectedConsultation.id,
        rightEye: prescription.rightEye,
        leftEye: prescription.leftEye,
        frameType: prescription.frameType,
        lensType: prescription.lensType,
        specialNotes: prescription.specialNotes,
        createdAt: new Date(),
      };

      // In a real app, this would make an API call
      // const response = await fetch(`/api/consultations/${selectedConsultation.id}/prescription`, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${token}`,
      //   },
      //   body: JSON.stringify(prescriptionData),
      // });
      //
      // if (!response.ok) {
      //   throw new Error('Erreur lors de la sauvegarde');
      // }

      // For development, simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Update the consultation with the prescription
      const updatedConsultation = {
        ...selectedConsultation,
        prescription: prescriptionData,
        updatedAt: new Date()
      };

      setSelectedConsultation(updatedConsultation);

      // Update consultations list
      setConsultations(prevConsultations =>
        prevConsultations.map(c =>
          c.id === selectedConsultation.id ? updatedConsultation : c
        )
      );

      setPrescriptionSaved(true);

      // Show success message temporarily
      alert('Prescription sauvegardée avec succès !');

      // Reset success indicator after 3 seconds
      setTimeout(() => setPrescriptionSaved(false), 3000);

    } catch (error) {
      console.error('Error saving prescription:', error);
      alert('Erreur lors de la sauvegarde de la prescription. Veuillez réessayer.');
    } finally {
      setIsSavingPrescription(false);
    }
  };

  const updatePrescription = (updates: Partial<typeof prescription>) => {
    setPrescription({ ...prescription, ...updates });
    // Clear errors when user starts editing
    if (prescriptionErrors.length > 0) {
      setPrescriptionErrors([]);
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
                  <p className="text-xs text-slate-500">Consultations Médicales</p>
                </div>
              </div>
            </div>
            
            <Button onClick={() => {
              resetConsultationForm();
              setShowNewConsultationDialog(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Consultation
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Rechercher par patient ou notes médicales..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Aujourd'hui</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {consultations.filter(c => 
                      new Date(c.date).toDateString() === new Date().toDateString()
                    ).length}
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
                    {consultations.filter(c => c.status === 'scheduled').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Activity className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">En cours</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {consultations.filter(c => c.status === 'in_progress').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Stethoscope className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Terminées</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {consultations.filter(c => c.status === 'completed').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Today's Consultations */}
        {consultations.filter(c =>
          new Date(c.date).toDateString() === new Date().toDateString()
        ).length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Planning d'aujourd'hui ({consultations.filter(c =>
                  new Date(c.date).toDateString() === new Date().toDateString()
                ).length} consultations)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {consultations
                  .filter(c => new Date(c.date).toDateString() === new Date().toDateString())
                  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                  .map((consultation) => (
                    <div key={consultation.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{getPatientName(consultation.patientId)}</span>
                            {consultation.prescription && (
                              <CheckCircle className="h-3 w-3 text-green-600" title="Prescription disponible" />
                            )}
                          </div>
                          <span className="text-sm text-slate-600">
                            {new Date(consultation.date).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {getStatusBadge(consultation.status)}
                        <Button
                          size="sm"
                          onClick={() => startConsultation(consultation)}
                        >
                          {consultation.status === 'completed' ? 'Voir' : 'Commencer'}
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Consultations Table */}
        <Card>
          <CardHeader>
            <CardTitle>Consultations Programmées</CardTitle>
            <CardDescription>
              Gérez les consultations médicales et créez les prescriptions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date & Heure</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredConsultations.map((consultation) => (
                  <TableRow key={consultation.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-slate-400" />
                        <span className="font-medium">
                          {getPatientName(consultation.patientId)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <Calendar className="h-3 w-3 mr-1" />
                          {new Date(consultation.date).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center text-sm text-slate-600">
                          <Clock className="h-3 w-3 mr-1" />
                          {new Date(consultation.date).toLocaleTimeString('fr-FR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(consultation.status)}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs truncate text-sm text-slate-600">
                        {consultation.medicalNotes || 'Aucune note'}
                        {consultation.prescription && (
                          <div className="flex items-center mt-1">
                            <CheckCircle className="h-3 w-3 text-green-600 mr-1" />
                            <span className="text-xs text-green-600">Prescription</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        size="sm" 
                        onClick={() => startConsultation(consultation)}
                        className="mr-2"
                      >
                        {consultation.status === 'completed' ? (
                          <>
                            <FileText className="h-4 w-4 mr-1" />
                            Voir
                          </>
                        ) : (
                          <>
                            <Stethoscope className="h-4 w-4 mr-1" />
                            Consulter
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredConsultations.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Aucune consultation trouvée</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* New Consultation Dialog */}
      <Dialog open={showNewConsultationDialog} onOpenChange={(open) => {
        if (!open) resetConsultationForm();
        setShowNewConsultationDialog(open);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouvelle Consultation</DialogTitle>
            <DialogDescription>
              Programmer une consultation m��dicale pour un patient. Les champs marqués d'un * sont obligatoires.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="patient">Patient *</Label>
              <Select
                value={newConsultation.patientId}
                onValueChange={(value) => setNewConsultation({...newConsultation, patientId: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.length === 0 ? (
                    <SelectItem value="" disabled>
                      Aucun patient trouvé
                    </SelectItem>
                  ) : (
                    patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.firstName} {patient.lastName} - {patient.city} - {patient.phone}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={newConsultation.date}
                onChange={(e) => setNewConsultation({...newConsultation, date: e.target.value})}
              />
            </div>
            
            <div>
              <Label htmlFor="time">Heure *</Label>
              <div className="space-y-2">
                <Input
                  id="time"
                  type="time"
                  value={newConsultation.time}
                  onChange={(e) => setNewConsultation({...newConsultation, time: e.target.value})}
                />
                <div className="flex flex-wrap gap-2">
                  {['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'].map((time) => (
                    <Button
                      key={time}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      onClick={() => setNewConsultation({...newConsultation, time})}
                    >
                      {time}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="col-span-2">
              <Label htmlFor="notes">Notes préliminaires</Label>
              <Textarea
                id="notes"
                value={newConsultation.medicalNotes}
                onChange={(e) => setNewConsultation({...newConsultation, medicalNotes: e.target.value})}
                placeholder="Notes ou observations préliminaires..."
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              resetConsultationForm();
              setShowNewConsultationDialog(false);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleCreateConsultation}
              disabled={!newConsultation.patientId || !newConsultation.date || !newConsultation.time || isCreatingConsultation}
            >
              {isCreatingConsultation ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <Calendar className="h-4 w-4 mr-2" />
                  Programmer la consultation
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Consultation Details Dialog */}
      <Dialog open={showConsultationDetails} onOpenChange={(open) => {
        if (!open) {
          setPrescriptionSaved(false);
          setPrescriptionErrors([]);
        }
        setShowConsultationDetails(open);
      }}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Consultation - {selectedPatient?.firstName} {selectedPatient?.lastName}
            </DialogTitle>
            <DialogDescription>
              {new Date(selectedConsultation?.date || '').toLocaleDateString('fr-FR')} à{' '}
              {new Date(selectedConsultation?.date || '').toLocaleTimeString('fr-FR', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </DialogDescription>
          </DialogHeader>

          {selectedConsultation && selectedPatient && (
            <Tabs defaultValue="consultation" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="consultation">Consultation</TabsTrigger>
                <TabsTrigger value="prescription">Prescription</TabsTrigger>
                <TabsTrigger value="exams">Examens</TabsTrigger>
              </TabsList>

              {/* Consultation Tab */}
              <TabsContent value="consultation" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Notes Médicales</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      value={selectedConsultation.medicalNotes}
                      onChange={(e) => {
                        setSelectedConsultation({
                          ...selectedConsultation,
                          medicalNotes: e.target.value
                        });
                      }}
                      placeholder="Renseignez les observations, symptômes, diagnostics..."
                      rows={6}
                      className="mb-4"
                    />
                    <div className="flex space-x-2">
                      <Button size="sm">
                        <Save className="h-4 w-4 mr-1" />
                        Sauvegarder
                      </Button>
                      {selectedConsultation.status !== 'completed' && (
                        <Button size="sm" variant="outline">
                          Terminer la consultation
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Prescription Tab */}
              <TabsContent value="prescription" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Prescription Optique</CardTitle>
                    <CardDescription>
                      Renseignez les corrections pour chaque œil
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {prescriptionErrors.length > 0 && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center mb-2">
                          <AlertCircle className="h-4 w-4 text-red-600 mr-2" />
                          <span className="text-sm font-medium text-red-800">Erreurs de validation :</span>
                        </div>
                        <ul className="text-sm text-red-700 space-y-1">
                          {prescriptionErrors.map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-6">
                      {/* Right Eye */}
                      <div>
                        <h4 className="font-semibold mb-3">Œil Droit (OD)</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label>Sphère</Label>
                            <Input
                              type="number"
                              step="0.25"
                              value={prescription.rightEye.sphere}
                              onChange={(e) => updatePrescription({
                                rightEye: { ...prescription.rightEye, sphere: parseFloat(e.target.value) || 0 }
                              })}
                            />
                          </div>
                          <div>
                            <Label>Cylindre</Label>
                            <Input
                              type="number"
                              step="0.25"
                              value={prescription.rightEye.cylinder}
                              onChange={(e) => updatePrescription({
                                rightEye: { ...prescription.rightEye, cylinder: parseFloat(e.target.value) || 0 }
                              })}
                            />
                          </div>
                          <div>
                            <Label>Axe</Label>
                            <Input
                              type="number"
                              min="0"
                              max="180"
                              value={prescription.rightEye.axis}
                              onChange={(e) => setPrescription({
                                ...prescription,
                                rightEye: { ...prescription.rightEye, axis: parseInt(e.target.value) || 0 }
                              })}
                            />
                          </div>
                          <div>
                            <Label>Addition</Label>
                            <Input
                              type="number"
                              step="0.25"
                              value={prescription.rightEye.addition}
                              onChange={(e) => setPrescription({
                                ...prescription,
                                rightEye: { ...prescription.rightEye, addition: parseFloat(e.target.value) || 0 }
                              })}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Left Eye */}
                      <div>
                        <h4 className="font-semibold mb-3">Œil Gauche (OG)</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label>Sphère</Label>
                            <Input
                              type="number"
                              step="0.25"
                              value={prescription.leftEye.sphere}
                              onChange={(e) => setPrescription({
                                ...prescription,
                                leftEye: { ...prescription.leftEye, sphere: parseFloat(e.target.value) || 0 }
                              })}
                            />
                          </div>
                          <div>
                            <Label>Cylindre</Label>
                            <Input
                              type="number"
                              step="0.25"
                              value={prescription.leftEye.cylinder}
                              onChange={(e) => setPrescription({
                                ...prescription,
                                leftEye: { ...prescription.leftEye, cylinder: parseFloat(e.target.value) || 0 }
                              })}
                            />
                          </div>
                          <div>
                            <Label>Axe</Label>
                            <Input
                              type="number"
                              min="0"
                              max="180"
                              value={prescription.leftEye.axis}
                              onChange={(e) => setPrescription({
                                ...prescription,
                                leftEye: { ...prescription.leftEye, axis: parseInt(e.target.value) || 0 }
                              })}
                            />
                          </div>
                          <div>
                            <Label>Addition</Label>
                            <Input
                              type="number"
                              step="0.25"
                              value={prescription.leftEye.addition}
                              onChange={(e) => setPrescription({
                                ...prescription,
                                leftEye: { ...prescription.leftEye, addition: parseFloat(e.target.value) || 0 }
                              })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div>
                        <Label>Type de monture</Label>
                        <Select
                          value={prescription.frameType}
                          onValueChange={(value) => updatePrescription({ frameType: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unifocal">Unifocal</SelectItem>
                            <SelectItem value="bifocal">Bifocal</SelectItem>
                            <SelectItem value="progressif">Progressif</SelectItem>
                            <SelectItem value="lecture">Lecture</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Type de verres</Label>
                        <Select
                          value={prescription.lensType}
                          onValueChange={(value) => updatePrescription({ lensType: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">Standard</SelectItem>
                            <SelectItem value="anti-reflet">Anti-reflet</SelectItem>
                            <SelectItem value="anti-rayures">Anti-rayures</SelectItem>
                            <SelectItem value="photochromique">Photochromique</SelectItem>
                            <SelectItem value="polarisant">Polarisant</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="mt-4">
                      <Label>Notes spéciales</Label>
                      <Textarea
                        value={prescription.specialNotes}
                        onChange={(e) => updatePrescription({ specialNotes: e.target.value })}
                        placeholder="Recommandations particulières..."
                        rows={3}
                      />
                    </div>

                    <div className="flex space-x-2 mt-6">
                      <Button
                        size="sm"
                        onClick={handleSavePrescription}
                        disabled={isSavingPrescription}
                        className={prescriptionSaved ? 'bg-green-600 hover:bg-green-700' : ''}
                      >
                        {isSavingPrescription ? (
                          <>
                            <Clock className="h-4 w-4 mr-1 animate-spin" />
                            Sauvegarde...
                          </>
                        ) : prescriptionSaved ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Sauvegardé
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-1" />
                            Sauvegarder
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={generatePrescriptionPDFHandler}
                        disabled={!selectedConsultation?.prescription && !prescriptionSaved}
                      >
                        <Printer className="h-4 w-4 mr-1" />
                        Imprimer PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Exams Tab */}
              <TabsContent value="exams" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Examens Complémentaires</CardTitle>
                    <CardDescription>
                      Prescrire des examens supplémentaires si nécessaire
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div>
                        <Label>Type d'examen</Label>
                        <Select 
                          value={newExam.type} 
                          onValueChange={(value) => setNewExam({...newExam, type: value})}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="fond-oeil">Fond d'œil</SelectItem>
                            <SelectItem value="champ-visuel">Champ visuel</SelectItem>
                            <SelectItem value="tonometrie">Tonom��trie</SelectItem>
                            <SelectItem value="oct">OCT</SelectItem>
                            <SelectItem value="angiographie">Angiographie</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="exam-cost">Coût (FCFA) *</Label>
                        <Input
                          id="exam-cost"
                          type="number"
                          min="0"
                          step="100"
                          value={newExam.cost}
                          onChange={(e) => setNewExam({...newExam, cost: e.target.value})}
                          placeholder="Ex: 25000"
                          className={!newExam.cost ? 'border-red-300' : ''}
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          Montant en francs CFA
                        </p>
                      </div>
                      <div className="flex items-end">
                        <Button
                          size="sm"
                          className="w-full"
                          onClick={handleAddExam}
                          disabled={isAddingExam || !newExam.type || !newExam.description || !newExam.cost}
                        >
                          {isAddingExam ? (
                            <Clock className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <Plus className="h-4 w-4 mr-1" />
                          )}
                          {isAddingExam ? 'Ajout...' : 'Ajouter Examen'}
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="exam-description">Description *</Label>
                      <Textarea
                        id="exam-description"
                        value={newExam.description}
                        onChange={(e) => setNewExam({...newExam, description: e.target.value})}
                        placeholder="Raison de l'examen, instructions particulières, urgence..."
                        rows={3}
                        className={!newExam.description ? 'border-red-300' : ''}
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Décrivez le motif et les instructions pour cet examen
                      </p>
                    </div>

                    <div className="mt-6">
                      <h4 className="font-semibold mb-3">Examens prescrits</h4>
                      {exams.length > 0 ? (
                        <div className="space-y-2">
                          {exams.map((exam, index) => (
                            <div key={exam.id || index} className="flex items-center justify-between p-3 border rounded-lg bg-slate-50">
                              <div className="flex-1">
                                <p className="font-medium text-slate-900">{exam.type}</p>
                                <p className="text-sm text-slate-600 mt-1">{exam.description}</p>
                                <p className="text-xs text-slate-500 mt-1">Ajouté le {new Date(exam.createdAt).toLocaleDateString('fr-FR')}</p>
                              </div>
                              <div className="text-right ml-4">
                                <p className="font-medium text-slate-900">{(exam.cost || 0).toLocaleString('fr-FR')} FCFA</p>
                                <Badge variant={exam.status === 'ORDERED' ? 'outline' : exam.status === 'COMPLETED' ? 'default' : 'secondary'} className="mt-1">
                                  {exam.status === 'ORDERED' ? 'Prescrit' : exam.status === 'COMPLETED' ? 'Effectué' : exam.status === 'PAID' ? 'Payé' : exam.status}
                                </Badge>
                              </div>
                            </div>
                          ))}
                          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800">
                              <strong>💰 Total des examens:</strong> {exams.reduce((total, exam) => total + (exam.cost || 0), 0).toLocaleString('fr-FR')} FCFA
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-lg">
                          <Stethoscope className="mx-auto h-12 w-12 text-slate-400" />
                          <h3 className="mt-2 text-sm font-medium text-slate-900">Aucun examen prescrit</h3>
                          <p className="mt-1 text-sm text-slate-500">
                            Utilisez le formulaire ci-dessus pour ajouter des examens complémentaires
                          </p>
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
    </div>
  );
}
