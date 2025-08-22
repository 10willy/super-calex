import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  Calendar, 
  Stethoscope, 
  FileText, 
  Package, 
  Wrench, 
  Truck, 
  CheckCircle,
  Clock,
  DollarSign,
  MapPin,
  Phone,
  Mail,
  Eye,
  Edit
} from 'lucide-react';
import { ProspectStatusBadge, getStatusProgress } from './ProspectStatusBadge';
import type { Prospect, OrderTracking } from '@shared/api';

interface CustomerJourneyProps {
  prospect: Prospect;
  orderTracking?: OrderTracking;
  onEdit?: () => void;
  onViewDetails?: () => void;
}

interface JourneyStep {
  id: string;
  title: string;
  description: string;
  icon: any;
  date?: Date;
  status: 'completed' | 'current' | 'pending' | 'skipped';
  details?: string;
  amount?: number;
}

export function CustomerJourney({ prospect, orderTracking, onEdit, onViewDetails }: CustomerJourneyProps) {
  const [journeySteps, setJourneySteps] = useState<JourneyStep[]>([]);

  useEffect(() => {
    const steps: JourneyStep[] = [
      {
        id: 'prospect',
        title: 'Prospect Créé',
        description: 'Contact initial établi',
        icon: User,
        date: prospect.createdAt,
        status: 'completed'
      },
      {
        id: 'scheduled',
        title: 'Rendez-vous Programmé',
        description: 'RDV planifié avec le client',
        icon: Calendar,
        date: prospect.appointmentDate,
        status: getStepStatus('scheduled'),
        details: prospect.appointmentDate ? `RDV le ${new Date(prospect.appointmentDate).toLocaleDateString('fr-FR')}` : undefined
      },
      {
        id: 'consultation',
        title: 'Consultation',
        description: 'Examen et évaluation des besoins',
        icon: Stethoscope,
        status: getStepStatus('in_consultation') || getStepStatus('completed'),
        details: prospect.observations
      },
      {
        id: 'quote',
        title: 'Devis Émis',
        description: 'Proposition commerciale envoyée',
        icon: FileText,
        date: orderTracking?.quotedDate,
        status: getStepStatus('quoted'),
        amount: orderTracking?.quotedAmount,
        details: orderTracking?.quotedAmount ? `Devis: ${orderTracking.quotedAmount.toLocaleString()} FCFA` : undefined
      },
      {
        id: 'order',
        title: 'Commande Confirmée',
        description: 'Client a validé la commande',
        icon: Package,
        date: orderTracking?.orderedDate,
        status: getStepStatus('ordered'),
        amount: orderTracking?.orderedAmount,
        details: orderTracking?.orderNumber ? `Commande #${orderTracking.orderNumber}` : undefined
      },
      {
        id: 'production',
        title: 'En Production',
        description: 'Fabrication des lunettes',
        icon: Wrench,
        date: orderTracking?.productionDate,
        status: getStepStatus('in_production'),
        details: orderTracking?.frameType || orderTracking?.lensType ? `${orderTracking.frameType} - ${orderTracking.lensType}` : undefined
      },
      {
        id: 'ready',
        title: 'Prêt pour Livraison',
        description: 'Commande terminée et vérifiée',
        icon: CheckCircle,
        date: orderTracking?.readyDate,
        status: getStepStatus('ready')
      },
      {
        id: 'delivered',
        title: 'Livré',
        description: 'Commande remise au client',
        icon: Truck,
        date: orderTracking?.deliveredDate,
        status: getStepStatus('delivered')
      }
    ];

    setJourneySteps(steps);
  }, [prospect, orderTracking]);

  function getStepStatus(stepStatus: string): 'completed' | 'current' | 'pending' | 'skipped' {
    const statusOrder = ['prospect', 'scheduled', 'in_consultation', 'completed', 'quoted', 'ordered', 'in_production', 'ready', 'delivered'];
    const currentIndex = statusOrder.indexOf(prospect.status);
    const stepIndex = statusOrder.indexOf(stepStatus);

    if (prospect.status === 'cancelled' || prospect.status === 'no_show') {
      return stepIndex < statusOrder.indexOf('scheduled') ? 'completed' : 'skipped';
    }

    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  }

  const totalProgress = getStatusProgress(prospect.status);
  const completedSteps = journeySteps.filter(step => step.status === 'completed').length;
  const totalSteps = journeySteps.filter(step => step.status !== 'skipped').length;

  return (
    <div className="space-y-6">
      {/* Header avec informations client */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-xl">{prospect.clientName}</CardTitle>
              <CardDescription className="flex items-center gap-4 mt-2">
                <span className="flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {prospect.phone}
                </span>
                {prospect.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    {prospect.email}
                  </span>
                )}
                {prospect.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {prospect.city}
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <ProspectStatusBadge status={prospect.status} />
              {onEdit && (
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Edit className="h-4 w-4 mr-1" />
                  Modifier
                </Button>
              )}
              {onViewDetails && (
                <Button variant="outline" size="sm" onClick={onViewDetails}>
                  <Eye className="h-4 w-4 mr-1" />
                  Détails
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span>Progression globale</span>
              <span className="font-medium">{completedSteps}/{totalSteps} étapes ({totalProgress}%)</span>
            </div>
            <Progress value={totalProgress} className="w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Timeline du parcours */}
      <Card>
        <CardHeader>
          <CardTitle>Parcours Client</CardTitle>
          <CardDescription>
            Suivi détaillé des étapes du prospect à la livraison
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {journeySteps.map((step, index) => {
              const Icon = step.icon;
              const isLast = index === journeySteps.length - 1;
              
              return (
                <div key={step.id} className="relative">
                  <div className="flex items-start space-x-4">
                    {/* Icon avec statut */}
                    <div className={`
                      flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center border-2
                      ${step.status === 'completed' ? 'bg-green-100 border-green-500 text-green-600' :
                        step.status === 'current' ? 'bg-blue-100 border-blue-500 text-blue-600' :
                        step.status === 'skipped' ? 'bg-gray-100 border-gray-300 text-gray-400' :
                        'bg-gray-50 border-gray-200 text-gray-400'}
                    `}>
                      <Icon className="h-5 w-5" />
                    </div>

                    {/* Contenu de l'étape */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className={`
                          text-sm font-medium
                          ${step.status === 'completed' ? 'text-gray-900' :
                            step.status === 'current' ? 'text-blue-600' :
                            step.status === 'skipped' ? 'text-gray-400' :
                            'text-gray-500'}
                        `}>
                          {step.title}
                        </h4>
                        
                        {step.date && (
                          <span className="text-xs text-gray-500">
                            {new Date(step.date).toLocaleDateString('fr-FR')}
                          </span>
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-600 mt-1">
                        {step.description}
                      </p>
                      
                      {step.details && (
                        <p className="text-xs text-gray-500 mt-1">
                          {step.details}
                        </p>
                      )}
                      
                      {step.amount && (
                        <div className="flex items-center gap-1 mt-1">
                          <DollarSign className="h-3 w-3 text-green-600" />
                          <span className="text-sm font-medium text-green-600">
                            {step.amount.toLocaleString()} FCFA
                          </span>
                        </div>
                      )}
                      
                      {step.status === 'current' && (
                        <div className="flex items-center gap-1 mt-2">
                          <Clock className="h-3 w-3 text-blue-500" />
                          <span className="text-xs text-blue-600 font-medium">
                            Étape en cours
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Ligne de connexion */}
                  {!isLast && (
                    <div className={`
                      absolute left-5 top-10 w-0.5 h-6
                      ${step.status === 'completed' ? 'bg-green-200' :
                        step.status === 'current' ? 'bg-blue-200' :
                        'bg-gray-200'}
                    `} />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Informations complémentaires */}
      {(prospect.estimatedValue || prospect.observations || orderTracking) && (
        <Card>
          <CardHeader>
            <CardTitle>Informations Complémentaires</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {prospect.estimatedValue && (
              <div>
                <span className="text-sm font-medium text-gray-700">Valeur estimée :</span>
                <span className="ml-2 text-sm text-gray-600">
                  {prospect.estimatedValue.toLocaleString()} FCFA
                </span>
              </div>
            )}
            
            {prospect.observations && (
              <div>
                <span className="text-sm font-medium text-gray-700">Observations :</span>
                <p className="mt-1 text-sm text-gray-600">{prospect.observations}</p>
              </div>
            )}
            
            {orderTracking?.specialRequests && (
              <div>
                <span className="text-sm font-medium text-gray-700">Demandes spéciales :</span>
                <p className="mt-1 text-sm text-gray-600">{orderTracking.specialRequests}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
