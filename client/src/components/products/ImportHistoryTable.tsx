import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Download, Upload, History } from "lucide-react";

interface ImportLog {
  id: string;
  categoryId: string;
  fileName: string | null;
  totalRows: number | null;
  createdCount: number | null;
  updatedCount: number | null;
  deactivatedCount: number | null;
  errorCount: number | null;
  status: string | null;
  action: string | null;
  userId: string | null;
  createdAt: string | null;
  completedAt: string | null;
}

interface ImportHistoryTableProps {
  categoryId: string;
}

export function ImportHistoryTable({ categoryId }: ImportHistoryTableProps) {
  const { data: logs, isLoading } = useQuery<ImportLog[]>({
    queryKey: ["/api/products/categories", categoryId, "import-history"],
    queryFn: async () => {
      const res = await fetch(
        `/api/products/categories/${categoryId}/import-history`,
        { credentials: "include" }
      );
      if (!res.ok) {
        throw new Error("Error al cargar historial");
      }
      return res.json();
    },
    enabled: !!categoryId,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>No hay historial de importaciones para esta categoría.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Acción</TableHead>
            <TableHead className="w-[160px]">Fecha</TableHead>
            <TableHead>Archivo</TableHead>
            <TableHead className="text-center w-[80px]">Nuevos</TableHead>
            <TableHead className="text-center w-[100px]">Actualizados</TableHead>
            <TableHead className="text-center w-[100px]">Desactivados</TableHead>
            <TableHead className="text-center w-[80px]">Errores</TableHead>
            <TableHead className="w-[100px]">Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell>
                {log.action === "export" ? (
                  <Badge variant="outline" className="gap-1">
                    <Download className="h-3 w-3" />
                    Export
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <Upload className="h-3 w-3" />
                    Import
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-sm">
                {log.createdAt
                  ? format(new Date(log.createdAt), "dd MMM yyyy HH:mm", {
                      locale: es,
                    })
                  : "-"}
              </TableCell>
              <TableCell className="font-mono text-sm truncate max-w-[200px]">
                {log.fileName || "-"}
              </TableCell>
              <TableCell className="text-center">
                {log.action === "import" ? (
                  <Badge variant="secondary">{log.createdCount || 0}</Badge>
                ) : (
                  "-"
                )}
              </TableCell>
              <TableCell className="text-center">
                {log.action === "import" ? (
                  <Badge variant="secondary">{log.updatedCount || 0}</Badge>
                ) : (
                  "-"
                )}
              </TableCell>
              <TableCell className="text-center">
                {log.action === "import" ? (
                  <Badge variant="secondary">{log.deactivatedCount || 0}</Badge>
                ) : (
                  "-"
                )}
              </TableCell>
              <TableCell className="text-center">
                {log.action === "import" ? (
                  <Badge
                    variant={log.errorCount && log.errorCount > 0 ? "destructive" : "secondary"}
                  >
                    {log.errorCount || 0}
                  </Badge>
                ) : (
                  "-"
                )}
              </TableCell>
              <TableCell>
                <Badge
                  variant={log.status === "completed" ? "default" : "secondary"}
                >
                  {log.status === "completed" ? "Completado" : log.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
