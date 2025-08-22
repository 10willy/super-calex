import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ApiTest from '@/components/ApiTest';
import ExcelImportModal from '@/components/ExcelImportModal';
import ExcelExportButton from '@/components/ExcelExportButton';
import { emitPatientCreated } from '@/lib/record-events';
import { safeFetch } from '@/lib/error-handling';
import {
  ArrowLeft,
  Eye,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Phone,
  Mail,
  User,
  Calendar,
  MapPin,
  Shield,
  Edit,
  Trash2,
  FileText,
  History,
  Upload,
  Download,
  UserCheck,
  AlertCircle,
  Clock,
  Building,
  CreditCard,
  Stethoscope,
  Package,
  QrCode,
  Printer,
  Send,
  Star,
  Heart,
  Activity,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/auth';
import { PatientCreationModal } from '@/components/ActionModals';
import { useActionManager } from '@/lib/actions';
import type { Patient } from '@shared/api';

export default function Patients() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const actionManager = useActionManager();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showExcelImportModal, setShowExcelImportModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterInsured, setFilterInsured] = useState<string>('all');
  const [showNewPatientDialog, setShowNewPatientDialog] = useState(false);
  const [showPatientDetails, setShowPatientDetails] = useState(false);
  const [showEditPatientDialog, setShowEditPatientDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showAppointmentDialog, setShowAppointmentDialog] = useState(false);
  const [showMedicalHistoryDialog, setShowMedicalHistoryDialog] = useState(false);
  const [showQuickActionsDialog, setShowQuickActionsDialog] = useState(false);
  const [showPatientCardDialog, setShowPatientCardDialog] = useState(false);

  // États de chargement pour les boutons
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [isAddingRecord, setIsAddingRecord] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [isSendingReminder, setIsSendingReminder] = useState(false);

  // New patient handled via PatientCreationModal

  // Edit patient state
  const [editPatient, setEditPatient] = useState<any>(null);

  // Import state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importProgress, setImportProgress] = useState(0);

  // Appointment state
  const [newAppointment, setNewAppointment] = useState({
    patientId: '',
    date: '',
    time: '',
    type: '',
    notes: ''
  });

  // Medical history state
  const [medicalHistory, setMedicalHistory] = useState<any[]>([]);
  const [newMedicalRecord, setNewMedicalRecord] = useState({
    date: '',
    type: '',
    description: '',
    doctor: '',
    treatment: '',
    notes: ''
  });

  useEffect(() => {
    if (token && user) {
      fetchPatients();
    }
  }, [token, user]);

  // Auto-open creation modal when navigating to /patients/new
  useEffect(() => {
    if (location.pathname.endsWith('/patients/new')) {
      setShowNewPatientDialog(true);
    }
  }, [location.pathname]);

  const fetchPatients = async () => {
    try {
      // Check if user is authenticated and has valid token
      if (!token) {
        console.error('No authentication token available');
        setIsLoading(false);
        return;
      }

      console.log('🔄 Fetching patients with token:', token.substring(0, 20) + '...');

      const response = await safeFetch('/api/patients', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

      if (response.status === 401) {
        // Token expired or invalid - logout user
        console.error('Authentication failed - redirecting to login');
        logout();
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Response error text:', errorText);
        throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
      }

      const data = await response.json();
      console.log('📊 Received data:', data);

      if (data.success) {
        setPatients(data.data || []);
        console.log('✅ Patients loaded successfully:', data.data?.length || 0);
      } else {
        console.error('Failed to fetch patients:', data.error);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);

      // More detailed error information
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('🌐 Network error - API server might be down or unreachable');
        console.error('🔍 Check if backend server is running on correct port');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Creation handled by PatientCreationModal

  const updatePatient = async () => {
    if (!editPatient) {
      alert('Aucun patient sélectionné pour la modification');
      return;
    }

    setIsUpdating(true);
    try {
      // Validation des champs requis
      if (!editPatient.firstName || !editPatient.lastName || !editPatient.phone || !editPatient.city) {
        alert('Veuillez remplir tous les champs obligatoires (Prénom, Nom, Téléphone, Ville)');
        return;
      }

      // Validation du format téléphone (simple)
      if (editPatient.phone.length < 9) {
        alert('Le numéro de téléphone doit contenir au moins 9 chiffres');
        return;
      }

      // Validation de l'âge si fourni
      if (editPatient.age && (editPatient.age < 0 || editPatient.age > 120)) {
        alert('L\'âge doit être compris entre 0 et 120 ans');
        return;
      }

      // Validation de l'email si fourni
      if (editPatient.email && !editPatient.email.includes('@')) {
        alert('L\'adresse email n\'est pas valide');
        return;
      }

      console.log('Updating patient:', editPatient);

      const response = await safeFetch(`/api/patients/${editPatient.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(editPatient),
      });

      const data = await response.json();

      if (data.success) {
        // Mettre à jour la liste locale des patients
        setPatients(patients.map(p => p.id === editPatient.id ? data.data : p));

        // Fermer le modal et réinitialiser
        setShowEditPatientDialog(false);
        setEditPatient(null);

        console.log('✅ Patient updated successfully:', data.data);
        alert(`Patient ${editPatient.firstName} ${editPatient.lastName} mis à jour avec succès !`);
      } else {
        console.error('❌ Error response:', data);
        alert('Erreur lors de la mise à jour du patient: ' + (data.error || 'Erreur inconnue'));
      }
    } catch (error) {
      console.error('Error updating patient:', error);
      alert('Erreur de connexion lors de la mise à jour du patient');
    } finally {
      setIsUpdating(false);
    }
  };

  const deletePatient = async (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) {
      alert('Patient non trouvé');
      return;
    }

    // Confirmation avec détails du patient
    const confirmMessage = `Êtes-vous sûr de vouloir supprimer définitivement le patient suivant ?\n\n` +
      `Nom: ${patient.firstName} ${patient.lastName}\n` +
      `Téléphone: ${patient.phone}\n` +
      `Ville: ${patient.city}\n\n` +
      `Cette action est irréversible et supprimera toutes les données associées (consultations, paiements, etc.).`;

    if (!confirm(confirmMessage)) return;

    try {
      console.log('Deleting patient:', patient.firstName, patient.lastName);

      const response = await safeFetch(`/api/patients/${patientId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        // Supprimer le patient de la liste locale
        setPatients(patients.filter(p => p.id !== patientId));

        console.log('✅ Patient deleted successfully');
        alert(`Patient ${patient.firstName} ${patient.lastName} supprimé avec succès`);

        // Fermer les modals si le patient supprimé était sélectionné
        if (selectedPatient?.id === patientId) {
          setSelectedPatient(null);
          setShowPatientDetails(false);
          setShowMedicalHistoryDialog(false);
        }
      } else {
        console.error('❌ Error response:', data);
        alert('Erreur lors de la suppression du patient: ' + (data.error || 'Erreur inconnue'));
      }
    } catch (error) {
      console.error('Error deleting patient:', error);
      alert('Erreur de connexion lors de la suppression du patient');
    }
  };

  const scheduleAppointment = async () => {
    setIsScheduling(true);
    try {
      // Validation des champs requis
      if (!newAppointment.patientId || !newAppointment.date || !newAppointment.time || !newAppointment.type) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Créer un objet rendez-vous complet
      const appointmentData = {
        patientId: newAppointment.patientId,
        date: `${newAppointment.date}T${newAppointment.time}:00.000Z`,
        type: newAppointment.type,
        notes: newAppointment.notes,
        status: 'SCHEDULED'
      };

      console.log('Scheduling appointment:', appointmentData);

      // Envoyer la requête à l'API
      const response = await safeFetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(appointmentData),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Rendez-vous créé avec succès:', data);

        // Réinitialiser le formulaire et fermer le modal
        setShowAppointmentDialog(false);
        setNewAppointment({
          patientId: '',
          date: '',
          time: '',
          type: '',
          notes: ''
        });

        alert('Rendez-vous programmé avec succès !');
      } else {
        console.error('❌ Erreur lors de la création du rendez-vous');
        alert('Erreur lors de la programmation du rendez-vous');
      }
    } catch (error) {
      console.error('Error scheduling appointment:', error);
      alert('Erreur de connexion lors de la programmation du rendez-vous');
    } finally {
      setIsScheduling(false);
    }
  };

  const addMedicalRecord = async () => {
    setIsAddingRecord(true);
    try {
      // Validation des champs requis
      if (!newMedicalRecord.date || !newMedicalRecord.type || !newMedicalRecord.description) {
        alert('Veuillez remplir tous les champs obligatoires (Date, Type, Description)');
        return;
      }

      if (!selectedPatient) {
        alert('Aucun patient sélectionné');
        return;
      }

      // Créer l'entrée médicale complète
      const medicalRecordData = {
        patientId: selectedPatient.id,
        date: newMedicalRecord.date,
        type: newMedicalRecord.type,
        description: newMedicalRecord.description,
        doctor: newMedicalRecord.doctor || user?.firstName + ' ' + user?.lastName,
        treatment: newMedicalRecord.treatment,
        notes: newMedicalRecord.notes
      };

      console.log('Creating medical record:', medicalRecordData);

      // Envoyer la requête à l'API
      const response = await safeFetch('/api/medical-records', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(medicalRecordData),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Entrée médicale créée avec succès:', data);

        // Ajouter l'entrée à l'historique local
        const record = {
          id: data.data?.id || Date.now().toString(),
          ...newMedicalRecord,
          doctor: medicalRecordData.doctor,
          createdAt: new Date()
        };

        setMedicalHistory([record, ...medicalHistory]);

        // Réinitialiser le formulaire
        setNewMedicalRecord({
          date: '',
          type: '',
          description: '',
          doctor: '',
          treatment: '',
          notes: ''
        });

        alert('Entrée médicale ajoutée avec succès !');
      } else {
        console.error('❌ Erreur lors de la création de l\'entrée médicale');
        alert('Erreur lors de l\'ajout de l\'entrée médicale');
      }
    } catch (error) {
      console.error('Error adding medical record:', error);
      alert('Erreur de connexion lors de l\'ajout de l\'entrée médicale');
    } finally {
      setIsAddingRecord(false);
    }
  };

  const importPatients = async () => {
    if (!importFile) {
      alert('Veuillez sélectionner un fichier à importer');
      return;
    }

    setIsImporting(true);
    try {
      setImportProgress(0);

      // Créer un FormData pour l'upload du fichier
      const formData = new FormData();
      formData.append('file', importFile);

      console.log('Importing patients from file:', importFile.name);

      // Envoyer le fichier à l'API d'import
      const response = await safeFetch('/api/patients/import', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      // Simuler le progrès d'import
      const progressInterval = setInterval(() => {
        setImportProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 15;
        });
      }, 300);

      if (response.ok) {
        const data = await response.json();
        clearInterval(progressInterval);
        setImportProgress(100);

        console.log('✅ Import réussi:', data);

        // Actualiser la liste des patients
        await fetchPatients();

        // Fermer le modal et réinitialiser
        setTimeout(() => {
          setShowImportDialog(false);
          setImportFile(null);
          setImportProgress(0);
          alert(`Import terminé avec succès ! ${data.imported || 0} patients importés.`);
        }, 500);
      } else {
        clearInterval(progressInterval);
        const errorData = await response.json();
        console.error('❌ Erreur lors de l\'import:', errorData);
        setImportProgress(0);
        alert('Erreur lors de l\'import des patients: ' + (errorData.error || 'Erreur inconnue'));
      }
    } catch (error) {
      console.error('Error importing patients:', error);
      setImportProgress(0);
      alert('Erreur de connexion lors de l\'import des patients');
    } finally {
      setIsImporting(false);
    }
  };

  const exportPatients = () => {
    // Mock export functionality
    const csvData = patients.map(p => ({
      Prénom: p.firstName,
      Nom: p.lastName,
      Téléphone: p.phone,
      Email: p.email || '',
      Ville: p.city,
      Quartier: p.neighborhood || '',
      Âge: p.age || '',
      Assuré: p.isInsured ? 'Oui' : 'Non',
      'Date création': new Date(p.createdAt).toLocaleDateString('fr-FR')
    }));

    const csvContent = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patients-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const generatePatientCard = async (patient: Patient) => {
    try {
      console.log('Generating patient card for:', patient.firstName, patient.lastName);

      // Envoyer la requête de génération de carte
      const response = await safeFetch('/api/patients/generate-card', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ patientId: patient.id }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Carte patient générée:', data);

        // Si une URL de téléchargement est fournie, l'ouvrir
        if (data.downloadUrl) {
          window.open(data.downloadUrl, '_blank');
        }

        alert(`Carte patient générée avec succès pour ${patient.firstName} ${patient.lastName} !`);
      } else {
        const errorData = await response.json();
        console.error('❌ Erreur lors de la génération de la carte:', errorData);
        alert('Erreur lors de la génération de la carte patient');
      }
    } catch (error) {
      console.error('Error generating patient card:', error);
      alert('Erreur de connexion lors de la génération de la carte patient');
    }
  };

  const sendPatientReminder = async (patient: Patient) => {
    try {
      console.log('Sending reminder to:', patient.firstName, patient.lastName);

      // Vérifier que le patient a un moyen de contact
      if (!patient.email && !patient.phone) {
        alert('Aucun moyen de contact disponible pour ce patient');
        return;
      }

      // Envoyer la requête de rappel
      const response = await safeFetch('/api/patients/send-reminder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          patientId: patient.id,
          method: patient.email ? 'email' : 'sms'
        }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Rappel envoyé:', data);
        alert(`Rappel envoyé avec succès à ${patient.firstName} ${patient.lastName} !`);
      } else {
        const errorData = await response.json();
        console.error('❌ Erreur lors de l\'envoi du rappel:', errorData);
        alert('Erreur lors de l\'envoi du rappel');
      }
    } catch (error) {
      console.error('Error sending patient reminder:', error);
      alert('Erreur de connexion lors de l\'envoi du rappel');
    }
  };

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = 
      patient.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phone.includes(searchTerm) ||
      patient.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      filterInsured === 'all' ||
      (filterInsured === 'insured' && patient.isInsured) ||
      (filterInsured === 'not_insured' && !patient.isInsured);
    
    return matchesSearch && matchesFilter;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show authentication required message if not authenticated
  if (!token || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.314 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Authentification requise</h2>
          <p className="text-gray-600 mb-4">
            Vous devez vous connecter pour accéder à la liste des patients.
          </p>
          <p className="text-sm text-gray-500">
            Veuillez vous connecter via la page de connexion.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <ApiTest />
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
                  <p className="text-xs text-slate-500">Gestion des Patients</p>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Button onClick={() => setShowNewPatientDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nouveau Patient
              </Button>

              <Button variant="outline" onClick={() => setShowExcelImportModal(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Importer Excel
              </Button>

              <ExcelExportButton variant="outline" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Actions rapides</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => setShowQuickActionsDialog(true)}>
                    <Activity className="mr-2 h-4 w-4" />
                    Actions en lot
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => actionManager.generatePatientReport()}>
                    <FileText className="mr-2 h-4 w-4" />
                    Générer un rapport
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => alert('Statistiques affichées')}>
                    <Activity className="mr-2 h-4 w-4" />
                    Voir les statistiques
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Advanced Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Rechercher par nom, téléphone, email ou ville..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterInsured} onValueChange={setFilterInsured}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Assurance" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les patients</SelectItem>
                <SelectItem value="insured">Assurés</SelectItem>
                <SelectItem value="not_insured">Non assurés</SelectItem>
              </SelectContent>
            </Select>
            <Select>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Ville" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les villes</SelectItem>
                <SelectItem value="douala">Douala</SelectItem>
                <SelectItem value="yaounde">Yaoundé</SelectItem>
                <SelectItem value="bafoussam">Bafoussam</SelectItem>
                <SelectItem value="bamenda">Bamenda</SelectItem>
              </SelectContent>
            </Select>
            <Select>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Âge" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les âges</SelectItem>
                <SelectItem value="0-18">0-18 ans</SelectItem>
                <SelectItem value="19-35">19-35 ans</SelectItem>
                <SelectItem value="36-50">36-50 ans</SelectItem>
                <SelectItem value="51-65">51-65 ans</SelectItem>
                <SelectItem value="65+">65+ ans</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setSearchTerm('')}>
              <UserCheck className="h-4 w-4 mr-1" />
              Tous les patients
            </Button>
            <Button variant="outline" size="sm" onClick={() => setFilterInsured('insured')}>
              <Shield className="h-4 w-4 mr-1" />
              Patients assurés
            </Button>
            <Button variant="outline" size="sm">
              <Calendar className="h-4 w-4 mr-1" />
              RDV aujourd'hui
            </Button>
            <Button variant="outline" size="sm">
              <AlertCircle className="h-4 w-4 mr-1" />
              Rappels en attente
            </Button>
            <Button variant="outline" size="sm">
              <Clock className="h-4 w-4 mr-1" />
              Nouveaux cette semaine
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <User className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Total Patients</p>
                  <p className="text-2xl font-bold text-slate-900">{patients.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Shield className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Assurés</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {patients.filter(p => p.isInsured).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Nouveaux ce mois</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {patients.filter(p => {
                      const createdDate = new Date(p.createdAt);
                      const now = new Date();
                      return createdDate.getMonth() === now.getMonth() && 
                             createdDate.getFullYear() === now.getFullYear();
                    }).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Consultations</p>
                  <p className="text-2xl font-bold text-slate-900">24</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Patients Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Patients</CardTitle>
            <CardDescription>
              Gérez tous vos patients et leur historique médical
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Localisation</TableHead>
                  <TableHead>Assurance</TableHead>
                  <TableHead>Âge</TableHead>
                  <TableHead>Inscrit le</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.map((patient) => (
                  <TableRow key={patient.id}>
                    <TableCell>
                      <div className="font-medium">
                        {patient.firstName} {patient.lastName}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <Phone className="h-3 w-3 mr-1" />
                          {patient.phone}
                        </div>
                        {patient.email && (
                          <div className="flex items-center text-sm text-slate-600">
                            <Mail className="h-3 w-3 mr-1" />
                            {patient.email}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm">
                        <MapPin className="h-3 w-3 mr-1" />
                        {patient.city}
                        {patient.neighborhood && `, ${patient.neighborhood}`}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={patient.isInsured ? "default" : "secondary"}>
                        {patient.isInsured ? "Assuré" : "Particulier"}
                      </Badge>
                    </TableCell>
                    <TableCell>{patient.age || "N/A"}</TableCell>
                    <TableCell>
                      {new Date(patient.createdAt).toLocaleDateString('fr-FR')}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedPatient(patient);
                              setShowPatientDetails(true);
                            }}
                          >
                            <FileText className="mr-2 h-4 w-4" />
                            Voir le dossier
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditPatient(patient);
                              setShowEditPatientDialog(true);
                            }}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setNewAppointment({...newAppointment, patientId: patient.id});
                              setShowAppointmentDialog(true);
                            }}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            Programmer RDV
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedPatient(patient);
                              setShowMedicalHistoryDialog(true);
                            }}
                          >
                            <Stethoscope className="mr-2 h-4 w-4" />
                            Historique médical
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => generatePatientCard(patient)}>
                            <QrCode className="mr-2 h-4 w-4" />
                            Carte patient
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => sendPatientReminder(patient)}>
                            <Send className="mr-2 h-4 w-4" />
                            Envoyer rappel
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <CreditCard className="mr-2 h-4 w-4" />
                            Voir paiements
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => deletePatient(patient.id)}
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
            
            {filteredPatients.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Aucun patient trouvé</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* New Patient Modal */}
      <PatientCreationModal
        isOpen={showNewPatientDialog}
        onClose={() => setShowNewPatientDialog(false)}
        onSuccess={(patient) => {
          setPatients([...patients, patient]);
          emitPatientCreated({
            id: patient.id,
            firstName: patient.firstName,
            lastName: patient.lastName,
            city: patient.city,
            phone: patient.phone
          });
        }}
      />

      {/* Patient Details Dialog */}
      <Dialog open={showPatientDetails} onOpenChange={setShowPatientDetails}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Dossier Patient - {selectedPatient?.firstName} {selectedPatient?.lastName}
            </DialogTitle>
            <DialogDescription>
              Informations complètes et historique médical
            </DialogDescription>
          </DialogHeader>
          
          {selectedPatient && (
            <Tabs defaultValue="info" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="info">Informations</TabsTrigger>
                <TabsTrigger value="consultations">Consultations</TabsTrigger>
                <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
                <TabsTrigger value="payments">Paiements</TabsTrigger>
                <TabsTrigger value="appointments">RDV</TabsTrigger>
              </TabsList>
              
              <TabsContent value="info" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Informations Personnelles</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div><strong>Nom:</strong> {selectedPatient.lastName}</div>
                      <div><strong>Prénom:</strong> {selectedPatient.firstName}</div>
                      <div><strong>Tél��phone:</strong> {selectedPatient.phone}</div>
                      <div><strong>Email:</strong> {selectedPatient.email || 'Non renseign��'}</div>
                      <div><strong>Âge:</strong> {selectedPatient.age || 'Non renseigné'}</div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Localisation</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div><strong>Ville:</strong> {selectedPatient.city}</div>
                      <div><strong>Quartier:</strong> {selectedPatient.neighborhood || 'Non renseigné'}</div>
                      <div><strong>Adresse:</strong> {selectedPatient.address || 'Non renseignée'}</div>
                      <div>
                        <strong>Assurance:</strong> 
                        <Badge variant={selectedPatient.isInsured ? "default" : "secondary"} className="ml-2">
                          {selectedPatient.isInsured ? "Assuré" : "Particulier"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="consultations">
                <Card>
                  <CardHeader>
                    <CardTitle>Historique des Consultations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-500">Aucune consultation enregistrée</p>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="prescriptions">
                <Card>
                  <CardHeader>
                    <CardTitle>Prescriptions Optiques</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-500">Aucune prescription enregistrée</p>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="payments">
                <Card>
                  <CardHeader>
                    <CardTitle>Historique des Paiements</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-500">Aucun paiement enregistré</p>
                    <div className="mt-4">
                      <Button
                        size="sm"
                        onClick={() => navigate(`/payments/new?patientId=${selectedPatient.id}`)}
                      >
                        <CreditCard className="h-4 w-4 mr-1" />
                        Nouveau paiement
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="appointments">
                <Card>
                  <CardHeader>
                    <CardTitle>Rendez-vous</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-500">Aucun rendez-vous programmé</p>
                    <div className="mt-4">
                      <Button
                        size="sm"
                        onClick={() => {
                          setNewAppointment({...newAppointment, patientId: selectedPatient.id});
                          setShowPatientDetails(false);
                          setShowAppointmentDialog(true);
                        }}
                      >
                        <Calendar className="h-4 w-4 mr-1" />
                        Programmer un RDV
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Patient Dialog */}
      <Dialog open={showEditPatientDialog} onOpenChange={setShowEditPatientDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Modifier le Patient</DialogTitle>
            <DialogDescription>
              Mettre à jour les informations du patient
            </DialogDescription>
          </DialogHeader>

          {editPatient && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="editFirstName">Prénom *</Label>
                <Input
                  id="editFirstName"
                  value={editPatient.firstName}
                  onChange={(e) => setEditPatient({...editPatient, firstName: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editLastName">Nom *</Label>
                <Input
                  id="editLastName"
                  value={editPatient.lastName}
                  onChange={(e) => setEditPatient({...editPatient, lastName: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editPhone">Téléphone *</Label>
                <Input
                  id="editPhone"
                  value={editPatient.phone}
                  onChange={(e) => setEditPatient({...editPatient, phone: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editEmail">Email</Label>
                <Input
                  id="editEmail"
                  type="email"
                  value={editPatient.email || ''}
                  onChange={(e) => setEditPatient({...editPatient, email: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editCity">Ville *</Label>
                <Select
                  value={editPatient.city}
                  onValueChange={(value) => setEditPatient({...editPatient, city: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une ville" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YAOUNDÉ">YAOUNDÉ</SelectItem>
                    <SelectItem value="DOUALA">DOUALA</SelectItem>
                    <SelectItem value="BAFOUSSAM">BAFOUSSAM</SelectItem>
                    <SelectItem value="KRIBI">KRIBI</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editAge">Âge</Label>
                <Input
                  id="editAge"
                  type="number"
                  value={editPatient.age || ''}
                  onChange={(e) => setEditPatient({...editPatient, age: parseInt(e.target.value)})}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditPatientDialog(false)}>
              Annuler
            </Button>
            <Button onClick={updatePatient} disabled={isUpdating}>
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sauvegarde...
                </>
              ) : (
                'Sauvegarder'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Patients Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Importer des Patients</DialogTitle>
            <DialogDescription>
              Importer une liste de patients depuis un fichier CSV
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="importFile">Fichier CSV</Label>
              <Input
                id="importFile"
                type="file"
                accept=".csv"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              />
            </div>

            {importProgress > 0 && (
              <div className="space-y-2">
                <Label>Progression de l'import</Label>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${importProgress}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-600">{importProgress}% terminé</p>
              </div>
            )}

            <div className="text-sm text-gray-600">
              <p>Format attendu: Prénom, Nom, Téléphone, Email, Ville, Quartier, Âge, Assuré</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)}>
              Annuler
            </Button>
            <Button onClick={importPatients} disabled={!importFile || isImporting}>
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importation...
                </>
              ) : (
                'Importer'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Appointment Dialog */}
      <Dialog open={showAppointmentDialog} onOpenChange={setShowAppointmentDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Programmer un Rendez-vous</DialogTitle>
            <DialogDescription>
              Planifier une consultation pour le patient
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="appointmentDate">Date</Label>
              <Input
                id="appointmentDate"
                type="date"
                value={newAppointment.date}
                onChange={(e) => setNewAppointment({...newAppointment, date: e.target.value})}
              />
            </div>

            <div>
              <Label htmlFor="appointmentTime">Heure</Label>
              <Input
                id="appointmentTime"
                type="time"
                value={newAppointment.time}
                onChange={(e) => setNewAppointment({...newAppointment, time: e.target.value})}
              />
            </div>

            <div>
              <Label htmlFor="appointmentType">Type de consultation</Label>
              <Select
                value={newAppointment.type}
                onValueChange={(value) => setNewAppointment({...newAppointment, type: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner le type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="routine">Consultation de routine</SelectItem>
                  <SelectItem value="emergency">Urgence</SelectItem>
                  <SelectItem value="followup">Suivi</SelectItem>
                  <SelectItem value="exam">Examen spécialisé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="appointmentNotes">Notes</Label>
              <Textarea
                id="appointmentNotes"
                value={newAppointment.notes}
                onChange={(e) => setNewAppointment({...newAppointment, notes: e.target.value})}
                placeholder="Notes pour le rendez-vous..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAppointmentDialog(false)}>
              Annuler
            </Button>
            <Button onClick={scheduleAppointment} disabled={isScheduling}>
              {isScheduling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Programmation...
                </>
              ) : (
                'Programmer'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Medical History Dialog */}
      <Dialog open={showMedicalHistoryDialog} onOpenChange={setShowMedicalHistoryDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Historique Médical - {selectedPatient?.firstName} {selectedPatient?.lastName}
            </DialogTitle>
            <DialogDescription>
              Consultations, traitements et notes médicales
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="history" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="history">Historique</TabsTrigger>
              <TabsTrigger value="add">Ajouter une entrée</TabsTrigger>
            </TabsList>

            <TabsContent value="history" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Historique Médical</CardTitle>
                </CardHeader>
                <CardContent>
                  {medicalHistory.length === 0 ? (
                    <p className="text-center text-slate-500 py-4">Aucun antécédent médical enregistré</p>
                  ) : (
                    <div className="space-y-3">
                      {medicalHistory.map((record) => (
                        <div key={record.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{record.type}</h4>
                              <p className="text-sm text-slate-600">{record.description}</p>
                              {record.treatment && (
                                <p className="text-sm text-slate-600"><strong>Traitement:</strong> {record.treatment}</p>
                              )}
                              {record.doctor && (
                                <p className="text-sm text-slate-600"><strong>Médecin:</strong> {record.doctor}</p>
                              )}
                            </div>
                            <span className="text-sm text-slate-500">
                              {new Date(record.date).toLocaleDateString('fr-FR')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="add" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Nouvelle Entrée Médicale</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recordDate">Date</Label>
                      <Input
                        id="recordDate"
                        type="date"
                        value={newMedicalRecord.date}
                        onChange={(e) => setNewMedicalRecord({...newMedicalRecord, date: e.target.value})}
                      />
                    </div>

                    <div>
                      <Label htmlFor="recordType">Type</Label>
                      <Select
                        value={newMedicalRecord.type}
                        onValueChange={(value) => setNewMedicalRecord({...newMedicalRecord, type: value})}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Type d'entrée" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="consultation">Consultation</SelectItem>
                          <SelectItem value="diagnosis">Diagnostic</SelectItem>
                          <SelectItem value="treatment">Traitement</SelectItem>
                          <SelectItem value="surgery">Chirurgie</SelectItem>
                          <SelectItem value="allergy">Allergie</SelectItem>
                          <SelectItem value="medication">Médicament</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="recordDescription">Description</Label>
                    <Textarea
                      id="recordDescription"
                      value={newMedicalRecord.description}
                      onChange={(e) => setNewMedicalRecord({...newMedicalRecord, description: e.target.value})}
                      placeholder="Description détaillée..."
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recordDoctor">Médecin</Label>
                      <Input
                        id="recordDoctor"
                        value={newMedicalRecord.doctor}
                        onChange={(e) => setNewMedicalRecord({...newMedicalRecord, doctor: e.target.value})}
                        placeholder="Dr. CALEX"
                      />
                    </div>

                    <div>
                      <Label htmlFor="recordTreatment">Traitement</Label>
                      <Input
                        id="recordTreatment"
                        value={newMedicalRecord.treatment}
                        onChange={(e) => setNewMedicalRecord({...newMedicalRecord, treatment: e.target.value})}
                        placeholder="Traitement prescrit"
                      />
                    </div>
                  </div>

                  <Button onClick={addMedicalRecord} className="w-full" disabled={isAddingRecord}>
                    {isAddingRecord ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Ajout en cours...
                      </>
                    ) : (
                      'Ajouter l\'entrée'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Quick Actions Dialog */}
      <Dialog open={showQuickActionsDialog} onOpenChange={setShowQuickActionsDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Actions en Lot</DialogTitle>
            <DialogDescription>
              Effectuer des actions sur plusieurs patients
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Button className="w-full justify-start" onClick={() => actionManager.sendAppointmentReminders()}>
              <Send className="mr-2 h-4 w-4" />
              Envoyer rappels RDV
            </Button>

            <Button className="w-full justify-start" onClick={() => actionManager.generatePatientCards()}>
              <QrCode className="mr-2 h-4 w-4" />
              Générer cartes patients
            </Button>

            <Button className="w-full justify-start" onClick={() => actionManager.generatePatientReport()}>
              <FileText className="mr-2 h-4 w-4" />
              Générer rapport patients
            </Button>

            <Button className="w-full justify-start" onClick={() => actionManager.cleanupInactiveRecords()}>
              <Trash2 className="mr-2 h-4 w-4" />
              Nettoyer dossiers inactifs
            </Button>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQuickActionsDialog(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Excel Import Modal */}
      <ExcelImportModal
        open={showExcelImportModal}
        onOpenChange={setShowExcelImportModal}
        onImportComplete={fetchPatients}
      />
    </div>
  );
}
