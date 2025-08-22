import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Settings } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export const AuthEmergencyButton: React.FC = () => {
  const { user, token } = useAuth();
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Afficher le bouton si pas d'authentification ou problèmes détectés
  const hasAuthProblems = !user || !token;
  
  if (!hasAuthProblems && !isExpanded) {
    return (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-4 right-4 opacity-50 hover:opacity-100"
      >
        <Settings className="h-4 w-4" />
      </Button>
    );
  }
  
  const fixAuth = async () => {
    try {
      // Tentative de fix rapide
      const response = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Authentification réinitialisée ! Rechargement de la page...');
        window.location.reload();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      alert('❌ Erreur: ' + error.message + '\n\nAllez dans le diagnostic pour plus de détails.');
      window.location.href = '/auth-diagnostic';
    }
  };
  
  const goToDiagnostic = () => {
    window.location.href = '/auth-diagnostic';
  };
  
  return (
    <div className="fixed bottom-4 right-4 bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg max-w-sm">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="h-5 w-5 text-red-500" />
        <span className="font-medium text-red-800">Problème d'Authentification</span>
      </div>
      
      <p className="text-sm text-red-700 mb-3">
        Erreurs 401 détectées. Cela empêche la création d'utilisateurs.
      </p>
      
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={fixAuth}
          className="bg-red-600 hover:bg-red-700 text-white"
        >
          Correction Rapide
        </Button>
        
        <Button
          size="sm"
          variant="outline"
          onClick={goToDiagnostic}
        >
          Diagnostic Complet
        </Button>
        
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setIsExpanded(false)}
        >
          ×
        </Button>
      </div>
    </div>
  );
};

export default AuthEmergencyButton;
