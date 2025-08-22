import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Plus,
  Search,
  Calendar,
  Phone,
  Building,
  User as UserIcon,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  MapPin,
  Filter,
  MoreHorizontal,
  Edit,
  Trash2,
  UserPlus,
  CalendarPlus,
  TrendingUp,
  Target,
  DollarSign,
  Users,
  FileText,
  Download,
  Mail,
  MessageSquare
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/auth';
import { validateCameroonianPhone, formatPhoneInput } from '@/lib/validation';
import { integrationService, formatCurrency as formatIntegrationCurrency, getConversionStatusColor } from '@/lib/integration';
import type { Prospect, User, SalesRepresentative, SalesActivity, SalesTargets, Patient, ProspectConversion } from '@shared/api';

export default function Prospects() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [commercials, setCommercials] = useState<User[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepresentative[]>([]);
  const [salesActivities, setSalesActivities] = useState<SalesActivity[]>([]);
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [selectedSalesRep, setSelectedSalesRep] = useState<SalesRepresentative | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCommercial, setFilterCommercial] = useState<string>('all');
  const [showProspectDialog, setShowProspectDialog] = useState(false);
  const [showProspectDetails, setShowProspectDetails] = useState(false);
  const [showSalesRepDialog, setShowSalesRepDialog] = useState(false);
  const [showSalesRepDetails, setShowSalesRepDetails] = useState(false);
  const [showActivityDialog, setShowActivityDialog] = useState(false);
  const [showConversionDialog, setShowConversionDialog] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showIntegrationDialog, setShowIntegrationDialog] = useState(false);
  const [isCreatingProspect, setIsCreatingProspect] = useState(false);
  const [isCreatingSalesRep, setIsCreatingSalesRep] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [currentView, setCurrentView] = useState<'prospects' | 'salesreps' | 'analytics' | 'integrations'>('prospects');

  // Integration state
  const [selectedProspectForConversion, setSelectedProspectForConversion] = useState<Prospect | null>(null);
  const [conversions, setConversions] = useState<ProspectConversion[]>([]);
  const [integrationStats, setIntegrationStats] = useState({
    totalConversions: 0,
    totalAttributedRevenue: 0,
    activeWorkflows: 0,
    pendingIntegrations: 0
  });
  
  // New prospect form state
  const [newProspect, setNewProspect] = useState({
    clientName: '',
    commercialId: '',
    company: '',
    insurance: '',
    appointmentDate: '',
    appointmentTime: '',
    phone: '',
    observations: '',
    estimatedValue: ''
  });

  // New sales rep form state
  const [newSalesRep, setNewSalesRep] = useState({
    employeeNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    hireDate: '',
    territory: '',
    supervisor: '',
    monthlyProspects: '',
    monthlyAppointments: '',
    monthlyConversions: '',
    quarterlyRevenue: ''
  });

  // New activity form state
  const [newActivity, setNewActivity] = useState({
    salesRepId: '',
    prospectId: '',
    activityType: '',
    description: '',
    duration: '',
    outcome: '',
    nextAction: '',
    scheduledDate: '',
    revenue: '',
    notes: ''
  });

  // Analytics filter state
  const [analyticsDateRange, setAnalyticsDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  // Conversion form state
  const [conversionData, setConversionData] = useState({
    email: '',
    dateOfBirth: '',
    address: '',
    city: 'YAOUNDÉ',
    neighborhood: '',
    insurance: '',
    membershipNumber: '',
    scheduleConsultation: false,
    consultationDate: '',
    consultationTime: '',
    conversionNotes: ''
  });

  // Mock data for development
  useEffect(() => {
    const mockCommercials: User[] = [
      {
        id: '2',
        email: 'commercial@calexoptic.com',
        firstName: 'Pierre',
        lastName: 'Laurent',
        role: 'commercial',
        isActive: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      {
        id: '8',
        email: 'marie.commercial@calexoptic.com',
        firstName: 'Marie',
        lastName: 'Dubois',
        role: 'commercial',
        isActive: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      }
    ];

    const mockSalesReps: SalesRepresentative[] = [
      {
        id: '2',
        userId: '2',
        employeeNumber: 'SR001',
        firstName: 'Pierre',
        lastName: 'Laurent',
        email: 'pierre.laurent@calexoptic.com',
        phone: '+237 6 91 23 45 67',
        hireDate: new Date('2024-01-01'),
        territory: 'YAOUNDÉ Centre',
        supervisor: 'Marie Dubois',
        isActive: true,
        targets: {
          monthlyProspects: 50,
          monthlyAppointments: 30,
          monthlyConversions: 15,
          quarterlyRevenue: 5000000
        },
        performance: {
          totalProspects: 125,
          totalAppointments: 78,
          totalConversions: 42,
          conversionRate: 53.8,
          totalRevenue: 12500000,
          averageAppointmentValue: 160256,
          lastActivityDate: new Date('2024-01-29')
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-29'),
      },
      {
        id: '8',
        userId: '8',
        employeeNumber: 'SR002',
        firstName: 'Marie',
        lastName: 'Dubois',
        email: 'marie.dubois@calexoptic.com',
        phone: '+237 6 77 88 99 12',
        hireDate: new Date('2024-01-01'),
        territory: 'DOUALA',
        isActive: true,
        targets: {
          monthlyProspects: 60,
          monthlyAppointments: 40,
          monthlyConversions: 20,
          quarterlyRevenue: 7500000
        },
        performance: {
          totalProspects: 156,
          totalAppointments: 94,
          totalConversions: 58,
          conversionRate: 61.7,
          totalRevenue: 18750000,
          averageAppointmentValue: 199468,
          lastActivityDate: new Date('2024-01-30')
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-30'),
      }
    ];

    const mockProspects: Prospect[] = [
      {
        id: '1',
        clientName: 'Jean Martineau',
        commercialId: '2',
        company: 'Bureau Solutions',
        insurance: 'MGEN',
        appointmentDate: new Date('2024-01-30T10:00:00'),
        phone: '+237 6 91 23 45 67',
        observations: 'Intéressé par verres progressifs - responsable RH',
        status: 'scheduled',
        estimatedValue: 250000,
        followUpRequired: true,
        lastContactDate: new Date('2024-01-28'),
        createdAt: new Date('2024-01-25'),
        updatedAt: new Date('2024-01-25'),
      },
      {
        id: '2',
        clientName: 'Sophie Bernard',
        commercialId: '8',
        company: 'Comptabilité Plus',
        insurance: 'Harmonie Mutuelle',
        appointmentDate: new Date('2024-01-29T14:30:00'),
        phone: '+237 6 77 88 99 12',
        observations: 'Demande devis pour équipe de 12 personnes',
        status: 'completed',
        estimatedValue: 2400000,
        followUpRequired: false,
        lastContactDate: new Date('2024-01-29'),
        createdAt: new Date('2024-01-22'),
        updatedAt: new Date('2024-01-29'),
      },
      {
        id: '3',
        clientName: 'Michel Legrand',
        commercialId: '2',
        company: 'Construction Loire',
        appointmentDate: new Date('2024-01-28T09:00:00'),
        phone: '+237 6 55 44 33 22',
        observations: 'Verres de sécurité pour chantier',
        status: 'no_show',
        estimatedValue: 450000,
        followUpRequired: true,
        lastContactDate: new Date('2024-01-27'),
        createdAt: new Date('2024-01-20'),
        updatedAt: new Date('2024-01-28'),
      },
      {
        id: '4',
        clientName: 'Isabelle Moreau',
        commercialId: '8',
        company: 'École Primaire St-Joseph',
        insurance: 'MAIF',
        appointmentDate: new Date('2024-02-02T16:00:00'),
        phone: '+237 6 99 87 65 43',
        observations: 'Dépistage visuel pour équipe enseignante',
        status: 'scheduled',
        estimatedValue: 1800000,
        followUpRequired: false,
        lastContactDate: new Date('2024-01-26'),
        createdAt: new Date('2024-01-26'),
        updatedAt: new Date('2024-01-26'),
      },
      {
        id: '5',
        clientName: 'Thomas Petit',
        commercialId: '2',
        company: 'Tech Innovations',
        appointmentDate: new Date('2024-01-31T11:30:00'),
        phone: '+237 6 12 34 56 78',
        observations: 'Lunettes anti-lumière bleue pour développeurs',
        status: 'cancelled',
        estimatedValue: 320000,
        followUpRequired: true,
        lastContactDate: new Date('2024-01-30'),
        createdAt: new Date('2024-01-24'),
        updatedAt: new Date('2024-01-30'),
      }
    ];

    const mockActivities: SalesActivity[] = [
      {
        id: '1',
        salesRepId: '2',
        prospectId: '1',
        activityType: 'call',
        description: 'Appel de prospection initial',
        duration: 15,
        outcome: 'successful',
        nextAction: 'Envoyer documentation produit',
        scheduledDate: new Date('2024-01-30T10:00:00'),
        completedDate: new Date('2024-01-25T14:30:00'),
        notes: 'Client très intéressé, demande des informations sur les verres progressifs',
        createdAt: new Date('2024-01-25')
      },
      {
        id: '2',
        salesRepId: '8',
        prospectId: '2',
        activityType: 'meeting',
        description: 'Rendez-vous de présentation produits',
        duration: 60,
        outcome: 'successful',
        revenue: 2400000,
        completedDate: new Date('2024-01-29T14:30:00'),
        notes: 'Commande signée pour 12 équipements complets',
        createdAt: new Date('2024-01-29')
      }
    ];

    setCommercials(mockCommercials);
    setSalesReps(mockSalesReps);
    setProspects(mockProspects);
    setSalesActivities(mockActivities);

    // Initialize integration service
    integrationService.initializeDefaultWorkflows();
    setIntegrationStats(integrationService.getIntegrationStats());

    setIsLoading(false);
  }, []);

  const getCommercialName = (commercialId: string): string => {
    const commercial = commercials.find(c => c.id === commercialId);
    return commercial ? `${commercial.firstName} ${commercial.lastName}` : 'Non assigné';
  };

  const getSalesRepName = (salesRepId: string): string => {
    const salesRep = salesReps.find(sr => sr.id === salesRepId);
    return salesRep ? `${salesRep.firstName} ${salesRep.lastName}` : 'Non assigné';
  };

  const resetSalesRepForm = () => {
    setNewSalesRep({
      employeeNumber: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      hireDate: '',
      territory: '',
      supervisor: '',
      monthlyProspects: '',
      monthlyAppointments: '',
      monthlyConversions: '',
      quarterlyRevenue: ''
    });
    setIsCreatingSalesRep(false);
  };

  const resetActivityForm = () => {
    setNewActivity({
      salesRepId: '',
      prospectId: '',
      activityType: '',
      description: '',
      duration: '',
      outcome: '',
      nextAction: '',
      scheduledDate: '',
      revenue: '',
      notes: ''
    });
  };

  const handleCreateSalesRep = async () => {
    try {
      setIsCreatingSalesRep(true);

      // Validate required fields
      if (!newSalesRep.firstName || !newSalesRep.lastName || !newSalesRep.email || !newSalesRep.phone || !newSalesRep.employeeNumber) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Validate phone number format
      if (!validateCameroonianPhone(newSalesRep.phone)) {
        alert('Le numéro de téléphone doit être au format camerounais (+237 6 XX XX XX XX)');
        return;
      }

      // Check if employee number already exists
      if (salesReps.find(sr => sr.employeeNumber === newSalesRep.employeeNumber)) {
        alert('Ce numéro d\'employé existe déjà');
        return;
      }

      // Create new sales rep object
      const newSalesRepObj: SalesRepresentative = {
        id: Date.now().toString(),
        userId: Date.now().toString(),
        employeeNumber: newSalesRep.employeeNumber,
        firstName: newSalesRep.firstName,
        lastName: newSalesRep.lastName,
        email: newSalesRep.email,
        phone: newSalesRep.phone,
        hireDate: new Date(newSalesRep.hireDate),
        territory: newSalesRep.territory,
        supervisor: newSalesRep.supervisor,
        isActive: true,
        targets: {
          monthlyProspects: parseInt(newSalesRep.monthlyProspects) || 0,
          monthlyAppointments: parseInt(newSalesRep.monthlyAppointments) || 0,
          monthlyConversions: parseInt(newSalesRep.monthlyConversions) || 0,
          quarterlyRevenue: parseFloat(newSalesRep.quarterlyRevenue) || 0
        },
        performance: {
          totalProspects: 0,
          totalAppointments: 0,
          totalConversions: 0,
          conversionRate: 0,
          totalRevenue: 0,
          averageAppointmentValue: 0
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Add to sales reps list
      setSalesReps(prevReps => [newSalesRepObj, ...prevReps]);

      // Create corresponding user
      const newUser: User = {
        id: newSalesRepObj.userId,
        email: newSalesRep.email,
        firstName: newSalesRep.firstName,
        lastName: newSalesRep.lastName,
        role: 'commercial',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setCommercials(prevCommercials => [newUser, ...prevCommercials]);

      // Reset form and close dialog
      resetSalesRepForm();
      setShowSalesRepDialog(false);

      alert('Représentant commercial créé avec succès !');

    } catch (error) {
      console.error('Error creating sales rep:', error);
      alert('Erreur lors de la création du représentant. Veuillez réessayer.');
    } finally {
      setIsCreatingSalesRep(false);
    }
  };

  const calculateSalesRepStats = (salesRepId: string) => {
    const repProspects = prospects.filter(p => p.commercialId === salesRepId);
    const repActivities = salesActivities.filter(a => a.salesRepId === salesRepId);

    const thisMonth = new Date();
    const monthStart = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1);

    const monthlyProspects = repProspects.filter(p => p.createdAt >= monthStart).length;
    const monthlyAppointments = repProspects.filter(p => p.appointmentDate >= monthStart).length;
    const monthlyConversions = repProspects.filter(p => p.status === 'completed' && p.updatedAt >= monthStart).length;
    const monthlyRevenue = repActivities
      .filter(a => a.completedDate >= monthStart && a.revenue)
      .reduce((sum, a) => sum + (a.revenue || 0), 0);

    return {
      monthlyProspects,
      monthlyAppointments,
      monthlyConversions,
      monthlyRevenue,
      conversionRate: monthlyAppointments > 0 ? (monthlyConversions / monthlyAppointments * 100) : 0
    };
  };

  const resetConversionForm = () => {
    setConversionData({
      email: '',
      dateOfBirth: '',
      address: '',
      city: 'YAOUNDÉ',
      neighborhood: '',
      insurance: '',
      membershipNumber: '',
      scheduleConsultation: false,
      consultationDate: '',
      consultationTime: '',
      conversionNotes: ''
    });
  };

  const handleProspectConversion = async () => {
    if (!selectedProspectForConversion) return;

    try {
      setIsConverting(true);

      // Prepare patient data
      const patientData: Partial<Patient> = {
        email: conversionData.email,
        dateOfBirth: conversionData.dateOfBirth ? new Date(conversionData.dateOfBirth) : undefined,
        address: conversionData.address,
        city: conversionData.city,
        neighborhood: conversionData.neighborhood,
        insuranceInfo: conversionData.insurance ? {
          id: Date.now().toString(),
          patientId: '',
          company: conversionData.insurance,
          policyNumber: '',
          membershipNumber: conversionData.membershipNumber,
          principalInsuredName: selectedProspectForConversion.clientName,
          expiryDate: undefined,
          coverageDetails: ''
        } : undefined,
        isInsured: !!conversionData.insurance
      };

      // Convert prospect to patient
      const { patient, conversion } = await integrationService.convertProspectToPatient(
        selectedProspectForConversion,
        patientData
      );

      // Update prospect status
      const updatedProspect = {
        ...selectedProspectForConversion,
        status: 'converted' as const,
        patientId: patient.id,
        conversionId: conversion.id,
        conversionDate: new Date(),
        integrationStatus: 'converted' as const,
        updatedAt: new Date()
      };

      setProspects(prev =>
        prev.map(p => p.id === selectedProspectForConversion.id ? updatedProspect : p)
      );

      // Store conversion
      setConversions(prev => [conversion, ...prev]);

      // Update integration stats
      setIntegrationStats(integrationService.getIntegrationStats());

      // Trigger workflow automation
      await integrationService.triggerWorkflow('prospects', 'converted', updatedProspect);

      // Show success and close dialog
      alert(`Prospect converti avec succès en patient!\nPatient ID: ${patient.id}\nConversion ID: ${conversion.id}`);

      resetConversionForm();
      setShowConversionDialog(false);
      setSelectedProspectForConversion(null);

      // If consultation is scheduled, you could navigate to consultations module here
      if (conversionData.scheduleConsultation) {
        // This would integrate with the consultations module
        alert('Redirection vers le module Consultations pour programmer le RDV...');
      }

    } catch (error) {
      console.error('Error converting prospect:', error);
      alert('Erreur lors de la conversion. Veuillez réessayer.');
    } finally {
      setIsConverting(false);
    }
  };

  const initiateProspectConversion = (prospect: Prospect) => {
    setSelectedProspectForConversion(prospect);

    // Pre-fill form with prospect data
    setConversionData({
      ...conversionData,
      email: '',
      insurance: prospect.insurance || '',
      city: 'YAOUNDÉ' // Default city
    });

    setShowConversionDialog(true);
  };

  const getIntegrationStatusBadge = (status?: string) => {
    if (!status) return null;

    const statusConfig = {
      pending: { label: 'En attente', color: 'bg-yellow-100 text-yellow-800' },
      converted: { label: 'Converti', color: 'bg-green-100 text-green-800' },
      revenue_attributed: { label: 'Revenus attribués', color: 'bg-blue-100 text-blue-800' },
      workflow_completed: { label: 'Workflow terminé', color: 'bg-purple-100 text-purple-800' }
    };

    const config = statusConfig[status as keyof typeof statusConfig];
    if (!config) return null;

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      scheduled: { label: 'Planifié', variant: 'default' as const, icon: Calendar },
      completed: { label: 'Réalisé', variant: 'outline' as const, icon: CheckCircle },
      cancelled: { label: 'Annulé', variant: 'secondary' as const, icon: XCircle },
      no_show: { label: 'Absent', variant: 'destructive' as const, icon: AlertTriangle }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.scheduled;
    const IconComponent = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const resetProspectForm = () => {
    setNewProspect({
      clientName: '',
      commercialId: '',
      company: '',
      insurance: '',
      appointmentDate: '',
      appointmentTime: '',
      phone: '',
      observations: '',
      estimatedValue: ''
    });
    setIsCreatingProspect(false);
  };

  const handleCreateProspect = async () => {
    try {
      setIsCreatingProspect(true);
      
      // Validate required fields
      if (!newProspect.clientName || !newProspect.phone || !newProspect.appointmentDate || !newProspect.appointmentTime) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Validate phone number format
      if (!validateCameroonianPhone(newProspect.phone)) {
        alert('Le numéro de téléphone doit être au format camerounais (+237 6 XX XX XX XX)');
        return;
      }

      // Combine date and time
      const appointmentDateTime = new Date(`${newProspect.appointmentDate}T${newProspect.appointmentTime}`);

      // Create new prospect object
      const newProspectObj: Prospect = {
        id: Date.now().toString(),
        clientName: newProspect.clientName,
        commercialId: newProspect.commercialId || user?.id || '2',
        company: newProspect.company,
        insurance: newProspect.insurance,
        appointmentDate: appointmentDateTime,
        phone: newProspect.phone,
        observations: newProspect.observations,
        status: 'scheduled',
        estimatedValue: parseFloat(newProspect.estimatedValue) || undefined,
        followUpRequired: false,
        lastContactDate: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Add to prospects list
      setProspects(prevProspects => [newProspectObj, ...prevProspects]);

      // Reset form and close dialog
      resetProspectForm();
      setShowProspectDialog(false);

      alert('Rendez-vous commercial créé avec succès !');

    } catch (error) {
      console.error('Error creating prospect:', error);
      alert('Erreur lors de la création du rendez-vous. Veuillez réessayer.');
    } finally {
      setIsCreatingProspect(false);
    }
  };

  const handleUpdateProspectStatus = (prospectId: string, newStatus: string) => {
    setProspects(prevProspects =>
      prevProspects.map(prospect =>
        prospect.id === prospectId
          ? { ...prospect, status: newStatus as any, updatedAt: new Date() }
          : prospect
      )
    );
  };

  const filteredProspects = prospects.filter(prospect => {
    const clientName = prospect.clientName.toLowerCase();
    const company = prospect.company?.toLowerCase() || '';
    const commercial = getCommercialName(prospect.commercialId).toLowerCase();
    
    const matchesSearch = 
      clientName.includes(searchTerm.toLowerCase()) ||
      company.includes(searchTerm.toLowerCase()) ||
      commercial.includes(searchTerm.toLowerCase()) ||
      prospect.phone.includes(searchTerm);

    const matchesStatus = filterStatus === 'all' || prospect.status === filterStatus;
    const matchesCommercial = filterCommercial === 'all' || prospect.commercialId === filterCommercial;

    return matchesSearch && matchesStatus && matchesCommercial;
  });

  // Statistics calculations
  const stats = {
    totalProspects: prospects.length,
    scheduledProspects: prospects.filter(p => p.status === 'scheduled').length,
    completedProspects: prospects.filter(p => p.status === 'completed').length,
    conversionRate: prospects.length > 0 ? Math.round((prospects.filter(p => p.status === 'completed').length / prospects.length) * 100) : 0
  };

  const todayProspects = prospects.filter(p => {
    const today = new Date();
    const prospectDate = new Date(p.appointmentDate);
    return prospectDate.toDateString() === today.toDateString();
  });

  // Quick action functions
  const exportProspects = async () => {
    try {
      setIsExporting(true);
      const response = await safeFetch('/api/prospects/export', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `prospects_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        alert('✅ Export des prospects réussi !');
      } else {
        alert('❌ Erreur lors de l\'export');
      }
    } catch (error) {
      console.error('Error exporting prospects:', error);
      alert('❌ Erreur lors de l\'export');
    } finally {
      setIsExporting(false);
    }
  };

  const handleNewAppointment = () => {
    navigate('/appointments/new');
  };

  const handleViewReports = () => {
    navigate('/performance-analytics');
  };

  const handleImportProspects = () => {
    alert('📋 Fonctionnalité d\'import en cours de développement. Contactez l\'administrateur pour importer des prospects depuis un fichier Excel.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center text-slate-600 hover:text-slate-900 mr-4">
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="flex items-center space-x-2">
                <Eye className="h-6 w-6 text-blue-600" />
                <div>
                  <h1 className="text-lg font-bold text-slate-900">CALEX'OPTIC</h1>
                  <p className="text-xs text-slate-500">Prospection Commerciale</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {currentView === 'prospects' && (
                <Button onClick={() => {
                  resetProspectForm();
                  setShowProspectDialog(true);
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouveau Rendez-vous
                </Button>
              )}
              {currentView === 'salesreps' && (
                <Button onClick={() => {
                  resetSalesRepForm();
                  setShowSalesRepDialog(true);
                }}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Nouveau Commercial
                </Button>
              )}
              {currentView === 'analytics' && (
                <Button onClick={() => setShowActivityDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle Activité
                </Button>
              )}
              {currentView === 'integrations' && (
                <Button onClick={() => setShowIntegrationDialog(true)}>
                  <Building className="h-4 w-4 mr-2" />
                  Intégration Manuelle
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            <button
              onClick={() => setCurrentView('prospects')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                currentView === 'prospects'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Prospects ({prospects.length})
              </div>
            </button>
            <button
              onClick={() => setCurrentView('salesreps')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                currentView === 'salesreps'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Commerciaux ({salesReps.length})
              </div>
            </button>
            <button
              onClick={() => setCurrentView('analytics')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                currentView === 'analytics'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Analyses & Rapports
              </div>
            </button>
            <button
              onClick={() => setCurrentView('integrations')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                currentView === 'integrations'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Intégrations ({integrationStats.totalConversions})
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Prospects View */}
        {currentView === 'prospects' && (
          <div className="space-y-6">
            {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Total Prospects</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.totalProspects}</p>
                </div>
                <Target className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">RDV Planifiés</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.scheduledProspects}</p>
                </div>
                <Calendar className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">RDV Réalisés</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.completedProspects}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Taux Conversion</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.conversionRate}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Actions Rapides</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={handleNewAppointment}
            >
              <CalendarPlus className="h-6 w-6 text-blue-600" />
              <div className="text-center">
                <div className="font-medium">Nouveau RDV</div>
                <div className="text-xs text-slate-500">Planifier maintenant</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={handleViewReports}
            >
              <TrendingUp className="h-6 w-6 text-green-600" />
              <div className="text-center">
                <div className="font-medium">Rapports</div>
                <div className="text-xs text-slate-500">Analyses commerciales</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={exportProspects}
              disabled={isExporting}
            >
              <Download className="h-6 w-6 text-purple-600" />
              <div className="text-center">
                <div className="font-medium">{isExporting ? 'Export...' : 'Exporter'}</div>
                <div className="text-xs text-slate-500">Liste prospects</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={handleImportProspects}
            >
              <UserPlus className="h-6 w-6 text-orange-600" />
              <div className="text-center">
                <div className="font-medium">Importer</div>
                <div className="text-xs text-slate-500">Fichier clients</div>
              </div>
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Rechercher par nom, entreprise ou commercial..."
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
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="scheduled">Planifiés</SelectItem>
                <SelectItem value="completed">Réalisés</SelectItem>
                <SelectItem value="cancelled">Annulés</SelectItem>
                <SelectItem value="no_show">Absents</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterCommercial} onValueChange={setFilterCommercial}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtre commercial" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les commerciaux</SelectItem>
                {commercials.map((commercial) => (
                  <SelectItem key={commercial.id} value={commercial.id}>
                    {commercial.firstName} {commercial.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Today's Appointments */}
        {todayProspects.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Rendez-vous d'aujourd'hui ({todayProspects.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {todayProspects.map((prospect) => (
                  <div key={prospect.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <span className="font-medium">{prospect.clientName}</span>
                        <span className="text-sm text-slate-600">
                          {prospect.company} • {getCommercialName(prospect.commercialId)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">
                        {new Date(prospect.appointmentDate).toLocaleTimeString('fr-FR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                      {getStatusBadge(prospect.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Prospects Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Prospects ({filteredProspects.length})</CardTitle>
            <CardDescription>
              Gestion des rendez-vous commerciaux et suivi des prospects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Entreprise</TableHead>
                    <TableHead>Commercial</TableHead>
                    <TableHead>Rendez-vous</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="w-[70px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProspects.map((prospect) => (
                    <TableRow key={prospect.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{prospect.clientName}</span>
                          <div className="flex items-center gap-2 mt-1">
                            {prospect.insurance && (
                              <span className="text-xs text-blue-600">{prospect.insurance}</span>
                            )}
                            {getIntegrationStatusBadge(prospect.integrationStatus)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4 text-slate-400" />
                          {prospect.company || 'Particulier'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4 text-slate-400" />
                          {getCommercialName(prospect.commercialId)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">
                            {new Date(prospect.appointmentDate).toLocaleDateString('fr-FR')}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(prospect.appointmentDate).toLocaleTimeString('fr-FR', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-slate-400" />
                          <span className="text-sm">{prospect.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(prospect.status)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => {
                              setSelectedProspect(prospect);
                              setShowProspectDetails(true);
                            }}>
                              <Eye className="h-4 w-4 mr-2" />
                              Voir détails
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleUpdateProspectStatus(prospect.id, 'completed')}>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Marquer réalisé
                            </DropdownMenuItem>
                            {prospect.status === 'completed' && !prospect.patientId && (
                              <DropdownMenuItem onClick={() => initiateProspectConversion(prospect)}>
                                <UserPlus className="h-4 w-4 mr-2" />
                                Convertir en Patient
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => handleUpdateProspectStatus(prospect.id, 'cancelled')}>
                              <XCircle className="h-4 w-4 mr-2" />
                              Annuler
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
          </div>
        )}

        {/* Sales Representatives View */}
        {currentView === 'salesreps' && (
          <div className="space-y-6">
            {/* Sales Rep Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Total Commerciaux</p>
                      <p className="text-2xl font-bold text-slate-900">{salesReps.length}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Actifs</p>
                      <p className="text-2xl font-bold text-slate-900">{salesReps.filter(sr => sr.isActive).length}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Chiffre d'Affaires</p>
                      <p className="text-lg font-bold text-slate-900">
                        {(salesReps.reduce((sum, sr) => sum + sr.performance.totalRevenue, 0) / 1000000).toFixed(1)}M FCFA
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Taux Conversion Moyen</p>
                      <p className="text-2xl font-bold text-slate-900">
                        {salesReps.length > 0 ? (salesReps.reduce((sum, sr) => sum + sr.performance.conversionRate, 0) / salesReps.length).toFixed(1) : 0}%
                      </p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sales Reps Table */}
            <Card>
              <CardHeader>
                <CardTitle>Équipe Commerciale ({salesReps.length})</CardTitle>
                <CardDescription>
                  Gestion et suivi des représentants commerciaux
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Commercial</TableHead>
                        <TableHead>Territoire</TableHead>
                        <TableHead>Performance</TableHead>
                        <TableHead>Objectifs</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {salesReps.map((salesRep) => {
                        const stats = calculateSalesRepStats(salesRep.id);
                        return (
                          <TableRow key={salesRep.id}>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium">{salesRep.firstName} {salesRep.lastName}</span>
                                <span className="text-sm text-slate-500">{salesRep.employeeNumber}</span>
                                <span className="text-xs text-slate-400">{salesRep.email}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-slate-400" />
                                {salesRep.territory}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="text-sm">
                                  <span className="font-medium">{stats.monthlyConversions}</span> conversions ce mois
                                </div>
                                <div className="text-xs text-slate-500">
                                  {stats.conversionRate.toFixed(1)}% taux de conversion
                                </div>
                                <div className="text-xs text-slate-500">
                                  {(stats.monthlyRevenue / 1000).toFixed(0)}k FCFA généré
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="text-sm">
                                  {stats.monthlyProspects}/{salesRep.targets.monthlyProspects} prospects
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div
                                    className="bg-blue-600 h-2 rounded-full"
                                    style={{ width: `${Math.min((stats.monthlyProspects / salesRep.targets.monthlyProspects) * 100, 100)}%` }}
                                  ></div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={salesRep.isActive ? 'default' : 'secondary'}>
                                {salesRep.isActive ? 'Actif' : 'Inactif'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedSalesRep(salesRep);
                                  setShowSalesRepDetails(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Détails
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Analytics View */}
        {currentView === 'analytics' && (
          <div className="space-y-6">
            {/* Date Range Filter */}
            <Card>
              <CardHeader>
                <CardTitle>Période d'Analyse</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 items-end">
                  <div>
                    <Label>Date de début</Label>
                    <Input
                      type="date"
                      value={analyticsDateRange.startDate}
                      onChange={(e) => setAnalyticsDateRange({...analyticsDateRange, startDate: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label>Date de fin</Label>
                    <Input
                      type="date"
                      value={analyticsDateRange.endDate}
                      onChange={(e) => setAnalyticsDateRange({...analyticsDateRange, endDate: e.target.value})}
                    />
                  </div>
                  <Button>Actualiser</Button>
                </div>
              </CardContent>
            </Card>

            {/* Performance Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Activités Totales</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600">{salesActivities.length}</div>
                  <p className="text-sm text-slate-600">activités enregistrées</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Chiffre d'Affaires</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">
                    {(salesActivities.reduce((sum, a) => sum + (a.revenue || 0), 0) / 1000000).toFixed(1)}M
                  </div>
                  <p className="text-sm text-slate-600">FCFA générés</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Taux de Réussite</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-600">
                    {salesActivities.length > 0 ?
                      ((salesActivities.filter(a => a.outcome === 'successful').length / salesActivities.length) * 100).toFixed(1)
                      : 0}%
                  </div>
                  <p className="text-sm text-slate-600">activités réussies</p>
                </CardContent>
              </Card>
            </div>

            {/* Sales Rep Performance Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>Performance par Commercial</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {salesReps.map((salesRep) => {
                    const stats = calculateSalesRepStats(salesRep.id);
                    const targetProgress = salesRep.targets.quarterlyRevenue > 0 ?
                      (salesRep.performance.totalRevenue / salesRep.targets.quarterlyRevenue) * 100 : 0;

                    return (
                      <div key={salesRep.id} className="p-4 border rounded-lg">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium">{salesRep.firstName} {salesRep.lastName}</h4>
                            <p className="text-sm text-slate-600">{salesRep.territory}</p>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold">{(salesRep.performance.totalRevenue / 1000).toFixed(0)}k FCFA</div>
                            <div className="text-sm text-slate-600">{targetProgress.toFixed(1)}% de l'objectif</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-slate-600">Prospects:</span>
                            <div className="font-medium">{stats.monthlyProspects}/{salesRep.targets.monthlyProspects}</div>
                          </div>
                          <div>
                            <span className="text-slate-600">RDV:</span>
                            <div className="font-medium">{stats.monthlyAppointments}/{salesRep.targets.monthlyAppointments}</div>
                          </div>
                          <div>
                            <span className="text-slate-600">Conversions:</span>
                            <div className="font-medium">{stats.monthlyConversions}/{salesRep.targets.monthlyConversions}</div>
                          </div>
                          <div>
                            <span className="text-slate-600">Taux:</span>
                            <div className="font-medium">{stats.conversionRate.toFixed(1)}%</div>
                          </div>
                        </div>
                        <div className="mt-3">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full"
                              style={{ width: `${Math.min(targetProgress, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Integrations View */}
        {currentView === 'integrations' && (
          <div className="space-y-6">
            {/* Integration Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Conversions Totales</p>
                      <p className="text-2xl font-bold text-slate-900">{integrationStats.totalConversions}</p>
                    </div>
                    <UserPlus className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Revenus Attribués</p>
                      <p className="text-lg font-bold text-slate-900">
                        {(integrationStats.totalAttributedRevenue / 1000000).toFixed(1)}M FCFA
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Workflows Actifs</p>
                      <p className="text-2xl font-bold text-slate-900">{integrationStats.activeWorkflows}</p>
                    </div>
                    <Building className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Intégrations Pendantes</p>
                      <p className="text-2xl font-bold text-slate-900">{integrationStats.pendingIntegrations}</p>
                    </div>
                    <Clock className="h-8 w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Conversions */}
            <Card>
              <CardHeader>
                <CardTitle>Conversions Récentes</CardTitle>
                <CardDescription>
                  Prospects convertis en patients avec suivi d'intégration
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {conversions.slice(0, 5).map((conversion) => {
                    const prospect = prospects.find(p => p.id === conversion.prospectId);
                    const salesRep = getSalesRepName(conversion.salesRepId);

                    return (
                      <div key={conversion.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{prospect?.clientName || 'Prospect inconnu'}</p>
                          <p className="text-sm text-slate-600">Commercial: {salesRep}</p>
                          <p className="text-xs text-slate-500">
                            Converti le {new Date(conversion.conversionDate).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge className={getConversionStatusColor(conversion.status)}>
                            {conversion.status}
                          </Badge>
                          {conversion.actualValue && (
                            <p className="text-sm font-medium text-green-600 mt-1">
                              {formatIntegrationCurrency(conversion.actualValue)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {conversions.length === 0 && (
                    <div className="text-center py-8">
                      <p className="text-slate-500">Aucune conversion enregistrée</p>
                      <p className="text-sm text-slate-400 mt-2">
                        Les prospects convertis apparaîtront ici automatiquement
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Integration Workflow Status */}
            <Card>
              <CardHeader>
                <CardTitle>État des Workflows d'Intégration</CardTitle>
                <CardDescription>
                  Automatisations actives entre les modules
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div>
                      <h4 className="font-medium text-green-800">Conversion Automatique Prospect → Patient</h4>
                      <p className="text-sm text-green-600">Convertit automatiquement les prospects réalisés</p>
                    </div>
                    <Badge className="bg-green-100 text-green-800">Actif</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div>
                      <h4 className="font-medium text-blue-800">Attribution Revenus Ventes</h4>
                      <p className="text-sm text-blue-600">Attribue automatiquement les revenus aux commerciaux</p>
                    </div>
                    <Badge className="bg-blue-100 text-blue-800">Actif</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-purple-50 border border-purple-200 rounded-lg">
                    <div>
                      <h4 className="font-medium text-purple-800">Suivi Cross-Module</h4>
                      <p className="text-sm text-purple-600">Synchronise les données entre tous les modules</p>
                    </div>
                    <Badge className="bg-purple-100 text-purple-800">Actif</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Create Prospect Dialog */}
      <Dialog open={showProspectDialog} onOpenChange={(open) => {
        if (!open) resetProspectForm();
        setShowProspectDialog(open);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouveau Rendez-vous Commercial</DialogTitle>
            <DialogDescription>
              Planifier un rendez-vous avec un prospect
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="clientName">Nom du Client *</Label>
              <Input
                id="clientName"
                value={newProspect.clientName}
                onChange={(e) => setNewProspect({...newProspect, clientName: e.target.value})}
                placeholder="Jean Dupont"
              />
            </div>
            
            <div>
              <Label htmlFor="company">Entreprise</Label>
              <Input
                id="company"
                value={newProspect.company}
                onChange={(e) => setNewProspect({...newProspect, company: e.target.value})}
                placeholder="Nom de l'entreprise"
              />
            </div>
            
            <div>
              <Label htmlFor="insurance">Assurance</Label>
              <Input
                id="insurance"
                value={newProspect.insurance}
                onChange={(e) => setNewProspect({...newProspect, insurance: e.target.value})}
                placeholder="MGEN, Harmonie Mutuelle..."
              />
            </div>
            
            <div>
              <Label htmlFor="phone">Téléphone *</Label>
              <Input
                id="phone"
                type="tel"
                value={newProspect.phone}
                onChange={(e) => {
                  const formatted = formatPhoneInput(e.target.value);
                  setNewProspect({...newProspect, phone: formatted});
                }}
                placeholder="+237 6 XX XX XX XX"
                maxLength={18}
              />
            </div>
            
            <div>
              <Label htmlFor="commercial">Commercial Assigné</Label>
              <Select
                value={newProspect.commercialId}
                onValueChange={(value) => setNewProspect({...newProspect, commercialId: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un commercial" />
                </SelectTrigger>
                <SelectContent>
                  {commercials.map((commercial) => (
                    <SelectItem key={commercial.id} value={commercial.id}>
                      {commercial.firstName} {commercial.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="appointmentDate">Date du RDV *</Label>
              <Input
                id="appointmentDate"
                type="date"
                value={newProspect.appointmentDate}
                onChange={(e) => setNewProspect({...newProspect, appointmentDate: e.target.value})}
              />
            </div>
            
            <div>
              <Label htmlFor="appointmentTime">Heure du RDV *</Label>
              <Input
                id="appointmentTime"
                type="time"
                value={newProspect.appointmentTime}
                onChange={(e) => setNewProspect({...newProspect, appointmentTime: e.target.value})}
              />
            </div>
            
            <div>
              <Label htmlFor="estimatedValue">Valeur Estimée (FCFA)</Label>
              <Input
                id="estimatedValue"
                type="number"
                step="1000"
                value={newProspect.estimatedValue}
                onChange={(e) => setNewProspect({...newProspect, estimatedValue: e.target.value})}
                placeholder="250000"
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="observations">Observations</Label>
              <Textarea
                id="observations"
                value={newProspect.observations}
                onChange={(e) => setNewProspect({...newProspect, observations: e.target.value})}
                placeholder="Notes sur le prospect, besoins spécifiques..."
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              resetProspectForm();
              setShowProspectDialog(false);
            }}>
              Annuler
            </Button>
            <Button 
              onClick={handleCreateProspect}
              disabled={!newProspect.clientName || !newProspect.phone || !newProspect.appointmentDate || !newProspect.appointmentTime || isCreatingProspect}
            >
              {isCreatingProspect ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <CalendarPlus className="h-4 w-4 mr-2" />
                  Créer le RDV
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Prospect Details Dialog */}
      <Dialog open={showProspectDetails} onOpenChange={setShowProspectDetails}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Détails du Prospect - {selectedProspect?.clientName}
            </DialogTitle>
            <DialogDescription>
              Informations complètes du rendez-vous commercial
            </DialogDescription>
          </DialogHeader>

          {selectedProspect && (
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="details">Informations</TabsTrigger>
                <TabsTrigger value="notes">Notes & Suivi</TabsTrigger>
                <TabsTrigger value="actions">Actions</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Client</Label>
                      <p className="text-lg font-semibold">{selectedProspect.clientName}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Entreprise</Label>
                      <p>{selectedProspect.company || 'Particulier'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Assurance</Label>
                      <p>{selectedProspect.insurance || 'Non renseignée'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Téléphone</Label>
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        {selectedProspect.phone}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Commercial</Label>
                      <p>{getCommercialName(selectedProspect.commercialId)}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Date du RDV</Label>
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        {new Date(selectedProspect.appointmentDate).toLocaleDateString('fr-FR')} à{' '}
                        {new Date(selectedProspect.appointmentDate).toLocaleTimeString('fr-FR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Statut</Label>
                      <div>{getStatusBadge(selectedProspect.status)}</div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Créé le</Label>
                      <p className="text-sm text-slate-600">
                        {new Date(selectedProspect.createdAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="notes" className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-slate-600">Observations</Label>
                  <div className="mt-2 p-3 bg-slate-50 rounded-lg">
                    <p>{selectedProspect.observations || 'Aucune observation'}</p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="actions" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Button className="w-full">
                    <Phone className="h-4 w-4 mr-2" />
                    Appeler
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Mail className="h-4 w-4 mr-2" />
                    Envoyer Email
                  </Button>
                  <Button variant="outline" className="w-full">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Envoyer SMS
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Calendar className="h-4 w-4 mr-2" />
                    Reprogrammer
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowProspectDetails(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sales Representative Registration Dialog */}
      <Dialog open={showSalesRepDialog} onOpenChange={(open) => {
        if (!open) resetSalesRepForm();
        setShowSalesRepDialog(open);
      }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Nouveau Représentant Commercial</DialogTitle>
            <DialogDescription>
              Enregistrer un nouveau commercial dans l'équipe
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="personal">Informations Personnelles</TabsTrigger>
              <TabsTrigger value="work">Informations Professionnelles</TabsTrigger>
              <TabsTrigger value="targets">Objectifs</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">Prénom *</Label>
                  <Input
                    id="firstName"
                    value={newSalesRep.firstName}
                    onChange={(e) => setNewSalesRep({...newSalesRep, firstName: e.target.value})}
                    placeholder="Pierre"
                  />
                </div>

                <div>
                  <Label htmlFor="lastName">Nom *</Label>
                  <Input
                    id="lastName"
                    value={newSalesRep.lastName}
                    onChange={(e) => setNewSalesRep({...newSalesRep, lastName: e.target.value})}
                    placeholder="Laurent"
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newSalesRep.email}
                    onChange={(e) => setNewSalesRep({...newSalesRep, email: e.target.value})}
                    placeholder="pierre.laurent@calexoptic.com"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Téléphone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={newSalesRep.phone}
                    onChange={(e) => {
                      const formatted = formatPhoneInput(e.target.value);
                      setNewSalesRep({...newSalesRep, phone: formatted});
                    }}
                    placeholder="+237 6 XX XX XX XX"
                    maxLength={18}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="work" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="employeeNumber">N° Employé *</Label>
                  <Input
                    id="employeeNumber"
                    value={newSalesRep.employeeNumber}
                    onChange={(e) => setNewSalesRep({...newSalesRep, employeeNumber: e.target.value})}
                    placeholder="SR003"
                  />
                </div>

                <div>
                  <Label htmlFor="hireDate">Date d'Embauche *</Label>
                  <Input
                    id="hireDate"
                    type="date"
                    value={newSalesRep.hireDate}
                    onChange={(e) => setNewSalesRep({...newSalesRep, hireDate: e.target.value})}
                  />
                </div>

                <div>
                  <Label htmlFor="territory">Territoire</Label>
                  <Select
                    value={newSalesRep.territory}
                    onValueChange={(value) => setNewSalesRep({...newSalesRep, territory: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un territoire" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YAOUNDÉ Centre">YAOUNDÉ Centre</SelectItem>
                      <SelectItem value="YAOUNDÉ Nord">YAOUNDÉ Nord</SelectItem>
                      <SelectItem value="DOUALA">DOUALA</SelectItem>
                      <SelectItem value="BAFOUSSAM">BAFOUSSAM</SelectItem>
                      <SelectItem value="KRIBI">KRIBI</SelectItem>
                      <SelectItem value="National">National</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="supervisor">Superviseur</Label>
                  <Input
                    id="supervisor"
                    value={newSalesRep.supervisor}
                    onChange={(e) => setNewSalesRep({...newSalesRep, supervisor: e.target.value})}
                    placeholder="Nom du superviseur"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="targets" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="monthlyProspects">Objectif Prospects/Mois</Label>
                  <Input
                    id="monthlyProspects"
                    type="number"
                    value={newSalesRep.monthlyProspects}
                    onChange={(e) => setNewSalesRep({...newSalesRep, monthlyProspects: e.target.value})}
                    placeholder="50"
                  />
                </div>

                <div>
                  <Label htmlFor="monthlyAppointments">Objectif RDV/Mois</Label>
                  <Input
                    id="monthlyAppointments"
                    type="number"
                    value={newSalesRep.monthlyAppointments}
                    onChange={(e) => setNewSalesRep({...newSalesRep, monthlyAppointments: e.target.value})}
                    placeholder="30"
                  />
                </div>

                <div>
                  <Label htmlFor="monthlyConversions">Objectif Conversions/Mois</Label>
                  <Input
                    id="monthlyConversions"
                    type="number"
                    value={newSalesRep.monthlyConversions}
                    onChange={(e) => setNewSalesRep({...newSalesRep, monthlyConversions: e.target.value})}
                    placeholder="15"
                  />
                </div>

                <div>
                  <Label htmlFor="quarterlyRevenue">Objectif CA/Trimestre (FCFA)</Label>
                  <Input
                    id="quarterlyRevenue"
                    type="number"
                    step="100000"
                    value={newSalesRep.quarterlyRevenue}
                    onChange={(e) => setNewSalesRep({...newSalesRep, quarterlyRevenue: e.target.value})}
                    placeholder="5000000"
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              resetSalesRepForm();
              setShowSalesRepDialog(false);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleCreateSalesRep}
              disabled={!newSalesRep.firstName || !newSalesRep.lastName || !newSalesRep.email || !newSalesRep.phone || !newSalesRep.employeeNumber || isCreatingSalesRep}
            >
              {isCreatingSalesRep ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Créer le Commercial
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sales Representative Details Dialog */}
      <Dialog open={showSalesRepDetails} onOpenChange={setShowSalesRepDetails}>
        <DialogContent className="max-w-6xl">
          <DialogHeader>
            <DialogTitle>
              Profil Commercial - {selectedSalesRep?.firstName} {selectedSalesRep?.lastName}
            </DialogTitle>
            <DialogDescription>
              Informations détaillées et performance du représentant commercial
            </DialogDescription>
          </DialogHeader>

          {selectedSalesRep && (
            <Tabs defaultValue="profile" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="profile">Profil</TabsTrigger>
                <TabsTrigger value="performance">Performance</TabsTrigger>
                <TabsTrigger value="prospects">Prospects</TabsTrigger>
                <TabsTrigger value="activities">Activités</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-4">
                <div className="grid grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Informations Personnelles</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Nom Complet</Label>
                        <p className="text-lg font-semibold">{selectedSalesRep.firstName} {selectedSalesRep.lastName}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">N° Employé</Label>
                        <p>{selectedSalesRep.employeeNumber}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Email</Label>
                        <p>{selectedSalesRep.email}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Téléphone</Label>
                        <p className="flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          {selectedSalesRep.phone}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Informations Professionnelles</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Territoire</Label>
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          {selectedSalesRep.territory}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Date d'Embauche</Label>
                        <p>{new Date(selectedSalesRep.hireDate).toLocaleDateString('fr-FR')}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Superviseur</Label>
                        <p>{selectedSalesRep.supervisor || 'Non assigné'}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Statut</Label>
                        <div>
                          <Badge variant={selectedSalesRep.isActive ? 'default' : 'secondary'}>
                            {selectedSalesRep.isActive ? 'Actif' : 'Inactif'}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="performance" className="space-y-4">
                <div className="grid grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Objectifs</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span>Prospects/Mois:</span>
                        <span className="font-semibold">{selectedSalesRep.targets.monthlyProspects}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>RDV/Mois:</span>
                        <span className="font-semibold">{selectedSalesRep.targets.monthlyAppointments}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Conversions/Mois:</span>
                        <span className="font-semibold">{selectedSalesRep.targets.monthlyConversions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CA/Trimestre:</span>
                        <span className="font-semibold">{(selectedSalesRep.targets.quarterlyRevenue / 1000000).toFixed(1)}M FCFA</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Performance Actuelle</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span>Total Prospects:</span>
                        <span className="font-semibold">{selectedSalesRep.performance.totalProspects}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total RDV:</span>
                        <span className="font-semibold">{selectedSalesRep.performance.totalAppointments}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Conversions:</span>
                        <span className="font-semibold">{selectedSalesRep.performance.totalConversions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Taux de Conversion:</span>
                        <span className="font-semibold">{selectedSalesRep.performance.conversionRate.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CA Total:</span>
                        <span className="font-semibold">{(selectedSalesRep.performance.totalRevenue / 1000000).toFixed(1)}M FCFA</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="prospects" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Prospects Assignés</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {prospects.filter(p => p.commercialId === selectedSalesRep.id).map((prospect) => (
                        <div key={prospect.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{prospect.clientName}</p>
                            <p className="text-sm text-slate-600">{prospect.company}</p>
                          </div>
                          <div className="text-right">
                            <div>{getStatusBadge(prospect.status)}</div>
                            <p className="text-sm text-slate-600">
                              {new Date(prospect.appointmentDate).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="activities" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Activités Récentes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {salesActivities.filter(a => a.salesRepId === selectedSalesRep.id).map((activity) => (
                        <div key={activity.id} className="flex items-start justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium capitalize">{activity.activityType.replace('_', ' ')}</p>
                            <p className="text-sm text-slate-600">{activity.description}</p>
                            <p className="text-xs text-slate-500">
                              {new Date(activity.completedDate).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge variant={activity.outcome === 'successful' ? 'default' : 'secondary'}>
                              {activity.outcome}
                            </Badge>
                            {activity.revenue && (
                              <p className="text-sm font-medium text-green-600 mt-1">
                                {(activity.revenue / 1000).toFixed(0)}k FCFA
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSalesRepDetails(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Prospect Conversion Dialog */}
      <Dialog open={showConversionDialog} onOpenChange={(open) => {
        if (!open) {
          resetConversionForm();
          setSelectedProspectForConversion(null);
        }
        setShowConversionDialog(open);
      }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Convertir Prospect en Patient - {selectedProspectForConversion?.clientName}
            </DialogTitle>
            <DialogDescription>
              Transformer ce prospect en dossier patient complet avec toutes les informations nécessaires
            </DialogDescription>
          </DialogHeader>

          {selectedProspectForConversion && (
            <Tabs defaultValue="patient-info" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="patient-info">Informations Patient</TabsTrigger>
                <TabsTrigger value="insurance">Assurance</TabsTrigger>
                <TabsTrigger value="scheduling">Planification</TabsTrigger>
              </TabsList>

              <TabsContent value="patient-info" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-slate-600">Nom Complet (depuis prospect)</Label>
                    <Input value={selectedProspectForConversion.clientName} disabled className="bg-slate-50" />
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-slate-600">Téléphone (depuis prospect)</Label>
                    <Input value={selectedProspectForConversion.phone} disabled className="bg-slate-50" />
                  </div>

                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={conversionData.email}
                      onChange={(e) => setConversionData({...conversionData, email: e.target.value})}
                      placeholder="patient@email.com"
                    />
                  </div>

                  <div>
                    <Label htmlFor="dateOfBirth">Date de Naissance</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={conversionData.dateOfBirth}
                      onChange={(e) => setConversionData({...conversionData, dateOfBirth: e.target.value})}
                    />
                  </div>

                  <div>
                    <Label htmlFor="city">Ville</Label>
                    <Select
                      value={conversionData.city}
                      onValueChange={(value) => setConversionData({...conversionData, city: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="YAOUNDÉ">YAOUNDÉ</SelectItem>
                        <SelectItem value="DOUALA">DOUALA</SelectItem>
                        <SelectItem value="BAFOUSSAM">BAFOUSSAM</SelectItem>
                        <SelectItem value="KRIBI">KRIBI</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="neighborhood">Quartier</Label>
                    <Input
                      id="neighborhood"
                      value={conversionData.neighborhood}
                      onChange={(e) => setConversionData({...conversionData, neighborhood: e.target.value})}
                      placeholder="Bastos, Bonanjo..."
                    />
                  </div>

                  <div className="col-span-2">
                    <Label htmlFor="address">Adresse Complète</Label>
                    <Textarea
                      id="address"
                      value={conversionData.address}
                      onChange={(e) => setConversionData({...conversionData, address: e.target.value})}
                      placeholder="Adresse complète du patient..."
                      rows={2}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="insurance" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-slate-600">Assurance (depuis prospect)</Label>
                    <Input
                      value={selectedProspectForConversion.insurance || 'Non renseignée'}
                      disabled
                      className="bg-slate-50"
                    />
                  </div>

                  <div>
                    <Label htmlFor="membershipNumber">N° Adhésion</Label>
                    <Input
                      id="membershipNumber"
                      value={conversionData.membershipNumber}
                      onChange={(e) => setConversionData({...conversionData, membershipNumber: e.target.value})}
                      placeholder="Numéro d'adhésion"
                    />
                  </div>

                  <div className="col-span-2">
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-medium text-blue-800 mb-2">Informations d'Assurance</h4>
                      <p className="text-sm text-blue-600">
                        Si le prospect a une assurance, elle sera automatiquement configurée dans le dossier patient.
                        Vous pourrez la modifier ultérieurement dans le module Patients.
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="scheduling" className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="scheduleConsultation"
                      checked={conversionData.scheduleConsultation}
                      onChange={(e) => setConversionData({...conversionData, scheduleConsultation: e.target.checked})}
                      className="rounded border-slate-300"
                    />
                    <Label htmlFor="scheduleConsultation" className="font-medium">
                      Programmer une consultation immédiatement
                    </Label>
                  </div>

                  {conversionData.scheduleConsultation && (
                    <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                      <div>
                        <Label htmlFor="consultationDate">Date de la Consultation</Label>
                        <Input
                          id="consultationDate"
                          type="date"
                          min={new Date().toISOString().split('T')[0]}
                          value={conversionData.consultationDate}
                          onChange={(e) => setConversionData({...conversionData, consultationDate: e.target.value})}
                        />
                      </div>

                      <div>
                        <Label htmlFor="consultationTime">Heure de la Consultation</Label>
                        <Input
                          id="consultationTime"
                          type="time"
                          value={conversionData.consultationTime}
                          onChange={(e) => setConversionData({...conversionData, consultationTime: e.target.value})}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="conversionNotes">Notes de Conversion</Label>
                    <Textarea
                      id="conversionNotes"
                      value={conversionData.conversionNotes}
                      onChange={(e) => setConversionData({...conversionData, conversionNotes: e.target.value})}
                      placeholder="Notes sur la conversion, besoins spécifiques, informations importantes..."
                      rows={3}
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              resetConversionForm();
              setShowConversionDialog(false);
              setSelectedProspectForConversion(null);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleProspectConversion}
              disabled={isConverting}
            >
              {isConverting ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Conversion en cours...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Convertir en Patient
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
