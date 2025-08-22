import { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  Circle, 
  Clock, 
  AlertTriangle, 
  User, 
  Calendar, 
  FileText, 
  CreditCard, 
  Glasses, 
  Eye,
  Package,
  Bell,
  Truck,
  Activity
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/lib/auth';

// Workflow step types (matching backend)
export enum WorkflowStep {
  PATIENT_CREATED = 'patient_created',
  CONSULTATION_SCHEDULED = 'consultation_scheduled', 
  CONSULTATION_COMPLETED = 'consultation_completed',
  PRESCRIPTION_CREATED = 'prescription_created',
  PRESCRIPTION_VALIDATED = 'prescription_validated',
  LENS_ORDER_CREATED = 'lens_order_created',
  LENS_ORDER_RECEIVED = 'lens_order_received',
  GLASSES_READY = 'glasses_ready',
  PAYMENT_INITIATED = 'payment_initiated',
  PAYMENT_COMPLETED = 'payment_completed',
  PATIENT_NOTIFIED = 'patient_notified',
  GLASSES_DELIVERED = 'glasses_delivered'
}

export enum WorkflowStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  BLOCKED = 'blocked',
  CANCELLED = 'cancelled'
}

interface WorkflowStepData {
  id: string;
  patientId: string;
  step: WorkflowStep;
  status: WorkflowStatus;
  notes?: string;
  metadata?: any;
  performedBy?: string;
  startedAt: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface PatientWorkflow {
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
  };
  steps: WorkflowStepData[];
  currentStep: WorkflowStep | null;
  progress: number;
  blockers: WorkflowStepData[];
}

interface PatientWorkflowTrackerProps {
  patientId: string;
  showControls?: boolean;
  compact?: boolean;
}

// Step configuration with icons and labels
const STEP_CONFIG = {
  [WorkflowStep.PATIENT_CREATED]: {
    icon: User,
    label: 'Patient créé',
    color: 'bg-blue-500',
    description: 'Fiche patient créée dans le système'
  },
  [WorkflowStep.CONSULTATION_SCHEDULED]: {
    icon: Calendar,
    label: 'RDV programmé',
    color: 'bg-purple-500',
    description: 'Consultation programmée avec le médecin'
  },
  [WorkflowStep.CONSULTATION_COMPLETED]: {
    icon: Activity,
    label: 'Consultation terminée',
    color: 'bg-green-500',
    description: 'Examen médical terminé'
  },
  [WorkflowStep.PRESCRIPTION_CREATED]: {
    icon: FileText,
    label: 'Prescription créée',
    color: 'bg-indigo-500',
    description: 'Ordonnance optique rédigée'
  },
  [WorkflowStep.PRESCRIPTION_VALIDATED]: {
    icon: Eye,
    label: 'Prescription validée',
    color: 'bg-teal-500',
    description: 'Prescription vérifiée et validée'
  },
  [WorkflowStep.LENS_ORDER_CREATED]: {
    icon: Package,
    label: 'Commande verres',
    color: 'bg-orange-500',
    description: 'Commande de verres passée au fournisseur'
  },
  [WorkflowStep.LENS_ORDER_RECEIVED]: {
    icon: Truck,
    label: 'Verres reçus',
    color: 'bg-yellow-500',
    description: 'Verres livrés par le fournisseur'
  },
  [WorkflowStep.GLASSES_READY]: {
    icon: Glasses,
    label: 'Lunettes prêtes',
    color: 'bg-pink-500',
    description: 'Lunettes montées et prêtes'
  },
  [WorkflowStep.PAYMENT_INITIATED]: {
    icon: CreditCard,
    label: 'Paiement initié',
    color: 'bg-red-500',
    description: 'Processus de paiement commencé'
  },
  [WorkflowStep.PAYMENT_COMPLETED]: {
    icon: CheckCircle,
    label: 'Paiement terminé',
    color: 'bg-green-600',
    description: 'Paiement intégral effectué'
  },
  [WorkflowStep.PATIENT_NOTIFIED]: {
    icon: Bell,
    label: 'Patient notifié',
    color: 'bg-blue-600',
    description: 'Patient informé que les lunettes sont prêtes'
  },
  [WorkflowStep.GLASSES_DELIVERED]: {
    icon: CheckCircle,
    label: 'Lunettes livrées',
    color: 'bg-green-700',
    description: 'Lunettes remises au patient'
  }
};

