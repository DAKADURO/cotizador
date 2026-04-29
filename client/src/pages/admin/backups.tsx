import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { 
  Database, 
  Download, 
  Trash2, 
  Plus, 
  Upload, 
  RefreshCw, 
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
  Info
} from "lucide-react";

interface Backup {
  id: string;
  filename: string;
  fileSize: number;
  fileSizeFormatted: string;
  tablesIncluded: string[];
  recordCounts: Record<string, number>;
  status: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  isExpired: boolean;
  notes: string | null;
}

interface ValidationResult {
  valid: boolean;
  error?: string;
  metadata?: {
    version: string;
    createdAt: string;
    createdBy: string;
  };
  tables?: string[];
  recordCounts?: Record<string, number>;
  totalRecords?: number;
}

interface RestoreResult {
  success: boolean;
  message?: string;
  tablesRestored: string[];
  recordsRestored: Record<string, { created: number; updated: number; skipped: number }>;
  errors: string[];
  warnings: string[];
}

export default function BackupsPage() {
  const { toast } = useToast();
  const { distributor } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);

  const { data: backups, isLoading, refetch } = useQuery<Backup[]>({
    queryKey: ["/api/admin/backups"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/backups", { notes: `Respaldo manual - ${new Date().toLocaleString('es-MX')}` });
    },
    onSuccess: () => {
      toast({ title: "Éxito", description: "Respaldo creado exitosamente" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/backups"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Error al crear respaldo", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/backups/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Éxito", description: "Respaldo eliminado" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/backups"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Error al eliminar respaldo", variant: "destructive" });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/admin/backups/restore', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Error al restaurar');
      return response.json();
    },
    onSuccess: (data: RestoreResult) => {
      setRestoreResult(data);
      if (data.success) {
        toast({ title: "Éxito", description: data.message || "Respaldo restaurado" });
      } else {
        toast({ title: "Advertencia", description: "Restauración completada con errores", variant: "destructive" });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/admin/backups"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Error al restaurar respaldo", variant: "destructive" });
    },
  });

  async function handleDownload(backup: Backup) {
    try {
      const response = await fetch(`/api/admin/backups/${backup.id}/download`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backup.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({ title: "Error", description: "Error al descargar respaldo", variant: "destructive" });
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setValidationResult(null);
    setRestoreResult(null);

    if (!file.name.endsWith('.json')) {
      toast({ title: "Error", description: "Solo se permiten archivos JSON", variant: "destructive" });
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast({ title: "Error", description: "El archivo excede el límite de 50MB", variant: "destructive" });
      return;
    }

    setSelectedFile(file);
    setValidating(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/admin/backups/validate', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      const data = await response.json();
      setValidationResult(data);
      
      if (!data.valid) {
        toast({ title: "Error", description: data.error || "Archivo inválido", variant: "destructive" });
      }
    } catch (error) {
      setValidationResult({ valid: false, error: 'Error de conexión' });
      toast({ title: "Error", description: "Error al validar archivo", variant: "destructive" });
    } finally {
      setValidating(false);
    }
  }

  function handleRestore() {
    if (!selectedFile || !validationResult?.valid) return;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('mode', restoreMode);

    restoreMutation.mutate(formData);
    setShowRestoreConfirm(false);
  }

  function clearRestoreState() {
    setSelectedFile(null);
    setValidationResult(null);
    setRestoreResult(null);
    setRestoreMode('merge');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const statusConfig: Record<string, { icon: typeof CheckCircle; color: string; label: string }> = {
    completed: { icon: CheckCircle, color: 'text-green-500', label: 'Completado' },
    failed: { icon: XCircle, color: 'text-red-500', label: 'Fallido' },
    in_progress: { icon: Clock, color: 'text-yellow-500', label: 'En progreso' },
  };

  if (distributor?.role !== 'superadmin') {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-8 text-center">
            <AlertTriangle className="h-12 w-12 mx-auto text-yellow-500 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Acceso Restringido</h2>
            <p className="text-muted-foreground">Solo SuperAdmin puede acceder a esta sección.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Respaldos del Sistema</h1>
          <p className="text-muted-foreground">Gestiona los respaldos de la base de datos</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => refetch()}
            data-testid="button-refresh-backups"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualizar
          </Button>
          <Button 
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            data-testid="button-create-backup"
          >
            {createMutation.isPending ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            Crear Respaldo
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-primary" />
            Información sobre respaldos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Los respaldos incluyen: usuarios, productos, cotizaciones, órdenes, clientes y proyectos</li>
            <li>• Los respaldos expiran automáticamente después de 7 días</li>
            <li>• Se recomienda crear respaldos antes de cambios importantes</li>
            <li>• Los respaldos se guardan en formato JSON</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-orange-500" />
            Restaurar Respaldo
          </CardTitle>
          <CardDescription>Sube un archivo de respaldo para restaurar datos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            className="hidden"
            id="backup-file-input"
            data-testid="input-backup-file"
          />
          
          <label
            htmlFor="backup-file-input"
            className={`
              block border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition
              ${selectedFile
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-muted-foreground/50'
              }
            `}
          >
            {validating ? (
              <div className="flex flex-col items-center gap-2">
                <RefreshCw className="h-8 w-8 animate-spin text-primary" />
                <span className="text-muted-foreground">Validando archivo...</span>
              </div>
            ) : selectedFile ? (
              <div className="flex flex-col items-center gap-2">
                <Database className="h-8 w-8 text-primary" />
                <span className="font-medium">{selectedFile.name}</span>
                <span className="text-sm text-muted-foreground">
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </span>
                <span className="text-sm text-primary">Clic para cambiar archivo</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <span className="text-muted-foreground">Clic o arrastra un archivo JSON de respaldo</span>
                <span className="text-sm text-muted-foreground">Máximo 50MB</span>
              </div>
            )}
          </label>

          {validationResult && (
            <div className={`p-4 rounded-lg ${
              validationResult.valid 
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800' 
                : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
            }`}>
              {validationResult.valid ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-green-800 dark:text-green-200">Archivo válido</span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground block">Versión</span>
                      <span className="font-medium">{validationResult.metadata?.version}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Fecha Original</span>
                      <span className="font-medium">
                        {validationResult.metadata?.createdAt 
                          ? new Date(validationResult.metadata.createdAt).toLocaleDateString('es-MX')
                          : 'N/A'
                        }
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Tablas</span>
                      <span className="font-medium">{validationResult.tables?.length || 0}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Total Registros</span>
                      <span className="font-medium">{validationResult.totalRecords?.toLocaleString() || 0}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm text-muted-foreground block mb-2">Registros por tabla:</span>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(validationResult.recordCounts || {}).map(([table, count]) => (
                        <Badge key={table} variant="secondary">
                          {table}: {count}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <span className="text-sm font-medium block mb-2">Modo de restauración:</span>
                    <div className="flex gap-4">
                      <label className={`
                        flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition
                        ${restoreMode === 'merge'
                          ? 'border-primary bg-primary/10'
                          : 'border-muted hover:border-muted-foreground/50'
                        }
                      `}>
                        <input
                          type="radio"
                          name="restoreMode"
                          value="merge"
                          checked={restoreMode === 'merge'}
                          onChange={() => setRestoreMode('merge')}
                          className="sr-only"
                        />
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          restoreMode === 'merge' ? 'border-primary bg-primary' : 'border-muted-foreground'
                        }`}>
                          {restoreMode === 'merge' && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <div>
                          <span className="font-medium">Fusionar</span>
                          <p className="text-xs text-muted-foreground">Agrega/actualiza sin borrar existentes</p>
                        </div>
                      </label>

                      <label className={`
                        flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition
                        ${restoreMode === 'replace'
                          ? 'border-destructive bg-destructive/10'
                          : 'border-muted hover:border-muted-foreground/50'
                        }
                      `}>
                        <input
                          type="radio"
                          name="restoreMode"
                          value="replace"
                          checked={restoreMode === 'replace'}
                          onChange={() => setRestoreMode('replace')}
                          className="sr-only"
                        />
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          restoreMode === 'replace' ? 'border-destructive bg-destructive' : 'border-muted-foreground'
                        }`}>
                          {restoreMode === 'replace' && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <div>
                          <span className="font-medium">Reemplazar</span>
                          <p className="text-xs text-muted-foreground">Elimina datos y restaura todo</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {restoreMode === 'replace' && (
                    <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
                        <div>
                          <span className="font-medium text-destructive">¡Advertencia!</span>
                          <p className="text-sm text-destructive/80">
                            El modo Reemplazar eliminará todos los datos actuales (excepto usuarios admin)
                            y los reemplazará con el respaldo. Esta acción no se puede deshacer.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button 
                      onClick={() => setShowRestoreConfirm(true)}
                      disabled={restoreMutation.isPending}
                      variant={restoreMode === 'replace' ? 'destructive' : 'default'}
                      data-testid="button-restore-backup"
                    >
                      {restoreMutation.isPending ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      Restaurar Respaldo
                    </Button>
                    <Button variant="outline" onClick={clearRestoreState}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="text-red-800 dark:text-red-200">{validationResult.error}</span>
                </div>
              )}
            </div>
          )}

          {restoreResult && (
            <div className={`p-4 rounded-lg ${
              restoreResult.success 
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800' 
                : 'bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800'
            }`}>
              <h4 className="font-medium mb-2">Resultado de la restauración:</h4>
              <p className="text-sm mb-2">{restoreResult.message}</p>
              <div className="text-sm space-y-1">
                <p>Tablas restauradas: {restoreResult.tablesRestored.join(', ')}</p>
                {restoreResult.errors.length > 0 && (
                  <div className="mt-2">
                    <p className="font-medium text-destructive">Errores:</p>
                    <ul className="list-disc list-inside">
                      {restoreResult.errors.map((error, i) => (
                        <li key={i} className="text-xs">{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {showRestoreConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" data-testid="modal-restore-confirm">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                Confirmar Restauración
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                ¿Estás seguro de que deseas restaurar este respaldo en modo <strong>{restoreMode === 'merge' ? 'Fusionar' : 'Reemplazar'}</strong>?
              </p>
              {restoreMode === 'replace' && (
                <p className="text-sm text-destructive">
                  Esto eliminará los datos existentes y no se puede deshacer.
                </p>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowRestoreConfirm(false)}>
                  Cancelar
                </Button>
                <Button 
                  variant={restoreMode === 'replace' ? 'destructive' : 'default'}
                  onClick={handleRestore}
                  data-testid="button-confirm-restore"
                >
                  Confirmar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Respaldos Disponibles
          </CardTitle>
          <CardDescription>Lista de respaldos del sistema</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : !backups || backups.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No hay respaldos disponibles
            </div>
          ) : (
            <div className="space-y-4">
              {backups.map((backup) => {
                const StatusIcon = statusConfig[backup.status]?.icon || Clock;
                const statusColor = statusConfig[backup.status]?.color || 'text-gray-500';
                const statusLabel = statusConfig[backup.status]?.label || backup.status;

                return (
                  <div 
                    key={backup.id} 
                    className="flex items-center justify-between p-4 border rounded-lg"
                    data-testid={`backup-item-${backup.id}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{backup.filename}</span>
                        <Badge variant={backup.isExpired ? 'destructive' : 'secondary'}>
                          {backup.isExpired ? 'Expirado' : statusLabel}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{backup.fileSizeFormatted}</span>
                        <span>•</span>
                        <span>{new Date(backup.createdAt).toLocaleString('es-MX')}</span>
                        <span>•</span>
                        <span>Expira: {new Date(backup.expiresAt).toLocaleDateString('es-MX')}</span>
                      </div>
                      {backup.recordCounts && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {Object.entries(backup.recordCounts).slice(0, 5).map(([table, count]) => (
                            <Badge key={table} variant="outline" className="text-xs">
                              {table}: {count}
                            </Badge>
                          ))}
                          {Object.keys(backup.recordCounts).length > 5 && (
                            <Badge variant="outline" className="text-xs">
                              +{Object.keys(backup.recordCounts).length - 5} más
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDownload(backup)}
                        disabled={backup.isExpired}
                        data-testid={`button-download-${backup.id}`}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          if (confirm(`¿Eliminar respaldo ${backup.filename}?`)) {
                            deleteMutation.mutate(backup.id);
                          }
                        }}
                        data-testid={`button-delete-${backup.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
