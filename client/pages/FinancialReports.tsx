import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileText,
  Calculator,
  TrendingUp,
  DollarSign,
  Users,
  Calendar,
  BarChart3,
  PieChart,
  RefreshCw,
  Filter,
  Eye,
  Award,
  Target,
  AlertCircle,
  CheckCircle,
  Shield,
  Archive,
  Save
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/lib/auth';
import { safeFetch } from '@/lib/error-handling';

interface CommercialRevenue {
  commercialId: string;
  firstName: string;
  lastName: string;
  email: string;
  territory?: string;
  totalRevenue: number;
  directPayments: number;
  insuranceRevenue: number;
  totalPayments: number;
  totalInsuranceClaims: number;
  convertedPatients: number;
  averageTicket: number;
  conversionRate: number;
  monthlyObjective?: number;
  objectiveCompletion: number;
}

interface MonthlyFinancialReport {
  month: number;
  year: number;
  totalRevenue: number;
  directPaymentsRevenue: number;
  insuranceRevenue: number;
  totalPayments: number;
  totalInsuranceClaims: number;
  totalCommercials: number;
  averageRevenuePerCommercial: number;
  topCommercial: CommercialRevenue | null;
  commercialBreakdown: CommercialRevenue[];
  paymentsByType: { [key: string]: number };
  insuranceByType: { [key: string]: number };
  revenueByTerritory: { [key: string]: number };
}

interface FinancialStats {
  monthlyRevenue: number;
  totalPayments: number;
  pendingPayments: number;
  activeCommercials: number;
  averageTicket: number;
}

