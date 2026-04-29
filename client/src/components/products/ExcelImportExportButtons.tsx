import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ImportValidationModal } from "./ImportValidationModal";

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

interface ExcelImportExportButtonsProps {
  categoryId: string;
  categoryName: string;
}

export function ExcelImportExportButtons({
  categoryId,
  categoryName,
}: ExcelImportExportButtonsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const validateMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(
        `/api/products/categories/${categoryId}/import/validate`,
        {
          method: "POST",
          body: formData,
          credentials: "include",
        }
      );

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Error al validar archivo");
      }

      return res.json() as Promise<ValidationResult>;
    },
    onSuccess: (result) => {
      setValidationResult(result);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const applyMutation = useMutation({
    mutationFn: async (token: string) => {
      const res = await fetch(
        `/api/products/categories/${categoryId}/import/apply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ validationToken: token, fileName }),
          credentials: "include",
        }
      );

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Error al aplicar importación");
      }

      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Importación completada",
        description: "Los productos han sido actualizados correctamente.",
      });
      setValidationResult(null);
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ 
        queryKey: ["/api/products/categories", categoryId, "import-history"] 
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  async function handleExport() {
    setIsExporting(true);
    try {
      const res = await fetch(
        `/api/products/categories/${categoryId}/export`,
        { credentials: "include" }
      );

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Error al exportar");
      }

      const blob = await res.blob();
      const contentDisposition = res.headers.get("Content-Disposition");
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/);
      const downloadFilename = filenameMatch ? filenameMatch[1] : `${categoryName}_productos.xlsx`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = downloadFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Exportación completada",
        description: `Archivo ${downloadFilename} descargado.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Archivo muy grande",
        description: "El archivo debe ser menor a 5MB.",
        variant: "destructive",
      });
      return;
    }

    setFileName(file.name);
    validateMutation.mutate(file);
    e.target.value = "";
  }

  function handleConfirmImport() {
    if (validationResult?.validationToken) {
      applyMutation.mutate(validationResult.validationToken);
    }
  }

  return (
    <>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={isExporting}
          data-testid="button-export-excel"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Descargar Excel
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={validateMutation.isPending}
          data-testid="button-import-excel"
        >
          {validateMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Upload className="h-4 w-4 mr-2" />
          )}
          Importar Excel
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          onChange={handleFileSelect}
          className="hidden"
          data-testid="input-file-excel"
        />
      </div>

      {validationResult && (
        <ImportValidationModal
          isOpen={!!validationResult}
          onClose={() => setValidationResult(null)}
          onConfirm={handleConfirmImport}
          validationResult={validationResult}
          categoryName={categoryName}
          isApplying={applyMutation.isPending}
        />
      )}
    </>
  );
}
