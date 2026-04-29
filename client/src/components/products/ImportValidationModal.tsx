import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Plus,
  Pencil,
  XCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface ValidationResult {
  valid: boolean;
  validationToken: string;
  summary: {
    totalRows: number;
    newProducts: number;
    updatedProducts: number;
    deactivatedProducts: number;
    unchangedProducts: number;
    errors: Array<{ row: number; field: string; message: string }>;
  };
  priceAlerts: Array<{
    itemCode: string;
    oldPrice: number;
    newPrice: number;
    changePercent: number;
  }>;
  changes: Array<{
    itemCode: string;
    type: "new" | "update" | "deactivate";
    fields: Array<{ field: string; oldValue: any; newValue: any }>;
  }>;
}

interface ImportValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  validationResult: ValidationResult;
  categoryName: string;
  isApplying: boolean;
}

export function ImportValidationModal({
  isOpen,
  onClose,
  onConfirm,
  validationResult,
  categoryName,
  isApplying,
}: ImportValidationModalProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [showPriceAlerts, setShowPriceAlerts] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const { summary, priceAlerts, changes } = validationResult;
  const hasErrors = summary.errors.length > 0;
  const hasPriceAlerts = priceAlerts.length > 0;
  const hasChanges =
    summary.newProducts > 0 ||
    summary.updatedProducts > 0 ||
    summary.deactivatedProducts > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Resumen de Importación</DialogTitle>
          <DialogDescription>Categoría: {categoryName}</DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-green-500" />
                <span className="text-sm">Productos nuevos:</span>
                <Badge variant="secondary">{summary.newProducts}</Badge>
              </div>
              <div className="flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-500" />
                <span className="text-sm">Actualizados:</span>
                <Badge variant="secondary">{summary.updatedProducts}</Badge>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-orange-500" />
                <span className="text-sm">A desactivar:</span>
                <Badge variant="secondary">{summary.deactivatedProducts}</Badge>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                <span className="text-sm">Alertas precio:</span>
                <Badge variant={hasPriceAlerts ? "destructive" : "secondary"}>
                  {priceAlerts.length}
                </Badge>
              </div>
            </div>

            {hasErrors && (
              <div className="p-4 border border-destructive/50 bg-destructive/10 rounded-lg">
                <div className="flex items-center gap-2 text-destructive mb-2">
                  <AlertCircle className="h-4 w-4" />
                  <span className="font-medium">
                    Se encontraron {summary.errors.length} errores
                  </span>
                </div>
                <Collapsible open={showErrors} onOpenChange={setShowErrors}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full justify-start">
                      {showErrors ? (
                        <ChevronDown className="h-4 w-4 mr-2" />
                      ) : (
                        <ChevronRight className="h-4 w-4 mr-2" />
                      )}
                      Ver errores
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 space-y-1 text-sm">
                      {summary.errors.slice(0, 20).map((err, i) => (
                        <div key={i} className="text-destructive">
                          Fila {err.row}: {err.field} - {err.message}
                        </div>
                      ))}
                      {summary.errors.length > 20 && (
                        <div className="text-muted-foreground">
                          ... y {summary.errors.length - 20} errores más
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}

            {hasPriceAlerts && (
              <div className="p-4 border border-yellow-500/50 bg-yellow-500/10 rounded-lg">
                <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 mb-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="font-medium">
                    {priceAlerts.length} productos con cambios de precio
                    mayores al 20%
                  </span>
                </div>
                <Collapsible
                  open={showPriceAlerts}
                  onOpenChange={setShowPriceAlerts}
                >
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full justify-start">
                      {showPriceAlerts ? (
                        <ChevronDown className="h-4 w-4 mr-2" />
                      ) : (
                        <ChevronRight className="h-4 w-4 mr-2" />
                      )}
                      Ver alertas
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 space-y-1 text-sm">
                      {priceAlerts.slice(0, 20).map((alert, i) => (
                        <div key={i} className="flex justify-between">
                          <span className="font-mono">{alert.itemCode}</span>
                          <span>
                            ${alert.oldPrice.toFixed(2)} → $
                            {alert.newPrice.toFixed(2)}{" "}
                            <span
                              className={
                                alert.newPrice > alert.oldPrice
                                  ? "text-red-500"
                                  : "text-green-500"
                              }
                            >
                              ({alert.newPrice > alert.oldPrice ? "+" : "-"}
                              {alert.changePercent}%)
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}

            {hasChanges && (
              <Collapsible open={showDetails} onOpenChange={setShowDetails}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full justify-start">
                    {showDetails ? (
                      <ChevronDown className="h-4 w-4 mr-2" />
                    ) : (
                      <ChevronRight className="h-4 w-4 mr-2" />
                    )}
                    Ver detalle de cambios ({changes.length})
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 space-y-2">
                    {changes.slice(0, 50).map((change, i) => (
                      <div
                        key={i}
                        className="p-2 bg-muted rounded text-sm flex items-start gap-2"
                      >
                        {change.type === "new" && (
                          <Badge variant="default" className="bg-green-500">
                            Nuevo
                          </Badge>
                        )}
                        {change.type === "update" && (
                          <Badge variant="default" className="bg-blue-500">
                            Actualizar
                          </Badge>
                        )}
                        {change.type === "deactivate" && (
                          <Badge variant="default" className="bg-orange-500">
                            Desactivar
                          </Badge>
                        )}
                        <span className="font-mono">{change.itemCode}</span>
                      </div>
                    ))}
                    {changes.length > 50 && (
                      <div className="text-muted-foreground text-sm">
                        ... y {changes.length - 50} cambios más
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {!hasChanges && !hasErrors && (
              <div className="p-4 text-center text-muted-foreground">
                No hay cambios para aplicar. Todos los productos están
                actualizados.
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={isApplying}>
            Cancelar
          </Button>
          <Button
            onClick={onConfirm}
            disabled={hasErrors || !hasChanges || isApplying}
            data-testid="button-confirm-import"
          >
            {isApplying ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Aplicando...
              </>
            ) : (
              "Confirmar Importación"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
