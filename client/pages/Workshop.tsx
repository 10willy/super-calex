import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Plus,
  Search,
  Package,
  CheckCircle,
  Clock,
  Wrench,
  Truck,
  AlertTriangle,
  User,
  Calendar,
  Building,
  Phone,
  CheckSquare,
  XSquare,
  RotateCcw,
  Edit,
  Printer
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
import { useNotifications } from '@/lib/notifications';
import { generateOrderPDF, downloadPDF } from '@/lib/pdf-generator';
import { emitOrderUpdated } from '@/lib/record-events';
import type { LensOrder, Patient, Prescription, Supplier } from '@shared/api';

export default function Workshop() {
  const { user, token } = useAuth();
  const { addNotification } = useNotifications();
  const [lensOrders, setLensOrders] = useState<LensOrder[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<LensOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterSupplier, setFilterSupplier] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'cost' | 'supplier'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [showOrderDetails, setShowOrderDetails] = useState(false);

  // Bulk operations state
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [isPerformingBulkAction, setIsPerformingBulkAction] = useState(false);

  // New order form state
  const [newOrder, setNewOrder] = useState({
    prescriptionId: '',
    supplierId: '',
    expectedDelivery: '',
    cost: '',
    notes: '',
    priority: 'normal' as 'urgent' | 'normal' | 'low'
  });

  // Loading and validation states
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [orderErrors, setOrderErrors] = useState<string[]>([]);
  const [availablePrescriptions, setAvailablePrescriptions] = useState<any[]>([]);

  // Order editing state
  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [editedOrder, setEditedOrder] = useState<Partial<LensOrder>>({});

  // Quick actions state
  const [quickActionOrderId, setQuickActionOrderId] = useState<string | null>(null);

  // Fetch available prescriptions with patient data and costs
  const fetchAvailablePrescriptions = async () => {
    try {
      // Fetch all prescriptions that don't have active lens orders
      const prescriptionsResponse = await fetch('/api/prescriptions?limit=1000', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!prescriptionsResponse.ok) {
        throw new Error('Failed to fetch prescriptions');
      }

      const prescriptionsData = await prescriptionsResponse.json();

      if (prescriptionsData.success) {
        // Filter prescriptions that don't have active lens orders
        const availablePrescriptions = prescriptionsData.data.filter((prescription: any) => {
          const hasActiveLensOrder = prescription.lensOrders && prescription.lensOrders.some((order: any) =>
            !['ready', 'mounted'].includes(order.status)
          );
          return !hasActiveLensOrder;
        });

        // Transform prescriptions to include patient data and estimated cost
        const transformedPrescriptions = await Promise.all(
          availablePrescriptions.map(async (prescription: any) => {
            const patient = prescription.consultation.patient;
            const patientName = `${patient.firstName} ${patient.lastName}`;

            // Try to get estimated cost from payment data if available
            let estimatedCost = null;
            try {
              const paymentsResponse = await fetch(`/api/payments?patientId=${patient.id}`, {
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (paymentsResponse.ok) {
                const paymentsData = await paymentsResponse.json();
                if (paymentsData.success && paymentsData.data.length > 0) {
                  // Find payment for glasses type
                  const glassesPayment = paymentsData.data.find((payment: any) =>
                    payment.type === 'GLASSES'
                  );
                  if (glassesPayment) {
                    estimatedCost = glassesPayment.amount;
                  }
                }
              }
            } catch (error) {
              console.warn('Could not fetch payment data for patient:', patient.id);
            }

            return {
              id: prescription.id,
              patientName,
              patientId: patient.id,
              patientPhone: patient.phone,
              patientAge: patient.age,
              consultationId: prescription.consultation.id,
              doctorName: `${prescription.consultation.doctor.firstName} ${prescription.consultation.doctor.lastName}`,
              createdAt: new Date(prescription.createdAt),
              rightEye: {
                sphere: prescription.rightSphere || 0,
                cylinder: prescription.rightCylinder || 0,
                axis: prescription.rightAxis || 0,
                addition: prescription.rightAddition || 0,
                prism: prescription.rightPrism || 0,
                base: prescription.rightBase || ''
              },
              leftEye: {
                sphere: prescription.leftSphere || 0,
                cylinder: prescription.leftCylinder || 0,
                axis: prescription.leftAxis || 0,
                addition: prescription.leftAddition || 0,
                prism: prescription.leftPrism || 0,
                base: prescription.leftBase || ''
              },
              frameType: prescription.frameType || 'unifocal',
              lensType: prescription.lensType || 'standard',
              specialNotes: prescription.specialNotes || '',
              estimatedCost, // Cost from previous payments if available
              hasExistingOrders: prescription.lensOrders.length > 0
            };
          })
        );

        setAvailablePrescriptions(transformedPrescriptions);
      } else {
        console.error('Failed to fetch prescriptions:', prescriptionsData.error);
        addNotification({
          title: 'Erreur',
          message: 'Impossible de charger les prescriptions',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
      addNotification({
        title: 'Erreur',
        message: 'Erreur lors du chargement des prescriptions',
        type: 'error'
      });
      // Fallback to empty array instead of mock data
      setAvailablePrescriptions([]);
    }
  };

  // Initialize data
  useEffect(() => {
    const initializeData = async () => {
      if (!user || !token) return;

      const mockOrders: LensOrder[] = [
        {
          id: '1',
          prescriptionId: '1',
          supplierId: '1',
          orderDate: new Date('2024-01-19'),
          expectedDelivery: new Date('2024-01-26'),
          receivedDate: new Date('2024-01-24'),
          cost: 195000,
          status: 'verified',
          trackingNumber: 'SIV2024012345',
          notes: 'Commande urgent - patient VIP. Verres progressifs avec traitement anti-reflet.',
          technicianId: user?.id,
          createdAt: new Date('2024-01-19'),
          updatedAt: new Date('2024-01-24'),
          priority: 'urgent'
        } as LensOrder & { priority: string },
        {
          id: '2',
          prescriptionId: '2',
          supplierId: '2',
          orderDate: new Date('2024-01-22'),
          expectedDelivery: new Date('2024-01-29'),
          cost: 225000,
          status: 'shipped',
          trackingNumber: 'ETR2024012346',
          notes: 'Verres haute précision avec prisme.',
          createdAt: new Date('2024-01-22'),
          updatedAt: new Date('2024-01-23'),
          priority: 'normal'
        } as LensOrder & { priority: string },
        {
          id: '3',
          prescriptionId: '3',
          supplierId: '1',
          orderDate: new Date('2024-01-23'),
          expectedDelivery: new Date('2024-01-30'),
          cost: 125000,
          status: 'in_production',
          trackingNumber: 'SIV2024012347',
          notes: 'Commande standard - verres unifocaux.',
          createdAt: new Date('2024-01-23'),
          updatedAt: new Date('2024-01-23'),
          priority: 'low'
        } as LensOrder & { priority: string },
        {
          id: '4',
          prescriptionId: '4',
          supplierId: '1',
          orderDate: new Date('2024-01-24'),
          cost: 168000,
          status: 'received',
          trackingNumber: 'SIV2024012348',
          notes: 'Verres bifocaux - contrôle qualité nécessaire.',
          receivedDate: new Date('2024-01-25'),
          createdAt: new Date('2024-01-24'),
          updatedAt: new Date('2024-01-25'),
          priority: 'normal'
        } as LensOrder & { priority: string }
      ];

      // Initialize with mock orders, then try to load from API
      setLensOrders(mockOrders);
      await fetchPatients();
      fetchSuppliers();
      await fetchAvailablePrescriptions();
      // Try to load real lens orders from API
      await fetchLensOrders();
      setIsLoading(false);
    };

    initializeData();
  }, [user, token]);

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

  const fetchLensOrders = async () => {
    try {
      const response = await fetch('/api/lens-orders', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        // Transform the orders to include priority if available
        const ordersWithPriority = data.data.map((order: any) => ({
          ...order,
          priority: order.priority || 'normal'
        }));
        setLensOrders(ordersWithPriority);
      } else {
        console.warn('Failed to fetch lens orders from API, using mock data');
        // Keep existing mock data if API fails
      }
    } catch (error) {
      console.error('Error fetching lens orders:', error);
      // Keep existing mock data if API fails
    }
  };

  const fetchSuppliers = async () => {
    try {
      // Try to fetch from API first
      const response = await fetch('/api/suppliers', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSuppliers(data.data || []);
          return;
        }
      }
    } catch (error) {
      console.error('Error fetching suppliers from API:', error);
    }

    // Fallback to mock suppliers data - SIVO et Verre en Franc
    const mockSuppliers: Supplier[] = [
      {
        id: '1',
        name: 'SIVO',
        contact: 'Service Commercial SIVO',
        email: 'commandes@sivo.cm',
        phone: '+237 233 42 12 34',
        address: 'Zone Industrielle, Douala, Cameroun',
        specialties: ['Verres progressifs', 'Anti-reflet', 'Verres correcteurs', 'Verres bifocaux'],
        isActive: true,
      },
      {
        id: '2',
        name: 'Verre en Franc',
        contact: 'Import International Verres',
        email: 'commandes@verreenfranc.cm',
        phone: '+237 233 45 67 89',
        address: 'Quartier Bastos, Yaoundé, Cameroun',
        specialties: ['Verres haute précision', 'Traitements spéciaux', 'Verres photochromiques', 'Verres spécialisés'],
        isActive: true,
      }
    ];
    setSuppliers(mockSuppliers);
  };

  const getPatientName = (prescriptionId: string): string => {
    // In real app, would fetch prescription then patient
    const patientMapping: Record<string, string> = {
      '1': 'Marie Dupont',
      '2': 'Jean Martin',
      '3': 'Sophie Moreau',
      '4': 'Pierre Lambert'
    };
    return patientMapping[prescriptionId] || 'Patient inconnu';
  };

  const getSupplierName = (supplierId: string): string => {
    const supplier = suppliers.find(s => s.id === supplierId);
    return supplier?.name || 'Fournisseur inconnu';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      ordered: { label: 'Commandé', className: 'bg-blue-100 text-blue-800 border-blue-200', icon: Package },
      in_production: { label: 'Production', className: 'bg-orange-100 text-orange-800 border-orange-200', icon: Wrench },
      shipped: { label: 'Expédié', className: 'bg-purple-100 text-purple-800 border-purple-200', icon: Truck },
      received: { label: 'Reçu', className: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: CheckCircle },
      verified: { label: 'Vérifié', className: 'bg-teal-100 text-teal-800 border-teal-200', icon: CheckSquare },
      mounted: { label: 'Monté', className: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: Wrench },
      ready: { label: 'Prêt', className: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.ordered;
    const IconComponent = config.icon;

    return (
      <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border shadow-sm ${config.className}`}>
        <IconComponent className="h-3 w-3" />
        {config.label}
      </div>
    );
  };

  const filteredAndSortedOrders = lensOrders
    .filter(order => {
      const patientName = getPatientName(order.prescriptionId).toLowerCase();
      const supplierName = getSupplierName(order.supplierId).toLowerCase();
      const matchesSearch =
        patientName.includes(searchTerm.toLowerCase()) ||
        supplierName.includes(searchTerm.toLowerCase()) ||
        order.trackingNumber?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatusFilter =
        filterStatus === 'all' || order.status === filterStatus;

      const matchesPriorityFilter =
        filterPriority === 'all' || (order as any).priority === filterPriority;

      const matchesSupplierFilter =
        filterSupplier === 'all' || order.supplierId === filterSupplier;

      return matchesSearch && matchesStatusFilter && matchesPriorityFilter && matchesSupplierFilter;
    })
    .sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case 'date':
          aValue = new Date(a.orderDate).getTime();
          bValue = new Date(b.orderDate).getTime();
          break;
        case 'priority':
          const priorityOrder = { urgent: 3, normal: 2, low: 1 };
          aValue = priorityOrder[(a as any).priority as keyof typeof priorityOrder] || 2;
          bValue = priorityOrder[(b as any).priority as keyof typeof priorityOrder] || 2;
          break;
        case 'cost':
          aValue = a.cost;
          bValue = b.cost;
          break;
        case 'supplier':
          aValue = getSupplierName(a.supplierId);
          bValue = getSupplierName(b.supplierId);
          break;
        default:
          return 0;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  // Bulk operations functions
  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds(prev =>
      prev.includes(orderId)
        ? prev.filter(id => id !== orderId)
        : [...prev, orderId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedOrderIds.length === filteredAndSortedOrders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(filteredAndSortedOrders.map(order => order.id));
    }
  };

  const clearSelection = () => {
    setSelectedOrderIds([]);
    setShowBulkActions(false);
  };

  const performBulkStatusUpdate = async (newStatus: string) => {
    if (selectedOrderIds.length === 0) return;

    try {
      setIsPerformingBulkAction(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      setLensOrders(prev =>
        prev.map(order =>
          selectedOrderIds.includes(order.id)
            ? { ...order, status: newStatus as any, updatedAt: new Date() }
            : order
        )
      );

      addNotification({
        title: 'Mise à jour en lot effectuée',
        message: `${selectedOrderIds.length} commande(s) mise(s) à jour avec le statut: ${newStatus}`,
        type: 'success',
        actionUrl: '/workshop',
        actionLabel: 'Voir l\'atelier'
      });

      clearSelection();
    } catch (error) {
      console.error('Error performing bulk action:', error);
      addNotification({
        title: 'Erreur',
        message: 'Erreur lors de la mise à jour en lot',
        type: 'error'
      });
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  const quickStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      setQuickActionOrderId(orderId);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      updateOrderStatus(orderId, newStatus);
    } finally {
      setQuickActionOrderId(null);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-700 bg-red-100 border-red-300 shadow-sm';
      case 'low':
        return 'text-green-700 bg-green-100 border-green-300 shadow-sm';
      default:
        return 'text-blue-700 bg-blue-100 border-blue-300 shadow-sm';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return <AlertTriangle className="h-3 w-3" />;
      case 'low':
        return <CheckCircle className="h-3 w-3" />;
      default:
        return <Clock className="h-3 w-3" />;
    }
  };

  const updateOrderStatus = (orderId: string, newStatus: string) => {
    setLensOrders(prev => 
      prev.map(order => 
        order.id === orderId 
          ? { ...order, status: newStatus as any, updatedAt: new Date() }
          : order
      )
    );

    // Add notification
    const order = lensOrders.find(o => o.id === orderId);
    if (order) {
      addNotification({
        title: 'Statut de commande mis à jour',
        message: `Commande ${order.trackingNumber} marquée comme ${newStatus}`,
        type: 'success',
        actionUrl: '/workshop',
        actionLabel: 'Voir l\'atelier'
      });
    }
  };

  const markAsReceived = (orderId: string) => {
    setLensOrders(prev =>
      prev.map(order =>
        order.id === orderId
          ? { ...order, status: 'received', receivedDate: new Date(), updatedAt: new Date() }
          : order
      )
    );
  };

  const validateOrderForm = (): boolean => {
    const errors: string[] = [];

    // Required field validation
    if (!newOrder.prescriptionId) {
      errors.push('Veuillez sélectionner une prescription');
    }

    if (!newOrder.supplierId) {
      errors.push('Veuillez sélectionner un fournisseur');
    }

    if (!newOrder.cost || parseFloat(newOrder.cost) <= 0) {
      errors.push('Le coût doit être supérieur à 0');
    }

    if (!newOrder.expectedDelivery) {
      errors.push('Veuillez indiquer une date de livraison prévue');
    }

    // Business logic validation
    const deliveryDate = new Date(newOrder.expectedDelivery);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (deliveryDate < today) {
      errors.push('La date de livraison ne peut pas être dans le passé');
    }

    // Check if prescription already has an active order
    const existingOrder = lensOrders.find(order =>
      order.prescriptionId === newOrder.prescriptionId &&
      !['ready', 'mounted'].includes(order.status)
    );

    if (existingOrder) {
      errors.push('Cette prescription a déjà une commande en cours');
    }

    setOrderErrors(errors);
    return errors.length === 0;
  };

  const resetOrderForm = () => {
    setNewOrder({
      prescriptionId: '',
      supplierId: '',
      expectedDelivery: '',
      cost: '',
      notes: '',
      priority: 'normal'
    });
    setOrderErrors([]);
  };

  const updateOrderForm = (updates: Partial<typeof newOrder>) => {
    const updatedOrder = { ...newOrder, ...updates };

    // Auto-fill cost when prescription is selected and has estimated cost
    if (updates.prescriptionId && !newOrder.cost) {
      const prescription = availablePrescriptions.find(p => p.id === updates.prescriptionId);
      if (prescription?.estimatedCost) {
        updatedOrder.cost = prescription.estimatedCost.toString();
      }
    }

    setNewOrder(updatedOrder);
    // Clear errors when user starts editing
    if (orderErrors.length > 0) {
      setOrderErrors([]);
    }
  };

  const createOrder = async () => {
    if (!validateOrderForm()) {
      return;
    }

    try {
      setIsCreatingOrder(true);
      setOrderErrors([]);

      const prescription = availablePrescriptions.find(p => p.id === newOrder.prescriptionId);
      const supplier = suppliers.find(s => s.id === newOrder.supplierId);

      // Préparer les données pour l'API
      const orderPayload = {
        prescriptionId: newOrder.prescriptionId,
        supplierId: newOrder.supplierId,
        expectedDelivery: new Date(newOrder.expectedDelivery).toISOString(),
        cost: parseFloat(newOrder.cost),
        notes: newOrder.notes,
        priority: newOrder.priority || 'normal'
      };

      // Appeler l'API pour créer la commande
      const response = await fetch('/api/lens-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orderPayload)
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Erreur lors de la création de la commande');
      }

      const createdOrder = result.data;

      // Recharger la liste des commandes depuis la base de données
      await fetchLensOrders();

      // Emit event for dashboard update
      const selectedPatientObj = patients.find(p => p.id === prescription?.patientId);
      if (selectedPatientObj && prescription && createdOrder) {
        emitOrderUpdated({
          id: createdOrder.id,
          patientId: selectedPatientObj.id,
          patientName: `${selectedPatientObj.firstName} ${selectedPatientObj.lastName}`,
          trackingNumber: createdOrder.trackingNumber,
          status: createdOrder.status
        });
      }

      // Remove prescription from available list
      setAvailablePrescriptions(prev =>
        prev.filter(p => p.id !== newOrder.prescriptionId)
      );

      resetOrderForm();
      setShowOrderDialog(false);

      addNotification({
        title: 'Commande créée',
        message: `Commande ${createdOrder.trackingNumber || 'N/A'} créée pour ${prescription?.patientName}`,
        type: 'success',
        actionUrl: '/workshop',
        actionLabel: 'Voir l\'atelier'
      });

    } catch (error) {
      console.error('Error creating order:', error);
      setOrderErrors([error.message || 'Erreur lors de la création de la commande. Veuillez réessayer.']);
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const startEditingOrder = (order: LensOrder) => {
    setEditedOrder({
      expectedDelivery: order.expectedDelivery,
      cost: order.cost,
      notes: order.notes,
      priority: order.priority || 'normal'
    });
    setIsEditingOrder(true);
  };

  const cancelEditingOrder = () => {
    setEditedOrder({});
    setIsEditingOrder(false);
    setOrderErrors([]);
  };

  const saveOrder = async () => {
    if (!selectedOrder) return;

    try {
      setIsSavingOrder(true);
      setOrderErrors([]);

      // Validate edited fields
      const errors: string[] = [];

      if (editedOrder.cost && editedOrder.cost <= 0) {
        errors.push('Le coût doit être supérieur à 0');
      }

      if (editedOrder.expectedDelivery) {
        const deliveryDate = new Date(editedOrder.expectedDelivery);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (deliveryDate < today) {
          errors.push('La date de livraison ne peut pas être dans le passé');
        }
      }

      if (errors.length > 0) {
        setOrderErrors(errors);
        return;
      }

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));

      // Update the order
      const updatedOrder = {
        ...selectedOrder,
        ...editedOrder,
        updatedAt: new Date()
      };

      // Update in the orders list
      setLensOrders(prev =>
        prev.map(order =>
          order.id === selectedOrder.id ? updatedOrder : order
        )
      );

      setSelectedOrder(updatedOrder);
      setIsEditingOrder(false);
      setEditedOrder({});

      addNotification({
        title: 'Commande mise à jour',
        message: `Commande ${selectedOrder.trackingNumber} mise à jour avec succès`,
        type: 'success',
        actionUrl: '/workshop',
        actionLabel: 'Voir l\'atelier'
      });

    } catch (error) {
      console.error('Error saving order:', error);
      setOrderErrors(['Erreur lors de la sauvegarde. Veuillez réessayer.']);
    } finally {
      setIsSavingOrder(false);
    }
  };

  const generateOrderPDFHandler = async () => {
    if (!selectedOrder) return;

    try {
      setIsGeneratingPDF(true);

      // Get patient info (mock data for this example)
      const patientData = {
        id: '1',
        firstName: getPatientName(selectedOrder.prescriptionId).split(' ')[0] || 'Patient',
        lastName: getPatientName(selectedOrder.prescriptionId).split(' ')[1] || 'Inconnu',
        phone: '+237 6 91 23 45 67',
        city: 'YAOUNDÉ',
        email: 'patient@example.com',
        isInsured: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Get prescription data (mock data)
      const prescriptionData = availablePrescriptions.find(p => p.id === selectedOrder.prescriptionId) || {
        id: selectedOrder.prescriptionId,
        consultationId: '1',
        rightEye: { sphere: -2.0, cylinder: -0.5, axis: 90, addition: 0 },
        leftEye: { sphere: -2.25, cylinder: -0.75, axis: 85, addition: 0 },
        frameType: 'unifocal',
        lensType: 'anti-reflet',
        createdAt: new Date()
      };

      // Get supplier data
      const supplier = suppliers.find(s => s.id === selectedOrder.supplierId);
      if (!supplier) {
        throw new Error('Fournisseur introuvable');
      }

      // Generate PDF
      const pdfData = generateOrderPDF(selectedOrder, patientData, prescriptionData, supplier);
      const filename = `commande-${selectedOrder.trackingNumber}-${new Date().toISOString().split('T')[0]}.pdf`;

      downloadPDF(pdfData, filename);

      addNotification({
        title: 'PDF généré',
        message: `Bon de commande généré: ${filename}`,
        type: 'success'
      });

    } catch (error) {
      console.error('Error generating PDF:', error);
      addNotification({
        title: 'Erreur PDF',
        message: 'Erreur lors de la génération du PDF',
        type: 'error'
      });
    } finally {
      setIsGeneratingPDF(false);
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
                  <p className="text-xs text-slate-500">Atelier Technique</p>
                </div>
              </div>
            </div>
            
            <Button onClick={() => {
              resetOrderForm();
              setShowOrderDialog(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Commande
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Rechercher par patient, fournisseur ou numéro de suivi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous statuts</SelectItem>
                <SelectItem value="ordered">Commandé</SelectItem>
                <SelectItem value="in_production">En production</SelectItem>
                <SelectItem value="shipped">Expédié</SelectItem>
                <SelectItem value="received">Reçu</SelectItem>
                <SelectItem value="verified">Vérifié</SelectItem>
                <SelectItem value="mounted">Monté</SelectItem>
                <SelectItem value="ready">Prêt</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Priorité" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes priorités</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="low">Faible</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterSupplier} onValueChange={setFilterSupplier}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Fournisseur" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous fournisseurs</SelectItem>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sorting and Bulk Actions */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium">Trier par:</Label>
              <Select value={sortBy} onValueChange={(value) => setSortBy(value as any)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="priority">Priorité</SelectItem>
                  <SelectItem value="cost">Coût</SelectItem>
                  <SelectItem value="supplier">Fournisseur</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </Button>
            </div>

            {selectedOrderIds.length > 0 && (
              <div className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <span className="text-sm font-medium text-blue-800">
                  {selectedOrderIds.length} commande(s) sélectionnée(s)
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowBulkActions(!showBulkActions)}
                >
                  Actions en lot
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={clearSelection}
                >
                  <XSquare className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Bulk Actions Panel */}
          {showBulkActions && selectedOrderIds.length > 0 && (
            <Card className="p-4 bg-blue-50 border-blue-200">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => performBulkStatusUpdate('verified')}
                  disabled={isPerformingBulkAction}
                >
                  <CheckSquare className="h-4 w-4 mr-1" />
                  Marquer comme vérifié
                </Button>
                <Button
                  size="sm"
                  onClick={() => performBulkStatusUpdate('mounted')}
                  disabled={isPerformingBulkAction}
                >
                  <Wrench className="h-4 w-4 mr-1" />
                  Marquer comme monté
                </Button>
                <Button
                  size="sm"
                  onClick={() => performBulkStatusUpdate('ready')}
                  disabled={isPerformingBulkAction}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Marquer comme prêt
                </Button>
                {isPerformingBulkAction && (
                  <div className="flex items-center text-sm text-blue-600">
                    <Clock className="h-4 w-4 mr-1 animate-spin" />
                    Mise à jour en cours...
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Package className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Total Commandes</p>
                  <p className="text-2xl font-bold text-slate-900">{lensOrders.length}</p>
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
                    {lensOrders.filter(o => ['ordered', 'in_production', 'shipped'].includes(o.status)).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Wrench className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">À traiter</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {lensOrders.filter(o => ['received', 'verified'].includes(o.status)).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Terminées</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {lensOrders.filter(o => o.status === 'ready').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle>Commandes de Verres</CardTitle>
            <CardDescription>
              Suivez la production et le montage des verres optiques
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={filteredAndSortedOrders.length > 0 && selectedOrderIds.length === filteredAndSortedOrders.length}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300"
                    />
                  </TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Priorité</TableHead>
                  <TableHead>Date Commande</TableHead>
                  <TableHead>Livraison Prévue</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Suivi</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedOrders.map((order) => (
                  <TableRow key={order.id} className={selectedOrderIds.includes(order.id) ? 'bg-blue-50' : ''}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedOrderIds.includes(order.id)}
                        onChange={() => toggleOrderSelection(order.id)}
                        className="rounded border-slate-300"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-slate-400" />
                        <span className="font-medium">
                          {getPatientName(order.prescriptionId)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Building className="h-4 w-4 mr-2 text-slate-400" />
                        <span className="text-sm">
                          {getSupplierName(order.supplierId)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(order.status)}
                    </TableCell>
                    <TableCell>
                      {(order as any).priority && (
                        <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor((order as any).priority)}`}>
                          {getPriorityIcon((order as any).priority)}
                          {(order as any).priority === 'urgent' ? 'Urgent' : (order as any).priority === 'low' ? 'Faible' : 'Normal'}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(order.orderDate).toLocaleDateString('fr-FR')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {order.expectedDelivery ?
                          new Date(order.expectedDelivery).toLocaleDateString('fr-FR') :
                          'Non définie'
                        }
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">
                        {order.cost.toLocaleString('fr-FR')} FCFA
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-mono">
                        {order.trackingNumber || '-'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-1">
                        {/* Quick Action Buttons */}
                        {order.status === 'shipped' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => quickStatusUpdate(order.id, 'received')}
                            disabled={quickActionOrderId === order.id}
                          >
                            {quickActionOrderId === order.id ? (
                              <Clock className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        {order.status === 'received' && (
                          <Button
                            size="sm"
                            onClick={() => quickStatusUpdate(order.id, 'verified')}
                            disabled={quickActionOrderId === order.id}
                          >
                            {quickActionOrderId === order.id ? (
                              <Clock className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckSquare className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        {order.status === 'verified' && (
                          <Button
                            size="sm"
                            onClick={() => quickStatusUpdate(order.id, 'mounted')}
                            disabled={quickActionOrderId === order.id}
                          >
                            {quickActionOrderId === order.id ? (
                              <Clock className="h-4 w-4 animate-spin" />
                            ) : (
                              <Wrench className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        {order.status === 'mounted' && (
                          <Button
                            size="sm"
                            onClick={() => quickStatusUpdate(order.id, 'ready')}
                            disabled={quickActionOrderId === order.id}
                          >
                            {quickActionOrderId === order.id ? (
                              <Clock className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedOrder(order);
                            setShowOrderDetails(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredAndSortedOrders.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Aucune commande trouvée</p>
                {(searchTerm || filterStatus !== 'all' || filterPriority !== 'all' || filterSupplier !== 'all') && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      setSearchTerm('');
                      setFilterStatus('all');
                      setFilterPriority('all');
                      setFilterSupplier('all');
                    }}
                  >
                    Effacer les filtres
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* New Order Dialog */}
      <Dialog open={showOrderDialog} onOpenChange={(open) => {
        if (!open && !isCreatingOrder) {
          resetOrderForm();
        }
        setShowOrderDialog(open);
      }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Nouvelle Commande de Verres</DialogTitle>
            <DialogDescription>
              Créer une commande pour une prescription existante. Les champs marqués d'un * sont obligatoires.
            </DialogDescription>
          </DialogHeader>

          {orderErrors.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center mb-2">
                <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                <span className="text-sm font-medium text-red-800">Erreurs de validation :</span>
              </div>
              <ul className="text-sm text-red-700 space-y-1">
                {orderErrors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="prescription">Prescription *</Label>
              <Select
                value={newOrder.prescriptionId}
                onValueChange={(value) => updateOrderForm({ prescriptionId: value })}
                disabled={isCreatingOrder}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une prescription" />
                </SelectTrigger>
                <SelectContent>
                  {availablePrescriptions.length === 0 ? (
                    <SelectItem value="no-prescriptions" disabled>
                      Aucune prescription disponible pour nouvelle commande
                    </SelectItem>
                  ) : (
                    availablePrescriptions.map((prescription) => (
                      <SelectItem key={prescription.id} value={prescription.id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{prescription.patientName}</span>
                          <div className="text-xs text-slate-600">
                            <div>{prescription.frameType} - {prescription.lensType}</div>
                            <div>Tél: {prescription.patientPhone} | Âge: {prescription.patientAge}ans</div>
                            <div>Dr. {prescription.doctorName} - {new Date(prescription.createdAt).toLocaleDateString('fr-FR')}</div>
                            {prescription.estimatedCost && (
                              <div className="text-green-600 font-medium">Coût estimé: {prescription.estimatedCost.toLocaleString('fr-FR')} FCFA</div>
                            )}
                          </div>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="supplier">Fournisseur *</Label>
              <Select
                value={newOrder.supplierId}
                onValueChange={(value) => updateOrderForm({ supplierId: value })}
                disabled={isCreatingOrder}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un fournisseur" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{supplier.name}</span>
                        <span className="text-xs text-slate-600">
                          {supplier.specialties.slice(0, 2).join(', ')}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Priorité</Label>
              <Select
                value={newOrder.priority}
                onValueChange={(value) => updateOrderForm({ priority: value as any })}
                disabled={isCreatingOrder}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner la priorité" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="urgent">
                    <div className="flex items-center">
                      <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                      Urgent
                    </div>
                  </SelectItem>
                  <SelectItem value="normal">
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 text-blue-600 mr-2" />
                      Normal
                    </div>
                  </SelectItem>
                  <SelectItem value="low">
                    <div className="flex items-center">
                      <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                      Faible
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="expectedDelivery">Date de Livraison Prévue *</Label>
              <Input
                id="expectedDelivery"
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={newOrder.expectedDelivery}
                onChange={(e) => updateOrderForm({ expectedDelivery: e.target.value })}
                disabled={isCreatingOrder}
              />
            </div>

            <div>
              <Label htmlFor="cost">Coût (FCFA) *</Label>
              <Input
                id="cost"
                type="number"
                step="1000"
                min="0"
                value={newOrder.cost}
                onChange={(e) => updateOrderForm({ cost: e.target.value })}
                placeholder={(() => {
                  const prescription = availablePrescriptions.find(p => p.id === newOrder.prescriptionId);
                  return prescription?.estimatedCost ? prescription.estimatedCost.toString() : "125000";
                })()}
                disabled={isCreatingOrder}
              />
              {(() => {
                const prescription = availablePrescriptions.find(p => p.id === newOrder.prescriptionId);
                if (prescription?.estimatedCost && !newOrder.cost) {
                  return (
                    <div className="mt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => updateOrderForm({ cost: prescription.estimatedCost.toString() })}
                        disabled={isCreatingOrder}
                      >
                        Utiliser le coût estimé: {prescription.estimatedCost.toLocaleString('fr-FR')} FCFA
                      </Button>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            <div className="col-span-2">
              <Label htmlFor="notes">Notes et Instructions</Label>
              <Textarea
                id="notes"
                value={newOrder.notes}
                onChange={(e) => updateOrderForm({ notes: e.target.value })}
                placeholder="Instructions spéciales, priorités, remarques pour le fournisseur..."
                rows={3}
                disabled={isCreatingOrder}
              />
            </div>

            {/* Prescription Details Preview */}
            {newOrder.prescriptionId && (
              <div className="col-span-2">
                <Label>Détails de la Prescription</Label>
                <div className="p-3 bg-slate-50 border rounded-lg">
                  {(() => {
                    const prescription = availablePrescriptions.find(p => p.id === newOrder.prescriptionId);
                    if (!prescription) return null;

                    return (
                      <div className="space-y-4 text-sm">
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <h4 className="font-medium mb-2 text-blue-800">Informations Patient</h4>
                          <div className="space-y-1">
                            <div><strong>Nom:</strong> {prescription.patientName}</div>
                            <div><strong>Téléphone:</strong> {prescription.patientPhone}</div>
                            <div><strong>Âge:</strong> {prescription.patientAge} ans</div>
                            <div><strong>Médecin:</strong> Dr. {prescription.doctorName}</div>
                            {prescription.estimatedCost && (
                              <div><strong>Coût estimé précédent:</strong> {prescription.estimatedCost.toLocaleString('fr-FR')} FCFA</div>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-medium mb-2">Œil Droit (OD)</h4>
                            <div className="space-y-1">
                              <div>Sphère: {prescription.rightEye.sphere}</div>
                              <div>Cylindre: {prescription.rightEye.cylinder}</div>
                              <div>Axe: {prescription.rightEye.axis}°</div>
                              {prescription.rightEye.addition > 0 && (
                                <div>Addition: {prescription.rightEye.addition}</div>
                              )}
                              {prescription.rightEye.prism > 0 && (
                                <div>Prisme: {prescription.rightEye.prism} ({prescription.rightEye.base})</div>
                              )}
                            </div>
                          </div>
                          <div>
                            <h4 className="font-medium mb-2">Œil Gauche (OG)</h4>
                            <div className="space-y-1">
                              <div>Sphère: {prescription.leftEye.sphere}</div>
                              <div>Cylindre: {prescription.leftEye.cylinder}</div>
                              <div>Axe: {prescription.leftEye.axis}°</div>
                              {prescription.leftEye.addition > 0 && (
                                <div>Addition: {prescription.leftEye.addition}</div>
                              )}
                              {prescription.leftEye.prism > 0 && (
                                <div>Prisme: {prescription.leftEye.prism} ({prescription.leftEye.base})</div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="pt-2 border-t">
                          <div><strong>Type de monture:</strong> {prescription.frameType}</div>
                          <div><strong>Type de verres:</strong> {prescription.lensType}</div>
                          {prescription.specialNotes && (
                            <div><strong>Notes spéciales:</strong> {prescription.specialNotes}</div>
                          )}
                          {prescription.hasExistingOrders && (
                            <div className="text-orange-600 mt-2">
                              <strong>⚠️ Cette prescription a des commandes précédentes</strong>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                resetOrderForm();
                setShowOrderDialog(false);
              }}
              disabled={isCreatingOrder}
            >
              Annuler
            </Button>
            <Button
              onClick={createOrder}
              disabled={!newOrder.prescriptionId || !newOrder.supplierId || !newOrder.cost || !newOrder.expectedDelivery || isCreatingOrder}
            >
              {isCreatingOrder ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <Package className="h-4 w-4 mr-2" />
                  Créer la commande
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Details Dialog */}
      <Dialog open={showOrderDetails} onOpenChange={setShowOrderDetails}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Commande {selectedOrder?.trackingNumber} - {selectedOrder && getPatientName(selectedOrder.prescriptionId)}
            </DialogTitle>
            <DialogDescription>
              Détails de la commande et suivi de production
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="details">Détails</TabsTrigger>
                <TabsTrigger value="tracking">Suivi</TabsTrigger>
                <TabsTrigger value="actions">Actions</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4">
                {orderErrors.length > 0 && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center mb-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                      <span className="text-sm font-medium text-red-800">Erreurs de validation :</span>
                    </div>
                    <ul className="text-sm text-red-700 space-y-1">
                      {orderErrors.map((error, index) => (
                        <li key={index}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center justify-between">
                        Informations Commande
                        {!isEditingOrder && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEditingOrder(selectedOrder)}
                            disabled={isSavingOrder}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Modifier
                          </Button>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div><strong>Patient:</strong> {getPatientName(selectedOrder.prescriptionId)}</div>
                      <div><strong>Fournisseur:</strong> {getSupplierName(selectedOrder.supplierId)}</div>
                      <div><strong>N° Suivi:</strong> <span className="font-mono">{selectedOrder.trackingNumber}</span></div>

                      <div className="space-y-2">
                        <Label><strong>Montant (FCFA):</strong></Label>
                        {isEditingOrder ? (
                          <Input
                            type="number"
                            step="1000"
                            min="0"
                            value={editedOrder.cost || selectedOrder.cost}
                            onChange={(e) => setEditedOrder({...editedOrder, cost: parseFloat(e.target.value) || 0})}
                            disabled={isSavingOrder}
                          />
                        ) : (
                          <div>{selectedOrder.cost.toLocaleString('fr-FR')} FCFA</div>
                        )}
                      </div>

                      <div><strong>Statut:</strong> {getStatusBadge(selectedOrder.status)}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Dates et Priorité</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div><strong>Commande:</strong> {new Date(selectedOrder.orderDate).toLocaleDateString('fr-FR')}</div>

                      <div className="space-y-2">
                        <Label><strong>Livraison prévue:</strong></Label>
                        {isEditingOrder ? (
                          <Input
                            type="date"
                            min={new Date().toISOString().split('T')[0]}
                            value={editedOrder.expectedDelivery ? new Date(editedOrder.expectedDelivery).toISOString().split('T')[0] : (selectedOrder.expectedDelivery ? new Date(selectedOrder.expectedDelivery).toISOString().split('T')[0] : '')}
                            onChange={(e) => setEditedOrder({...editedOrder, expectedDelivery: new Date(e.target.value)})}
                            disabled={isSavingOrder}
                          />
                        ) : (
                          <div>{selectedOrder.expectedDelivery ? new Date(selectedOrder.expectedDelivery).toLocaleDateString('fr-FR') : 'Non définie'}</div>
                        )}
                      </div>

                      {selectedOrder.receivedDate && (
                        <div><strong>Reçu le:</strong> {new Date(selectedOrder.receivedDate).toLocaleDateString('fr-FR')}</div>
                      )}
                      <div><strong>Dernière MAJ:</strong> {new Date(selectedOrder.updatedAt).toLocaleDateString('fr-FR')}</div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Notes et Instructions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isEditingOrder ? (
                      <Textarea
                        value={editedOrder.notes !== undefined ? editedOrder.notes : selectedOrder.notes}
                        onChange={(e) => setEditedOrder({...editedOrder, notes: e.target.value})}
                        placeholder="Notes et instructions spéciales..."
                        rows={4}
                        disabled={isSavingOrder}
                      />
                    ) : (
                      <p className="text-sm">{selectedOrder.notes || 'Aucune note'}</p>
                    )}
                  </CardContent>
                </Card>

                {isEditingOrder && (
                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={saveOrder}
                      disabled={isSavingOrder}
                    >
                      {isSavingOrder ? (
                        <>
                          <Clock className="h-4 w-4 mr-2 animate-spin" />
                          Sauvegarde...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Sauvegarder
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={cancelEditingOrder}
                      disabled={isSavingOrder}
                    >
                      <XSquare className="h-4 w-4 mr-2" />
                      Annuler
                    </Button>
                  </div>
                )}

                {!isEditingOrder && (
                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={generateOrderPDFHandler}
                      disabled={isGeneratingPDF}
                      variant="outline"
                    >
                      {isGeneratingPDF ? (
                        <>
                          <Clock className="h-4 w-4 mr-2 animate-spin" />
                          Génération...
                        </>
                      ) : (
                        <>
                          <Printer className="h-4 w-4 mr-2" />
                          Générer PDF
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="tracking" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Progression de la Commande</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Order progression timeline */}
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <div className="bg-blue-100 p-2 rounded-full">
                            <Package className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium">Commande passée</p>
                            <p className="text-sm text-slate-600">
                              {new Date(selectedOrder.orderDate).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                        </div>
                        
                        {selectedOrder.receivedDate && (
                          <div className="flex items-center space-x-3">
                            <div className="bg-green-100 p-2 rounded-full">
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </div>
                            <div>
                              <p className="font-medium">Commande reçue</p>
                              <p className="text-sm text-slate-600">
                                {new Date(selectedOrder.receivedDate).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                          </div>
                        )}
                        
                        {['verified', 'mounted', 'ready'].includes(selectedOrder.status) && (
                          <div className="flex items-center space-x-3">
                            <div className="bg-purple-100 p-2 rounded-full">
                              <CheckSquare className="h-4 w-4 text-purple-600" />
                            </div>
                            <div>
                              <p className="font-medium">Contrôle qualité effectué</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="actions" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Actions Disponibles</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {selectedOrder.status === 'received' && (
                          <Button 
                            size="sm" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'verified')}
                          >
                            <CheckSquare className="h-4 w-4 mr-1" />
                            Marquer comme vérifié
                          </Button>
                        )}
                        {selectedOrder.status === 'verified' && (
                          <Button 
                            size="sm" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'mounted')}
                          >
                            <Wrench className="h-4 w-4 mr-1" />
                            Commencer le montage
                          </Button>
                        )}
                        {selectedOrder.status === 'mounted' && (
                          <Button 
                            size="sm" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'ready')}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Marquer comme prêt
                          </Button>
                        )}
                        <Button size="sm" variant="outline">
                          <Phone className="h-4 w-4 mr-1" />
                          Contacter le patient
                        </Button>
                      </div>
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
