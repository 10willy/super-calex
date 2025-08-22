import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Calendar, 
  Download, 
  Eye, 
  Filter, 
  Package, 
  TrendingUp,
  Clock,
  DollarSign,
  FileText,
  AlertCircle
} from 'lucide-react';
import { safeFetch } from '@/lib/error-handling';

interface LensOrder {
  id: string;
  orderDate: string;
  receivedDate?: string;
  expectedDelivery?: string;
  cost: number;
  status: string;
  trackingNumber?: string;
  notes?: string;
  prescription: {
    consultation: {
      patient: {
        firstName: string;
        lastName: string;
        phone: string;
        salesRep?: {
          firstName: string;
          lastName: string;
          email: string;
        };
      };
      doctor: {
        firstName: string;
        lastName: string;
      };
    };
    rightSphere?: number;
    rightCylinder?: number;
    rightAxis?: number;
    leftSphere?: number;
    leftCylinder?: number;
    leftAxis?: number;
    frameType?: string;
    lensType?: string;
  };
  supplier: {
    name: string;
    contact?: string;
  };
  technician?: {
    firstName: string;
    lastName: string;
  };
}

interface ReportData {
  lensOrders: LensOrder[];
  summary: {
    totalOrders: number;
    totalCost: number;
    statusBreakdown: Record<string, number>;
    supplierBreakdown: Record<string, number>;
    receivedCount: number;
    pendingCount: number;
  };
}

const statusLabels = {
  ORDERED: 'Commandé',
  IN_PRODUCTION: 'En production',
  SHIPPED: 'Expédié',
  RECEIVED: 'Reçu',
  VERIFIED: 'Vérifié',
  MOUNTED: 'Monté',
  READY: 'Prêt'
};

const statusColors = {
  ORDERED: 'bg-yellow-100 text-yellow-800',
  IN_PRODUCTION: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-purple-100 text-purple-800',
  RECEIVED: 'bg-green-100 text-green-800',
  VERIFIED: 'bg-indigo-100 text-indigo-800',
  MOUNTED: 'bg-orange-100 text-orange-800',
  READY: 'bg-emerald-100 text-emerald-800'
};

export default function LensOrdersReports() {
  const { user, token } = useAuth();
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [supplierFilter, setSupplierFilter] = useState<string>('');

  useEffect(() => {
    if (user && token) {
      fetchReportData();
    }
  }, [user, token]);

  const fetchReportData = async () => {
    if (!startDate || !endDate) {
      setError('Veuillez sélectionner une période valide');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });

      if (statusFilter) params.append('status', statusFilter);
      if (supplierFilter) params.append('supplierId', supplierFilter);

      const response = await safeFetch(`/api/lens-orders/period?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setReportData(data.data);
        } else {
          setError(data.error || 'Erreur lors de la récupération des données');
        }
      } else {
        setError('Erreur lors de la récupération des données');
      }
    } catch (error) {
      console.error('Error fetching report data:', error);
      setError('Erreur lors de la récupération des données');
    } finally {
      setIsLoading(false);
    }
  };

  const generatePDFReport = async () => {
    if (!startDate || !endDate) {
      setError('Veuillez sélectionner une période valide');
      return;
    }

    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });

      if (statusFilter) params.append('status', statusFilter);
      if (supplierFilter) params.append('supplierId', supplierFilter);

      const response = await safeFetch(`/api/lens-orders/report/pdf?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `rapport_verres_${startDate}_${endDate}.html`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        setError('Erreur lors de la génération du rapport PDF');
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      setError('Erreur lors de la génération du rapport PDF');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">📦 Rapports Verres Commandés</h1>
          <p className="text-gray-600 mt-1">
            Suivi et rapports des commandes de verres par période
          </p>
        </div>
        <Button 
          onClick={generatePDFReport} 
          disabled={isLoading || !reportData}
          className="bg-red-600 hover:bg-red-700"
        >
          <Download className="w-4 h-4 mr-2" />
          Générer PDF
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtres et Période
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="startDate">Date de début</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="endDate">Date de fin</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="status">Statut</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous les statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Tous les statuts</SelectItem>
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={fetchReportData} disabled={isLoading} className="w-full">
                <Eye className="w-4 h-4 mr-2" />
                {isLoading ? 'Chargement...' : 'Voir le rapport'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      {reportData && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Commandes</p>
                    <p className="text-2xl font-bold text-blue-600">{reportData.summary.totalOrders}</p>
                  </div>
                  <Package className="w-8 h-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Coût Total</p>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(reportData.summary.totalCost)}
                    </p>
                  </div>
                  <DollarSign className="w-8 h-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Reçues</p>
                    <p className="text-2xl font-bold text-emerald-600">{reportData.summary.receivedCount}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-emerald-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">En Attente</p>
                    <p className="text-2xl font-bold text-orange-600">{reportData.summary.pendingCount}</p>
                  </div>
                  <Clock className="w-8 h-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Orders Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Détail des Commandes ({reportData.lensOrders.length})
              </CardTitle>
              <CardDescription>
                Période du {formatDate(startDate)} au {formatDate(endDate)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium">Patient</th>
                      <th className="text-left p-3 font-medium">Commercial</th>
                      <th className="text-left p-3 font-medium">Prescription</th>
                      <th className="text-left p-3 font-medium">Fournisseur</th>
                      <th className="text-left p-3 font-medium">Date Commande</th>
                      <th className="text-left p-3 font-medium">Date Prévue</th>
                      <th className="text-left p-3 font-medium">Date Reçue</th>
                      <th className="text-left p-3 font-medium">Coût</th>
                      <th className="text-left p-3 font-medium">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.lensOrders.map((order) => (
                      <tr key={order.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">
                          <div>
                            <div className="font-medium">
                              {order.prescription.consultation.patient.firstName} {order.prescription.consultation.patient.lastName}
                            </div>
                            <div className="text-sm text-gray-500">
                              {order.prescription.consultation.patient.phone}
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          {order.prescription.consultation.patient.salesRep ? (
                            <div>
                              <div className="font-medium">
                                {order.prescription.consultation.patient.salesRep.firstName} {order.prescription.consultation.patient.salesRep.lastName}
                              </div>
                              <div className="text-sm text-gray-500">
                                {order.prescription.consultation.patient.salesRep.email}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">Non assigné</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="text-sm">
                            <div>OD: {order.prescription.rightSphere || 'N/A'} {order.prescription.rightCylinder || ''} {order.prescription.rightAxis || ''}</div>
                            <div>OG: {order.prescription.leftSphere || 'N/A'} {order.prescription.leftCylinder || ''} {order.prescription.leftAxis || ''}</div>
                            <div className="text-gray-500">{order.prescription.frameType} {order.prescription.lensType}</div>
                          </div>
                        </td>
                        <td className="p-3">
                          <div>
                            <div className="font-medium">{order.supplier.name}</div>
                            {order.supplier.contact && (
                              <div className="text-sm text-gray-500">{order.supplier.contact}</div>
                            )}
                          </div>
                        </td>
                        <td className="p-3">{formatDate(order.orderDate)}</td>
                        <td className="p-3">
                          {order.expectedDelivery ? formatDate(order.expectedDelivery) : 'Non définie'}
                        </td>
                        <td className="p-3">
                          {order.receivedDate ? formatDate(order.receivedDate) : 'Non reçue'}
                        </td>
                        <td className="p-3 font-medium">{formatCurrency(order.cost)}</td>
                        <td className="p-3">
                          <Badge 
                            className={statusColors[order.status] || 'bg-gray-100 text-gray-800'}
                          >
                            {statusLabels[order.status] || order.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
