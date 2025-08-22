import { Link } from 'react-router-dom';
import { ArrowLeft, Construction, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface PlaceholderPageProps {
  title: string;
  description: string;
  moduleName: string;
}

export default function PlaceholderPage({ title, description, moduleName }: PlaceholderPageProps) {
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
                  <p className="text-xs text-slate-500">{title}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center">
              <div className="mx-auto bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                <Construction className="h-8 w-8 text-orange-600" />
              </div>
              <CardTitle className="text-2xl">{title}</CardTitle>
              <CardDescription className="text-base">{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-blue-50 p-6 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Module en développement</h3>
                <p className="text-blue-700 text-sm">
                  Le module <strong>{moduleName}</strong> est actuellement en cours de développement. 
                  Il sera bientôt disponible avec toutes les fonctionnalités nécessaires pour 
                  optimiser votre workflow au cabinet CALEX'OPTIC.
                </p>
              </div>

              <div className="text-left space-y-3">
                <h4 className="font-medium text-slate-900">Fonctionnalités prévues :</h4>
                <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                  {moduleName === 'Gestion Patients' && (
                    <>
                      <li>Création et modification de dossiers patients</li>
                      <li>Historique médical complet</li>
                      <li>Suivi des consultations et prescriptions</li>
                      <li>Gestion des informations d'assurance</li>
                    </>
                  )}
                  {moduleName === 'Prospection Commerciale' && (
                    <>
                      <li>Planification des rendez-vous commerciaux</li>
                      <li>Suivi des prospects et clients</li>
                      <li>Gestion des commerciaux et territoires</li>
                      <li>Rapports d'activité commerciale</li>
                    </>
                  )}
                  {moduleName === 'Consultations Médicales' && (
                    <>
                      <li>Interface de consultation pour médecins</li>
                      <li>Saisie des prescriptions optiques</li>
                      <li>Prescription d'examens complémentaires</li>
                      <li>Notes médicales et recommandations</li>
                    </>
                  )}
                  {moduleName === 'Gestion Assurance' && (
                    <>
                      <li>Génération de factures proforma</li>
                      <li>Suivi des prises en charge</li>
                      <li>Communication avec les assureurs</li>
                      <li>Historique des remboursements</li>
                    </>
                  )}
                  {moduleName === 'Atelier Technique' && (
                    <>
                      <li>Suivi des commandes de verres</li>
                      <li>Contrôle qualité et vérification</li>
                      <li>Montage et ajustements</li>
                      <li>Notification de fin de production</li>
                    </>
                  )}
                  {moduleName === 'Caisse & Paiements' && (
                    <>
                      <li>Encaissement et gestion des paiements</li>
                      <li>Génération automatique de reçus PDF</li>
                      <li>Suivi des impayés</li>
                      <li>Rapports financiers</li>
                    </>
                  )}
                </ul>
              </div>

              <div className="flex justify-center space-x-3">
                <Link to="/">
                  <Button>
                    Retour au tableau de bord
                  </Button>
                </Link>
                <Button variant="outline">
                  Nous contacter pour plus d'infos
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
