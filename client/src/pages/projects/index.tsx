import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Plus, Search, FolderOpen, Calendar, DollarSign, Phone, Mail, ChevronRight, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Project } from "@shared/schema";

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  active: { label: "Activo", variant: "default" },
  quoted: { label: "Cotizado", variant: "secondary" },
  won: { label: "Ganado", variant: "default" },
  lost: { label: "Perdido", variant: "destructive" },
};

export default function ProjectsListPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      projectDescription: string;
      estimatedValueUsd?: string;
    }) => {
      const res = await apiRequest("POST", "/api/projects", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      setDialogOpen(false);
      toast({
        title: "Proyecto registrado",
        description: "El proyecto ha sido registrado exitosamente con 90 días de protección.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo registrar el proyecto",
        variant: "destructive",
      });
    },
  });

  const filteredProjects = projects.filter((p) =>
    p.customerName.toLowerCase().includes(search.toLowerCase()) ||
    p.projectDescription.toLowerCase().includes(search.toLowerCase()) ||
    p.projectNumber.toLowerCase().includes(search.toLowerCase())
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      customerName: formData.get("customerName") as string,
      customerPhone: formData.get("customerPhone") as string,
      customerEmail: formData.get("customerEmail") as string || undefined,
      projectDescription: formData.get("projectDescription") as string,
      estimatedValueUsd: formData.get("estimatedValueUsd") as string || undefined,
    });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Proyectos / Leads</h1>
          <p className="text-muted-foreground">
            Registra tus prospectos para protección de 90 días y obtener +5% de descuento
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-project">
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Proyecto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Registrar Nuevo Proyecto</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerName">Nombre del Cliente *</Label>
                <Input
                  id="customerName"
                  name="customerName"
                  required
                  placeholder="Empresa o contacto"
                  data-testid="input-customer-name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="customerPhone">Teléfono *</Label>
                  <Input
                    id="customerPhone"
                    name="customerPhone"
                    type="tel"
                    required
                    placeholder="10 dígitos"
                    data-testid="input-customer-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customerEmail">Email</Label>
                  <Input
                    id="customerEmail"
                    name="customerEmail"
                    type="email"
                    placeholder="email@empresa.com"
                    data-testid="input-customer-email"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="projectDescription">Descripción del Proyecto *</Label>
                <Textarea
                  id="projectDescription"
                  name="projectDescription"
                  required
                  placeholder="Describe el proyecto, requerimientos, ubicación..."
                  className="min-h-[100px]"
                  data-testid="input-project-description"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="estimatedValueUsd">Valor Estimado (USD)</Label>
                <Input
                  id="estimatedValueUsd"
                  name="estimatedValueUsd"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  data-testid="input-estimated-value"
                />
              </div>
              <div className="bg-muted p-3 rounded-md text-sm space-y-1">
                <p className="font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-primary" />
                  Beneficios del registro
                </p>
                <ul className="text-muted-foreground space-y-1 ml-6">
                  <li>90 días de protección exclusiva del cliente</li>
                  <li>+5% de descuento adicional en cotizaciones</li>
                  <li>Seguimiento de estado del proyecto</li>
                </ul>
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-project">
                  {createMutation.isPending ? "Registrando..." : "Registrar Proyecto"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar proyectos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          data-testid="input-search-projects"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Cargando proyectos...</div>
      ) : filteredProjects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-medium mb-2">No hay proyectos registrados</h3>
            <p className="text-muted-foreground mb-4">
              Registra tus prospectos para protegerlos y obtener mejores descuentos.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Registrar Primer Proyecto
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredProjects.map((project) => {
            const status = statusLabels[project.status as keyof typeof statusLabels] || statusLabels.active;
            const protectionDate = project.protectionExpiresAt ? new Date(project.protectionExpiresAt) : new Date();
            const isExpired = protectionDate < new Date();

            return (
              <Card
                key={project.id}
                className="cursor-pointer hover-elevate"
                onClick={() => navigate(`/proyectos/${project.id}`)}
                data-testid={`card-project-${project.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm text-muted-foreground">
                          {project.projectNumber}
                        </span>
                        <Badge variant={status.variant}>{status.label}</Badge>
                        {isExpired && (
                          <Badge variant="outline" className="text-destructive border-destructive">
                            Protección expirada
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-medium truncate">{project.customerName}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {project.projectDescription}
                      </p>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {project.customerPhone}
                        </span>
                        {project.customerEmail && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {project.customerEmail}
                          </span>
                        )}
                        {project.estimatedValueUsd && (
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            ${Number(project.estimatedValueUsd).toLocaleString()} USD
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Protección hasta: {protectionDate.toLocaleDateString("es-MX")}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
