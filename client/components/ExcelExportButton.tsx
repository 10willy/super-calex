import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { 
  Download, 
  FileSpreadsheet, 
  ChevronDown,
  Loader2
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { usePermissions } from '@/hooks/usePermissions';

interface ExcelExportButtonProps {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}

const ExcelExportButton: React.FC<ExcelExportButtonProps> = ({
  variant = 'outline',
  size = 'default',
  className = ''
}) => {
  const { token } = useAuth();
  const permissions = usePermissions();
  const [isExporting, setIsExporting] = useState(false);

  // Check if user has export permissions
  if (!permissions.canExportPatients()) {
    return null;
  }

  const handleExport = async () => {
    if (!token || isExporting) return;

    setIsExporting(true);
    try {
      const response = await fetch('/api/patients/export/excel', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        // Get filename from response headers if available
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = 'patients_export.xlsx';
        if (contentDisposition) {
          const matches = contentDisposition.match(/filename="(.+)"/);
          if (matches) {
            filename = matches[1];
          }
        }
        
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        console.log('✅ Excel export downloaded successfully');
      } else {
        const errorData = await response.json();
        console.error('❌ Export failed:', errorData);
        alert('Erreur lors de l\'export: ' + (errorData.error || 'Erreur inconnue'));
      }
    } catch (error) {
      console.error('❌ Error exporting Excel:', error);
      alert('Erreur de connexion lors de l\'export');
    } finally {
      setIsExporting(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const response = await fetch('/api/patients/template/excel', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'template_patients.xlsx';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Erreur lors du téléchargement du template');
      }
    } catch (error) {
      console.error('Error downloading template:', error);
      alert('Erreur de connexion lors du téléchargement');
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={variant} 
          size={size} 
          className={className}
          disabled={isExporting}
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-4 w-4 mr-2" />
          )}
          Excel
          <ChevronDown className="h-4 w-4 ml-2" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Fichiers Excel</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <DropdownMenuItem 
          onClick={handleExport}
          disabled={isExporting}
          className="cursor-pointer"
        >
          <Download className="h-4 w-4 mr-2" />
          {isExporting ? 'Export en cours...' : 'Exporter tous les patients'}
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem 
          onClick={downloadTemplate}
          className="cursor-pointer"
        >
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Télécharger template
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ExcelExportButton;
