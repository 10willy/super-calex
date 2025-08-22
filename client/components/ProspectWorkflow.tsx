import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ArrowRight, 
  Calendar, 
  DollarSign, 
  FileText, 
  Package, 
  CheckCircle,
  Loader2 
} from 'lucide-react';
import { ProspectStatusBadge, getStatusProgress, getNextStatus, statusConfig } from './ProspectStatusBadge';
import type { Prospect, ProspectStatus } from '@shared/api';

interface ProspectWorkflowProps {
  prospect: Prospect;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusUpdate: (prospectId: string, newStatus: ProspectStatus, data?: any) => Promise<void>;
}

interface StatusUpdateData {
  notes?: string;
  appointmentDate?: string;
  quotedAmount?: number;
  orderDetails?: string;
}

export function ProspectWorkflow({ prospect, open, onOpenChange, onStatusUpdate }: ProspectWorkflowProps) {
  const [selectedStatus, setSelectedStatus] = useState<ProspectStatus | null>(null);
  const [updateData, setUpdateData] = useState<StatusUpdateData>({});
  const [isUpdating, setIsUpdating] = useState(false);

  const currentProgress = getStatusProgress(prospect.status);
  const availableStatuses = getNextStatus(prospect.status);

  const handleStatusUpdate = async () => {
    if (!selectedStatus) return;

    setIsUpdating(true);
    try {
      await onStatusUpdate(prospect.id, selectedStatus, updateData);
      onOpenChange(false);
      setSelectedStatus(null);
      setUpdateData({});
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const renderStatusForm = () => {
    if (!selectedStatus) return null;

    switch (selectedStatus) {
      case 'scheduled':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="appointmentDate">Date du rendez-vous</Label>
              <Input
                id="appointmentDate"
                type="datetime-local"
                value={updateData.appointmentDate || ''}
                onChange={(e) => setUpdateData({ ...updateData, appointmentDate: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={updateData.notes || ''}
                onChange={(e) => setUpdateData({ ...updateData, notes: e.target.value })}
                placeholder="Notes sur le rendez-vous..."
              />
            </div>
          </div>
        );

      case 'quoted':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="quotedAmount">Montant du devis (FCFA)</Label>
              <Input
                id="quotedAmount"
                type="number"
                value={updateData.quotedAmount || ''}
                onChange={(e) => setUpdateData({ ...updateData, quotedAmount: parseInt(e.target.value) })}
                placeholder="150000"
              />
            </div>
            <div>
              <Label htmlFor="notes">Détails du devis</Label>
              <Textarea
                id="notes"
                value={updateData.notes || ''}
                onChange={(e) => setUpdateData({ ...updateData, notes: e.target.value })}
                placeholder="Détails des verres, monture, etc..."
              />
            </div>
          </div>
        );

      case 'ordered':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="orderDetails">Détails de la commande</Label>
              <Textarea
                id="orderDetails"
                value={updateData.orderDetails || ''}
                onChange={(e) => setUpdateData({ ...updateData, orderDetails: e.target.value })}
                placeholder="Spécifications techniques, délais..."
              />
            </div>
          </div>
        );

      default:
        return (
          <div>
            <Label htmlFor="notes">Notes (optionnel)</Label>
            <Textarea
              id="notes"
              value={updateData.notes || ''}
              onChange={(e) => setUpdateData({ ...updateData, notes: e.target.value })}
              placeholder="Notes sur ce changement de statut..."
            />
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Workflow - {prospect.clientName}
          </DialogTitle>
          <DialogDescription>
            Gérer le statut et le parcours du prospect
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress Bar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Progression du Prospect</CardTitle>
              <CardDescription>
                Étape actuelle dans le parcours client
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <ProspectStatusBadge status={prospect.status} />
                  <span className="text-sm text-gray-500">{currentProgress}% terminé</span>
                </div>
                <Progress value={currentProgress} className="w-full" />
              </div>
            </CardContent>
          </Card>

          {/* Status Transition Options */}
          {availableStatuses.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Actions Disponibles</CardTitle>
                <CardDescription>
                  Prochaines étapes possibles pour ce prospect
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {availableStatuses.map((status) => {
                    const config = statusConfig[status];
                    const Icon = config.icon;
                    
                    return (
                      <Button
                        key={status}
                        variant={selectedStatus === status ? "default" : "outline"}
                        className="justify-start h-auto p-4"
                        onClick={() => setSelectedStatus(status)}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon className="h-5 w-5" />
                          <div className="text-left">
                            <div className="font-medium">{config.label}</div>
                            <div className="text-xs text-gray-500">{config.description}</div>
                          </div>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Status Update Form */}
          {selectedStatus && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  Passer à : <ProspectStatusBadge status={selectedStatus} />
                </CardTitle>
                <CardDescription>
                  Remplissez les informations nécessaires pour ce changement de statut
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderStatusForm()}
              </CardContent>
            </Card>
          )}

          {/* Current Prospect Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informations du Prospect</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Client :</span> {prospect.clientName}
                </div>
                <div>
                  <span className="font-medium">Téléphone :</span> {prospect.phone}
                </div>
                <div>
                  <span className="font-medium">Email :</span> {prospect.email || 'Non renseigné'}
                </div>
                <div>
                  <span className="font-medium">Ville :</span> {prospect.city || 'Non renseigné'}
                </div>
                {prospect.estimatedValue && (
                  <div>
                    <span className="font-medium">Valeur estimée :</span> {prospect.estimatedValue.toLocaleString()} FCFA
                  </div>
                )}
                {prospect.appointmentDate && (
                  <div>
                    <span className="font-medium">RDV :</span> {new Date(prospect.appointmentDate).toLocaleDateString('fr-FR')}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          {selectedStatus && (
            <Button onClick={handleStatusUpdate} disabled={isUpdating}>
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mise à jour...
                </>
              ) : (
                <>
                  <ArrowRight className="mr-2 h-4 w-4" />
                  Mettre à jour
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
