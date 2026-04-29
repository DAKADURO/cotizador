import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Calendar, DollarSign, Phone, Mail, Clock, Plus, FileText, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Project } from "@shared/schema";

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  active: { label: "Activo", variant: "default" },
  quoted: { label: "Cotizado", variant: "secondary" },
  won: { label: "Ganado", variant: "default" },
  lost: { label: "Perdido", variant: "destructive" },
};

interface ProjectUpdate {
  id: string;
  updateType: string;
  description: string;
  createdAt: string;
}

interface ProjectWithUpdates extends Project {
  updates: ProjectUpdate[];
}

export default function ProjectDetailPage() {
  const [, params] = useRoute("/proyectos/:id");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<string>("");

  const { data: project, isLoading } = useQuery<ProjectWithUpdates>({
    queryKey: ["/api/projects", params?.id],
    enabled: !!params?.id,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { description: string; updateType: string; status?: string }) => {
      const res = await apiRequest("POST", `/api/projects/${params?.id}/update`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", params?.id] });
      setDialogOpen(false);
      setNewStatus("");
      toast({
        title: "Actualización registrada",
        description: "El proyecto ha sido actualizado exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el proyecto",
        variant: "destructive",
      });
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateMutation.mutate({
      description: formData.get("description") as string,
      updateType: formData.get("updateType") as string,
      status: newStatus || undefined,
    });
  }

  if (isLoading) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Cargando proyecto...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Proyecto no encontrado
      </div>
    );
  }

  const status = statusLabels[project.status as keyof typeof statusLabels] || statusLabels.active;
  const protectionDate = project.protectionExpiresAt ? new Date(project.protectionExpiresAt) : new Date();
  const isExpired = protectionDate < new Date();
  const daysRemaining = Math.max(0, Math.ceil((protectionDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/proyectos")} data-testid="button-back">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-muted-foreground">{project.projectNumber}</span>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <h1 className="text-2xl font-bold">{project.customerName}</h1>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Estado de Protección
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isExpired ? (
              <div className="p-4 rounded-md bg-destructive/10 border border-destructive/20">
                <p className="font-medium text-destructive">Protección expirada</p>
                <p className="text-sm text-muted-foreground">
                  La protección de 90 días ha expirado. Actualiza el proyecto para renovarla.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-md bg-primary/10 border border-primary/20">
                <p className="font-medium text-primary">Protección activa</p>
                <p className="text-sm text-muted-foreground">
                  {daysRemaining} días restantes (expira el {protectionDate.toLocaleDateString("es-MX")})
                </p>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              Registrado el {project.createdAt ? new Date(project.createdAt).toLocaleDateString("es-MX") : "N/A"}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Información de Contacto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{project.customerPhone}</span>
            </div>
            {project.customerEmail && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{project.customerEmail}</span>
              </div>
            )}
            {project.estimatedValueUsd && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span>${Number(project.estimatedValueUsd).toLocaleString()} USD estimado</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Descripción del Proyecto</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap">{project.projectDescription}</p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Historial de Actualizaciones</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-update">
              <Plus className="h-4 w-4 mr-2" />
              Agregar Actualización
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nueva Actualización</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="updateType">Tipo de Actualización</Label>
                <Select name="updateType" defaultValue="activity">
                  <SelectTrigger data-testid="select-update-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="activity">Actividad general</SelectItem>
                    <SelectItem value="meeting">Reunión</SelectItem>
                    <SelectItem value="quote_sent">Cotización enviada</SelectItem>
                    <SelectItem value="follow_up">Seguimiento</SelectItem>
                    <SelectItem value="negotiation">Negociación</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descripción *</Label>
                <Textarea
                  id="description"
                  name="description"
                  required
                  placeholder="Describe la actualización del proyecto..."
                  className="min-h-[100px]"
                  data-testid="input-update-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Cambiar Estado (opcional)</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger data-testid="select-new-status">
                    <SelectValue placeholder="Sin cambio" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Activo</SelectItem>
                    <SelectItem value="quoted">Cotizado</SelectItem>
                    <SelectItem value="won">Ganado</SelectItem>
                    <SelectItem value="lost">Perdido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateMutation.isPending} data-testid="button-submit-update">
                  {updateMutation.isPending ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {project.updates && project.updates.length > 0 ? (
          project.updates.map((update) => (
            <Card key={update.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Clock className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium capitalize">{update.updateType.replace(/_/g, " ")}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(update.createdAt).toLocaleDateString("es-MX", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{update.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No hay actualizaciones registradas
            </CardContent>
          </Card>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={() => navigate("/cotizaciones/nueva")} data-testid="button-create-quote">
          <FileText className="h-4 w-4 mr-2" />
          Crear Cotización para este Proyecto
        </Button>
      </div>
    </div>
  );
}
