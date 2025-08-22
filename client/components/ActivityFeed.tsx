import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Users, 
  Stethoscope, 
  CreditCard, 
  Package, 
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ActivityEvent {
  type: 'patient_created' | 'consultation_completed' | 'payment_received' | 'order_updated' | 'insurance_claim_processed';
  data: any;
  timestamp: Date;
  userId?: string;
  userName?: string;
}

interface ActivityFeedProps {
  activities: ActivityEvent[];
  maxItems?: number;
  showTimestamps?: boolean;
  className?: string;
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({
  activities,
  maxItems = 10,
  showTimestamps = true,
  className = ''
}) => {
  const getActivityIcon = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'patient_created':
        return <Users className="h-4 w-4 text-blue-600" />;
      case 'consultation_completed':
        return <Stethoscope className="h-4 w-4 text-green-600" />;
      case 'payment_received':
        return <CreditCard className="h-4 w-4 text-emerald-600" />;
      case 'order_updated':
        return <Package className="h-4 w-4 text-orange-600" />;
      case 'insurance_claim_processed':
        return <Shield className="h-4 w-4 text-purple-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getActivityTitle = (event: ActivityEvent) => {
    switch (event.type) {
      case 'patient_created':
        return `Nouveau patient: ${event.data.firstName} ${event.data.lastName}`;
      case 'consultation_completed':
        return `Consultation terminée${event.data.patientName ? ` pour ${event.data.patientName}` : ''}`;
      case 'payment_received':
        return `Paiement de ${event.data.amount ? `${event.data.amount} FCFA` : 'montant non spécifié'}`;
      case 'order_updated':
        return `Commande ${event.data.status === 'ready' ? 'prête' : 'mise à jour'}`;
      case 'insurance_claim_processed':
        return `Demande d'assurance ${event.data.status || 'traitée'}`;
      default:
        return 'Activité inconnue';
    }
  };

  const getActivityDescription = (event: ActivityEvent) => {
    switch (event.type) {
      case 'patient_created':
        return `Patient enregistré${event.data.city ? ` de ${event.data.city}` : ''}`;
      case 'consultation_completed':
        return `Consultation médicale terminée avec succès`;
      case 'payment_received':
        return `Paiement reçu${event.data.type ? ` (${event.data.type})` : ''}`;
      case 'order_updated':
        return `Statut: ${event.data.status || 'Mis à jour'}`;
      case 'insurance_claim_processed':
        return `Traitement de la demande d'assurance`;
      default:
        return '';
    }
  };

  const getActivityBadge = (event: ActivityEvent) => {
    switch (event.type) {
      case 'patient_created':
        return <Badge variant="outline" className="text-blue-600 border-blue-200">Nouveau</Badge>;
      case 'consultation_completed':
        return <Badge variant="outline" className="text-green-600 border-green-200">Terminé</Badge>;
      case 'payment_received':
        return <Badge variant="outline" className="text-emerald-600 border-emerald-200">Payé</Badge>;
      case 'order_updated':
        return <Badge variant="outline" className="text-orange-600 border-orange-200">Commande</Badge>;
      case 'insurance_claim_processed':
        return <Badge variant="outline" className="text-purple-600 border-purple-200">Assurance</Badge>;
      default:
        return null;
    }
  };

  const displayedActivities = activities.slice(0, maxItems);

  if (displayedActivities.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Activité Récente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>Aucune activité récente</p>
            <p className="text-sm">Les nouvelles activités apparaîtront ici</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Activité Récente
          <Badge variant="secondary" className="ml-auto">
            {displayedActivities.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-80">
          <div className="space-y-3">
            {displayedActivities.map((activity, index) => (
              <div
                key={`${activity.type}-${activity.timestamp.getTime()}-${index}`}
                className="flex items-start gap-3 p-3 rounded-lg border bg-gray-50/50 hover:bg-gray-100/50 transition-colors"
              >
                <div className="flex-shrink-0 mt-1">
                  {getActivityIcon(activity.type)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 leading-tight">
                        {getActivityTitle(activity)}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {getActivityDescription(activity)}
                      </p>
                      {activity.userName && (
                        <p className="text-xs text-gray-500 mt-1">
                          Par {activity.userName}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {getActivityBadge(activity)}
                      {showTimestamps && (
                        <p className="text-xs text-gray-400">
                          {formatDistanceToNow(activity.timestamp, { 
                            addSuffix: true, 
                            locale: fr 
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
        
        {activities.length > maxItems && (
          <div className="mt-3 pt-3 border-t text-center">
            <p className="text-xs text-gray-500">
              +{activities.length - maxItems} autres activités
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityFeed;
