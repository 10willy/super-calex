import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Upload, 
  FileSpreadsheet, 
  Download, 
  AlertCircle, 
  CheckCircle2,
  X,
  Info
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

interface ExcelImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

interface ImportResult {
  success: boolean;
  message: string;
  details?: {
    totalRows: number;
    successCount: number;
    errorCount: number;
    errors: Array<{
      row: number;
      data: any;
      error?: string;
      errors?: string[];
    }>;
    warningCount: number;
    warnings: any[];
  };
}

const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  open,
  onOpenChange,
  onImportComplete
}) => {
  const { token } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.name.toLowerCase().endsWith('.xlsx') && !file.name.toLowerCase().endsWith('.xls')) {
        alert('Veuillez sélectionner un fichier Excel (.xlsx ou .xls)');
        return;
      }
      
      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        alert('Le fichier est trop volumineux. Taille maximale: 10MB');
        return;
      }
      
      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!selectedFile || !token) return;

    setIsUploading(true);
    setUploadProgress(0);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/patients/import/excel', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result = await response.json();

      if (response.ok) {
        setImportResult(result);
        onImportComplete();
      } else {
        setImportResult({
          success: false,
          message: result.error || 'Erreur lors de l\'import'
        });
      }
    } catch (error) {
      console.error('Error importing Excel:', error);
      setImportResult({
        success: false,
        message: 'Erreur de connexion lors de l\'import'
      });
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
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

  const handleClose = () => {
    setSelectedFile(null);
    setImportResult(null);
    setIsUploading(false);
    setUploadProgress(0);
    setShowDetails(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onOpenChange(false);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Importer des Patients depuis Excel
          </DialogTitle>
          <DialogDescription>
            Téléchargez un fichier Excel (.xlsx ou .xls) contenant les données des patients.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Template Download */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-blue-900 mb-1">
                  Besoin d'un template ?
                </h4>
                <p className="text-sm text-blue-700 mb-3">
                  Téléchargez notre template Excel avec les colonnes et formats requis.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={downloadTemplate}
                  className="text-blue-700 border-blue-300 hover:bg-blue-100"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Télécharger le Template
                </Button>
              </div>
            </div>
          </div>

          {/* File Selection */}
          <div className="space-y-3">
            <Label htmlFor="excel-file">Fichier Excel</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
              <input
                ref={fileInputRef}
                id="excel-file"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {selectedFile ? (
                <div className="space-y-2">
                  <FileSpreadsheet className="h-12 w-12 text-green-600 mx-auto" />
                  <div>
                    <p className="font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Changer de fichier
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                  <div>
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Sélectionner un fichier Excel
                    </Button>
                    <p className="text-sm text-gray-500 mt-2">
                      Ou glissez-déposez votre fichier ici
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Import en cours...</span>
                <span>{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="w-full" />
            </div>
          )}

          {/* Import Results */}
          {importResult && (
            <div className="space-y-3">
              <Alert className={importResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                <div className="flex items-start gap-2">
                  {importResult.success ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <AlertDescription className={importResult.success ? 'text-green-800' : 'text-red-800'}>
                      {importResult.message}
                    </AlertDescription>
                    
                    {importResult.details && (
                      <div className="mt-2 space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>Total lignes traitées:</span>
                          <span className="font-medium">{importResult.details.totalRows}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Succès:</span>
                          <span className="font-medium text-green-600">{importResult.details.successCount}</span>
                        </div>
                        {importResult.details.errorCount > 0 && (
                          <div className="flex justify-between">
                            <span>Erreurs:</span>
                            <span className="font-medium text-red-600">{importResult.details.errorCount}</span>
                          </div>
                        )}
                        
                        {importResult.details.errors.length > 0 && (
                          <div className="mt-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowDetails(!showDetails)}
                            >
                              {showDetails ? 'Masquer' : 'Voir'} les détails
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Alert>

              {/* Error Details */}
              {showDetails && importResult.details?.errors && (
                <div className="bg-gray-50 border rounded-lg p-3 max-h-40 overflow-y-auto">
                  <h5 className="font-medium text-gray-900 mb-2">Détails des erreurs:</h5>
                  <div className="space-y-2 text-sm">
                    {importResult.details.errors.map((error, index) => (
                      <div key={index} className="border-l-2 border-red-300 pl-3">
                        <p className="font-medium">Ligne {error.row}:</p>
                        {error.errors ? (
                          <ul className="list-disc list-inside text-red-600 ml-2">
                            {error.errors.map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-red-600 ml-2">{error.error}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            {importResult ? 'Fermer' : 'Annuler'}
          </Button>
          {!importResult && (
            <Button
              onClick={handleImport}
              disabled={!selectedFile || isUploading}
              className="min-w-24"
            >
              {isUploading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Import...
                </div>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Importer
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ExcelImportModal;