export function PatientWorkflowTracker({ 
  patientId, 
  showControls = true, 
  compact = false 
}: PatientWorkflowTrackerProps) {
  const { token } = useAuth();
  const [workflow, setWorkflow] = useState<PatientWorkflow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (patientId && token) {
      fetchWorkflow();
    }
  }, [patientId, token]);

  const fetchWorkflow = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/patients/${patientId}/workflow`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setWorkflow(data.data);
        } else {
          setError('Erreur lors du chargement du workflow');
        }
      } else {
        setError('Impossible de charger le workflow patient');
      }
    } catch (error) {
      console.error('Error fetching patient workflow:', error);
      setError('Erreur de connexion');
    } finally {
      setIsLoading(false);
    }
  };

  const createWorkflowStep = async (step: WorkflowStep, status: WorkflowStatus, notes?: string) => {
    try {
      const response = await fetch('/api/patients/workflow/step', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          patientId,
          step,
          status,
          notes
        })
      });

      if (response.ok) {
        await fetchWorkflow(); // Refresh workflow
      }
    } catch (error) {
      console.error('Error creating workflow step:', error);
    }
  };

  const getStepStatus = (step: WorkflowStep): { status: WorkflowStatus; stepData?: WorkflowStepData } => {
    if (!workflow) return { status: WorkflowStatus.PENDING };
    
    const stepData = workflow.steps.find(s => s.step === step);
    return {
      status: stepData?.status || WorkflowStatus.PENDING,
      stepData
    };
  };

  const getStatusIcon = (status: WorkflowStatus) => {
    switch (status) {
      case WorkflowStatus.COMPLETED:
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case WorkflowStatus.IN_PROGRESS:
        return <Clock className="h-5 w-5 text-blue-500 animate-pulse" />;
      case WorkflowStatus.BLOCKED:
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Circle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: WorkflowStatus) => {
    const variants = {
      [WorkflowStatus.COMPLETED]: 'default',
      [WorkflowStatus.IN_PROGRESS]: 'secondary',
      [WorkflowStatus.BLOCKED]: 'destructive',
      [WorkflowStatus.PENDING]: 'outline',
      [WorkflowStatus.CANCELLED]: 'outline'
    } as const;

    const labels = {
      [WorkflowStatus.COMPLETED]: 'Terminé',
      [WorkflowStatus.IN_PROGRESS]: 'En cours',
      [WorkflowStatus.BLOCKED]: 'Bloqué',
      [WorkflowStatus.PENDING]: 'En attente',
      [WorkflowStatus.CANCELLED]: 'Annulé'
    };

    return (
      <Badge variant={variants[status]}>
        {labels[status]}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-3 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
            <p>{error}</p>
            <Button onClick={fetchWorkflow} variant="outline" className="mt-2">
              Réessayer
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!workflow) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-gray-500">Aucun workflow trouvé pour ce patient</p>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              Parcours {workflow.patient.firstName} {workflow.patient.lastName}
            </CardTitle>
            <Badge variant="secondary">{workflow.progress}%</Badge>
          </div>
          <Progress value={workflow.progress} className="w-full" />
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {Object.values(WorkflowStep).map((step) => {
              const { status } = getStepStatus(step);
              const config = STEP_CONFIG[step];
              const Icon = config.icon;

              return (
                <div key={step} className="flex items-center space-x-1">
                  <Icon className={`h-4 w-4 ${
                    status === WorkflowStatus.COMPLETED ? 'text-green-500' :
                    status === WorkflowStatus.IN_PROGRESS ? 'text-blue-500' :
                    status === WorkflowStatus.BLOCKED ? 'text-red-500' :
                    'text-gray-400'
                  }`} />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Parcours Patient</CardTitle>
            <CardDescription>
              {workflow.patient.firstName} {workflow.patient.lastName} - {workflow.patient.phone}
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-green-600">{workflow.progress}%</div>
            <div className="text-sm text-gray-500">Progression</div>
          </div>
        </div>
        <Progress value={workflow.progress} className="w-full" />
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          {Object.values(WorkflowStep).map((step, index) => {
            const { status, stepData } = getStepStatus(step);
            const config = STEP_CONFIG[step];
            const Icon = config.icon;

            return (
              <div key={step} className="flex items-start space-x-4 p-3 rounded-lg border">
                <div className="flex-shrink-0">
                  <div className={`p-2 rounded-full ${
                    status === WorkflowStatus.COMPLETED ? config.color : 
                    status === WorkflowStatus.IN_PROGRESS ? 'bg-blue-100' :
                    status === WorkflowStatus.BLOCKED ? 'bg-red-100' :
                    'bg-gray-100'
                  }`}>
                    <Icon className={`h-5 w-5 ${
                      status === WorkflowStatus.COMPLETED ? 'text-white' :
                      status === WorkflowStatus.IN_PROGRESS ? 'text-blue-600' :
                      status === WorkflowStatus.BLOCKED ? 'text-red-600' :
                      'text-gray-400'
                    }`} />
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-gray-900">{config.label}</h4>
                    {getStatusBadge(status)}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{config.description}</p>
                  
                  {stepData && (
                    <div className="mt-2 text-xs text-gray-400">
                      <p>Créé: {new Date(stepData.createdAt).toLocaleDateString('fr-FR')}</p>
                      {stepData.completedAt && (
                        <p>Terminé: {new Date(stepData.completedAt).toLocaleDateString('fr-FR')}</p>
                      )}
                      {stepData.notes && (
                        <p className="mt-1 italic">"{stepData.notes}"</p>
                      )}
                    </div>
                  )}
                  
                  {showControls && status === WorkflowStatus.PENDING && (
                    <div className="mt-2 space-x-2">
                      <Button 
                        size="sm" 
                        onClick={() => createWorkflowStep(step, WorkflowStatus.IN_PROGRESS)}
                      >
                        Commencer
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => createWorkflowStep(step, WorkflowStatus.COMPLETED)}
                      >
                        Marquer terminé
                      </Button>
                    </div>
                  )}
                  
                  {showControls && status === WorkflowStatus.IN_PROGRESS && (
                    <div className="mt-2">
                      <Button 
                        size="sm"
                        onClick={() => createWorkflowStep(step, WorkflowStatus.COMPLETED)}
                      >
                        Terminer
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {workflow.blockers.length > 0 && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <h5 className="font-medium text-red-800 mb-2">Blocages détectés</h5>
            <div className="space-y-1">
              {workflow.blockers.map((blocker) => (
                <p key={blocker.id} className="text-sm text-red-700">
                  • {STEP_CONFIG[blocker.step].label}: {blocker.notes || 'Étape bloquée'}
                </p>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default PatientWorkflowTracker;