export default function FinancialReports() {
  const { user, token } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<FinancialStats>({
    monthlyRevenue: 0,
    totalPayments: 0,
    pendingPayments: 0,
    activeCommercials: 0,
    averageTicket: 0
  });
  const [monthlyReport, setMonthlyReport] = useState<MonthlyFinancialReport | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  useEffect(() => {
    if (token && user) {
      fetchFinancialData();
    }
  }, [token, user, selectedMonth, selectedYear]);

  const fetchFinancialData = async () => {
    try {
      setIsLoading(true);
      
      const [statsResponse, reportResponse] = await Promise.all([
        safeFetch('/api/financial/stats', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        safeFetch(`/api/financial/monthly-report?month=${selectedMonth}&year=${selectedYear}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        if (statsData.success) {
          setStats(statsData.data);
        }
      }

      if (reportResponse.ok) {
        const reportData = await reportResponse.json();
        if (reportData.success) {
          setMonthlyReport(reportData.data);
        }
      }

    } catch (error) {
      console.error('Error fetching financial data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generatePDFReport = async () => {
    try {
      setIsGeneratingPDF(true);

      const response = await safeFetch(
        `/api/financial/monthly-report/pdf?month=${selectedMonth}&year=${selectedYear}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (response.ok) {
        // Create blob and download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rapport_financier_${selectedMonth}_${selectedYear}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('✅ Rapport PDF généré et téléchargé avec succès !');
      } else {
        alert('❌ Erreur lors de la génération du PDF');
      }

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('❌ Erreur lors de la génération du PDF');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const archiveReport = async () => {
    try {
      setIsArchiving(true);

      // Generate and save PDF for archival
      const response = await safeFetch(
        `/api/financial/monthly-report/archive?month=${selectedMonth}&year=${selectedYear}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            reportData: monthlyReport,
            period: `${monthNames[selectedMonth - 1]} ${selectedYear}`
          })
        }
      );

      if (response.ok) {
        const result = await response.json();

        // Also download the PDF locally
        const blob = await safeFetch(
          `/api/financial/monthly-report/pdf?month=${selectedMonth}&year=${selectedYear}`,
          { headers: { 'Authorization': `Bearer ${token}` } }
        ).then(res => res.blob());

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ARCHIVE_rapport_financier_${selectedMonth}_${selectedYear}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('📁 Rapport archivé avec succès pour la comptabilité !\n\nLe document PDF a été sauvegardé et téléchargé.');
      } else {
        alert('❌ Erreur lors de l\'archivage du rapport');
      }

    } catch (error) {
      console.error('Error archiving report:', error);
      alert('❌ Erreur lors de l\'archivage du rapport');
    } finally {
      setIsArchiving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const getObjectiveStatus = (completion: number) => {
    if (completion >= 100) return { color: 'text-green-600', icon: CheckCircle };
    if (completion >= 80) return { color: 'text-yellow-600', icon: AlertCircle };
    return { color: 'text-red-600', icon: AlertCircle };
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
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link to="/" className="flex items-center text-gray-600 hover:text-gray-900">
                <ArrowLeft className="h-5 w-5 mr-2" />
                Retour
              </Link>
              <div className="flex items-center space-x-2">
                <Calculator className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">Rapports Financiers</h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" onClick={fetchFinancialData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Actualiser
              </Button>
              <Button 
                onClick={generatePDFReport}
                disabled={isGeneratingPDF}
                className="bg-red-600 hover:bg-red-700"
              >
                {isGeneratingPDF ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Générer PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Period Selection */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Sélection de la Période</CardTitle>
            <CardDescription>
              Choisissez le mois et l'année pour générer le rapport financier
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <Label htmlFor="month">Mois</Label>
                <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un mois" />
                  </SelectTrigger>
                  <SelectContent>
                    {monthNames.map((month, index) => (
                      <SelectItem key={index + 1} value={(index + 1).toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="year">Année</Label>
                <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une année" />
                  </SelectTrigger>
                  <SelectContent>
                    {[2024, 2023, 2022].map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Button onClick={fetchFinancialData} className="w-full">
                  <Eye className="h-4 w-4 mr-2" />
                  Voir le Rapport
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current Period Alert */}
        <Alert className="mb-8">
          <FileText className="h-4 w-4" />
          <AlertDescription>
            <strong>Rapport sélectionné :</strong> {monthNames[selectedMonth - 1]} {selectedYear} •
            Vous pouvez générer un PDF de ce rapport pour l'archivage et la comptabilité.
          </AlertDescription>
        </Alert>

        {/* Archival Section */}
        <Card className="mb-8 bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Archive className="h-6 w-6 text-indigo-600" />
                <div>
                  <CardTitle className="text-indigo-900">Archivage Comptable</CardTitle>
                  <CardDescription>
                    Sauvegardez ce rapport pour l'archivage comptable et les audits
                  </CardDescription>
                </div>
              </div>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={generatePDFReport}
                  disabled={isGeneratingPDF}
                  className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                >
                  {isGeneratingPDF ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Télécharger PDF
                </Button>
                <Button
                  onClick={archiveReport}
                  disabled={isArchiving || !monthlyReport}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  {isArchiving ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Archiver le Rapport
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-3 p-3 bg-white/60 rounded-lg">
                <FileText className="h-5 w-5 text-indigo-600" />
                <div>
                  <div className="font-medium text-indigo-900">PDF Comptable</div>
                  <div className="text-sm text-indigo-700">Format standard pour archivage</div>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-white/60 rounded-lg">
                <Shield className="h-5 w-5 text-indigo-600" />
                <div>
                  <div className="font-medium text-indigo-900">Données Sécurisées</div>
                  <div className="text-sm text-indigo-700">Sauvegarde système automatique</div>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-white/60 rounded-lg">
                <Calendar className="h-5 w-5 text-indigo-600" />
                <div>
                  <div className="font-medium text-indigo-900">Horodatage</div>
                  <div className="text-sm text-indigo-700">Date et signature automatiques</div>
                </div>
              </div>
            </div>
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <strong>Recommandation :</strong> Archivez ce rapport à la fin de chaque mois pour maintenir une trace comptable complète.
                  Le PDF généré inclut toutes les données financières, performances commerciales et détails d'assurance.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">CA Total</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {monthlyReport ? formatCurrency(monthlyReport.totalRevenue) : formatCurrency(stats.monthlyRevenue)}
              </div>
              <p className="text-xs text-muted-foreground">
                {monthNames[selectedMonth - 1]}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Paiements</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {monthlyReport ? monthlyReport.totalPayments : stats.totalPayments}
              </div>
              <p className="text-xs text-muted-foreground">
                transactions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Commerciaux</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {monthlyReport ? monthlyReport.totalCommercials : stats.activeCommercials}
              </div>
              <p className="text-xs text-muted-foreground">
                actifs
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ticket Moyen</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(monthlyReport ? 
                  (monthlyReport.totalRevenue / (monthlyReport.totalPayments || 1)) : 
                  stats.averageTicket
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                par vente
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Assurance</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(monthlyReport ? monthlyReport.insuranceRevenue : 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                bons reçus
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">CA Moyen</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(monthlyReport ? monthlyReport.averageRevenuePerCommercial : 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                par commercial
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="commercials" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="commercials">Performance Commerciaux</TabsTrigger>
            <TabsTrigger value="payments">Paiements Directs</TabsTrigger>
            <TabsTrigger value="insurance">Assurance</TabsTrigger>
            <TabsTrigger value="analytics">Analyses</TabsTrigger>
          </TabsList>

          <TabsContent value="commercials" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Chiffre d'Affaires par Commercial</CardTitle>
                    <CardDescription>
                      Performance des commerciaux pour {monthNames[selectedMonth - 1]} {selectedYear}
                    </CardDescription>
                  </div>
                  {monthlyReport?.topCommercial && (
                    <Badge className="bg-yellow-100 text-yellow-800">
                      <Award className="h-3 w-3 mr-1" />
                      Top: {monthlyReport.topCommercial.firstName} {monthlyReport.topCommercial.lastName}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rang</TableHead>
                      <TableHead>Commercial</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>CA Total</TableHead>
                      <TableHead>Paiements Directs</TableHead>
                      <TableHead>Assurance</TableHead>
                      <TableHead>Transactions</TableHead>
                      <TableHead>Ticket Moyen</TableHead>
                      <TableHead>Objectif</TableHead>
                      <TableHead>Réalisation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlyReport?.commercialBreakdown.map((commercial, index) => {
                      const { color, icon: StatusIcon } = getObjectiveStatus(commercial.objectiveCompletion);
                      return (
                        <TableRow key={commercial.commercialId}>
                          <TableCell>
                            <div className="flex items-center">
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                index === 0 ? 'bg-yellow-100 text-yellow-800' :
                                index === 1 ? 'bg-gray-100 text-gray-800' :
                                index === 2 ? 'bg-orange-100 text-orange-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {index + 1}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {commercial.firstName} {commercial.lastName}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-gray-500">
                              {commercial.email}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-bold text-green-600">
                              {formatCurrency(commercial.totalRevenue)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-blue-600 font-medium">
                              {formatCurrency(commercial.directPayments)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {commercial.totalPayments} paiements
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-purple-600 font-medium">
                              {formatCurrency(commercial.insuranceRevenue)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {commercial.totalInsuranceClaims} bons
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-center font-medium">
                              {commercial.totalPayments + commercial.totalInsuranceClaims}
                            </div>
                            <div className="text-xs text-gray-500">
                              total
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {formatCurrency(commercial.averageTicket)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {formatCurrency(commercial.monthlyObjective || 0)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <StatusIcon className={`h-4 w-4 ${color}`} />
                              <div className={`font-medium ${color}`}>
                                {formatPercentage(commercial.objectiveCompletion)}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                {(!monthlyReport?.commercialBreakdown || monthlyReport.commercialBreakdown.length === 0) && (
                  <div className="text-center py-8">
                    <Users className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune donnée</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Aucun chiffre d'affaires trouvé pour cette période
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Paiements Directs par Type</CardTitle>
                <CardDescription>
                  Analyse des paiements directs par type de service pour {monthNames[selectedMonth - 1]} {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-blue-900">Total Paiements Directs</h4>
                      <p className="text-sm text-blue-700">Revenus encaissés directement</p>
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                      {formatCurrency(monthlyReport?.directPaymentsRevenue || 0)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {monthlyReport?.paymentsByType && Object.entries(monthlyReport.paymentsByType).map(([type, amount]) => (
                    <div key={type} className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-medium text-gray-900">{type}</h3>
                        <FileText className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="text-2xl font-bold text-blue-600 mb-2">
                        {formatCurrency(amount as number)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {monthlyReport.directPaymentsRevenue > 0 ?
                          formatPercentage(((amount as number) / monthlyReport.directPaymentsRevenue) * 100) : '0%'
                        } des paiements directs
                      </div>
                    </div>
                  ))}
                </div>

                {(!monthlyReport?.paymentsByType || Object.keys(monthlyReport.paymentsByType).length === 0) && (
                  <div className="text-center py-8">
                    <PieChart className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune donnée</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Aucun paiement direct trouvé pour cette période
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="insurance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenus d'Assurance</CardTitle>
                <CardDescription>
                  Analyse des bons reçus d'assurance pour {monthNames[selectedMonth - 1]} {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-6 p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-purple-900">Total Assurance</h4>
                      <p className="text-sm text-purple-700">Bons reçus d'assurance approuvés</p>
                    </div>
                    <div className="text-2xl font-bold text-purple-600">
                      {formatCurrency(monthlyReport?.insuranceRevenue || 0)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="p-6 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-gray-900">Nombre de Bons</h3>
                      <Shield className="h-5 w-5 text-purple-600" />
                    </div>
                    <div className="text-2xl font-bold text-purple-600 mb-2">
                      {monthlyReport?.totalInsuranceClaims || 0}
                    </div>
                    <div className="text-sm text-gray-500">
                      bons approuvés ce mois
                    </div>
                  </div>

                  <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-gray-900">Bon Moyen</h3>
                      <TrendingUp className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="text-2xl font-bold text-green-600 mb-2">
                      {formatCurrency(monthlyReport?.totalInsuranceClaims > 0 ?
                        (monthlyReport.insuranceRevenue / monthlyReport.totalInsuranceClaims) : 0
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      valeur moyenne par bon
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {monthlyReport?.insuranceByType && Object.entries(monthlyReport.insuranceByType).map(([type, amount]) => (
                    <div key={type} className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-medium text-gray-900">{type}</h3>
                        <Shield className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="text-2xl font-bold text-purple-600 mb-2">
                        {formatCurrency(amount as number)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {monthlyReport.insuranceRevenue > 0 ?
                          formatPercentage(((amount as number) / monthlyReport.insuranceRevenue) * 100) : '0%'
                        } de l'assurance
                      </div>
                    </div>
                  ))}
                </div>

                {(!monthlyReport?.insuranceByType || Object.keys(monthlyReport.insuranceByType).length === 0) && (
                  <div className="text-center py-8">
                    <Shield className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune donnée</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Aucun bon d'assurance trouvé pour cette période
                    </p>
                  </div>
                )}

                <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-800">Information</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        Les revenus d'assurance correspondent aux bons reçus approuvés et traités.
                        Ces montants sont attribués aux commerciaux qui ont converti les prospects.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>R��sumé Exécutif</CardTitle>
                  <CardDescription>
                    Points clés du mois
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                      <div>
                        <div className="font-medium text-green-800">
                          Chiffre d'affaires réalisé
                        </div>
                        <div className="text-sm text-green-700">
                          {formatCurrency(monthlyReport?.totalRevenue || 0)} générés ce mois
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                      <Target className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div>
                        <div className="font-medium text-blue-800">
                          Performance commerciale
                        </div>
                        <div className="text-sm text-blue-700">
                          {monthlyReport?.totalCommercials || 0} commerciaux actifs, 
                          {formatCurrency(monthlyReport?.averageRevenuePerCommercial || 0)} de CA moyen
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 p-3 bg-purple-50 rounded-lg">
                      <BarChart3 className="h-5 w-5 text-purple-600 mt-0.5" />
                      <div>
                        <div className="font-medium text-purple-800">
                          Activité transactionnelle
                        </div>
                        <div className="text-sm text-purple-700">
                          {monthlyReport?.totalPayments || 0} paiements traités
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Actions Recommandées</CardTitle>
                  <CardDescription>
                    Suggestions d'amélioration
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {monthlyReport && monthlyReport.commercialBreakdown.some(c => c.objectiveCompletion < 80) && (
                      <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-yellow-800">
                            Objectifs non atteints
                          </div>
                          <div className="text-sm text-yellow-700">
                            Certains commerciaux n'ont pas atteint leurs objectifs
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start space-x-3 p-3 bg-indigo-50 rounded-lg">
                      <FileText className="h-5 w-5 text-indigo-600 mt-0.5" />
                      <div>
                        <div className="font-medium text-indigo-800">
                          Archivage recommandé
                        </div>
                        <div className="text-sm text-indigo-700">
                          Générez le PDF de ce rapport pour l'archivage comptable
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 p-3 bg-teal-50 rounded-lg">
                      <TrendingUp className="h-5 w-5 text-teal-600 mt-0.5" />
                      <div>
                        <div className="font-medium text-teal-800">
                          Analyse comparative
                        </div>
                        <div className="text-sm text-teal-700">
                          Comparez avec les mois précédents pour identifier les tendances
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
