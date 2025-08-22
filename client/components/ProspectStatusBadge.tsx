import { Badge } from '@/components/ui/badge';
import { 
  User, 
  Calendar, 
  Stethoscope, 
  CheckCircle, 
  FileText, 
  Package, 
  Wrench, 
  Truck, 
  XCircle, 
  Clock,
  AlertTriangle 
} from 'lucide-react';
import type { ProspectStatus } from '@shared/api';

interface ProspectStatusBadgeProps {
  status: ProspectStatus;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig = {
  prospect: {
    label: 'Prospect',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: User,
    description: 'Nouveau prospect créé'
  },
  scheduled: {
    label: 'RDV Programmé',
    color: 'bg-orange-100 text-orange-800 border-orange-200',
    icon: Calendar,
    description: 'Rendez-vous programmé'
  },
  in_consultation: {
    label: 'En Consultation',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: Stethoscope,
    description: 'En cours de consultation'
  },
  completed: {
    label: 'Consultation Terminée',
    color: 'bg-teal-100 text-teal-800 border-teal-200',
    icon: CheckCircle,
    description: 'Consultation terminée'
  },
  quoted: {
    label: 'Devis Émis',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: FileText,
    description: 'Devis généré et envoyé'
  },
  ordered: {
    label: 'Commande Passée',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    icon: Package,
    description: 'Commande confirmée'
  },
  in_production: {
    label: 'En Production',
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    icon: Wrench,
    description: 'Lunettes en cours de fabrication'
  },
  ready: {
    label: 'Prêt',
    color: 'bg-lime-100 text-lime-800 border-lime-200',
    icon: CheckCircle,
    description: 'Prêt pour livraison'
  },
  delivered: {
    label: 'Livré',
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: Truck,
    description: 'Commande livrée'
  },
  cancelled: {
    label: 'Annulé',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircle,
    description: 'Prospect ou commande annulé'
  },
  no_show: {
    label: 'Absent',
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: AlertTriangle,
    description: 'Absent au rendez-vous'
  }
};

export function ProspectStatusBadge({ status, showIcon = true, size = 'md' }: ProspectStatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.prospect;
  const Icon = config.icon;
  
  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  return (
    <Badge 
      className={`${config.color} ${sizeClasses[size]} font-medium border inline-flex items-center gap-1`}
      title={config.description}
    >
      {showIcon && <Icon className={`${size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'}`} />}
      {config.label}
    </Badge>
  );
}

export function getStatusProgress(status: ProspectStatus): number {
  const progressMap = {
    prospect: 10,
    scheduled: 20,
    in_consultation: 30,
    completed: 40,
    quoted: 50,
    ordered: 60,
    in_production: 75,
    ready: 90,
    delivered: 100,
    cancelled: 0,
    no_show: 0
  };
  
  return progressMap[status] || 0;
}

export function getNextStatus(currentStatus: ProspectStatus): ProspectStatus[] {
  const workflow = {
    prospect: ['scheduled', 'cancelled'],
    scheduled: ['in_consultation', 'no_show', 'cancelled'],
    in_consultation: ['completed', 'cancelled'],
    completed: ['quoted', 'cancelled'],
    quoted: ['ordered', 'cancelled'],
    ordered: ['in_production', 'cancelled'],
    in_production: ['ready', 'cancelled'],
    ready: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: ['prospect'], // Possibilité de réactiver
    no_show: ['scheduled', 'cancelled'] // Possibilité de reprogrammer
  };
  
  return workflow[currentStatus] || [];
}

export function canTransitionTo(from: ProspectStatus, to: ProspectStatus): boolean {
  const allowedTransitions = getNextStatus(from);
  return allowedTransitions.includes(to);
}

export { statusConfig };
