import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Users, Check, X, Shield, Clock, UserCheck, UserX, AlertTriangle, Trash2, Award, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import type { Distributor, AccessRequest } from "@shared/schema";

const roleLabels: Record<string, string> = {
  superadmin: "Super Admin",
  admin: "Administrador",
  distribuidor: "Distribuidor",
  asociado: "Asociado",
};

const levelLabels: Record<string, { name: string; discount: number }> = {
  bronce: { name: "Bronce", discount: 30 },
  plata: { name: "Plata", discount: 35 },
  oro: { name: "Oro", discount: 40 },
  platino: { name: "Platino", discount: 50 },
  partner: { name: "Partner", discount: 65 },
};

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  active: { label: "Activo", variant: "default" },
  pending: { label: "Pendiente", variant: "secondary" },
  inactive: { label: "Inactivo", variant: "outline" },
  rejected: { label: "Rechazado", variant: "destructive" },
};

export default function AdminUsersPage() {
  const { toast } = useToast();
  const { distributor, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<Distributor | null>(null);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [newRole, setNewRole] = useState<string>("");
  const [newLevel, setNewLevel] = useState<string>("");
  const [customDiscount, setCustomDiscount] = useState<string>("");

  const isSuperAdmin = distributor?.role === "superadmin";
  const isAdmin = distributor?.role && ["superadmin", "admin"].includes(distributor.role);

  useEffect(() => {
    if (!authLoading && distributor && !isAdmin) {
      navigate("/dashboard");
      toast({
        title: "Acceso denegado",
        description: "No tienes permisos para acceder a esta sección.",
        variant: "destructive",
      });
    }
  }, [authLoading, distributor, isAdmin, navigate, toast]);

  const { data: allUsers = [], isLoading: loadingAll } = useQuery<Distributor[]>({
    queryKey: ["/api/admin/users"],
    enabled: !!isAdmin,
  });

  const { data: pendingUsers = [], isLoading: loadingPending } = useQuery<Distributor[]>({
    queryKey: ["/api/admin/users/pending"],
    enabled: !!isAdmin,
  });

  const { data: accessRequests = [], isLoading: loadingRequests } = useQuery<AccessRequest[]>({
    queryKey: ["/api/admin/access-requests", "pending"],
    queryFn: async () => {
      const res = await fetch("/api/admin/access-requests?status=pending", { credentials: "include" });
      if (!res.ok) throw new Error("Error al cargar solicitudes");
      return res.json();
    },
    enabled: !!isAdmin,
  });

  if (authLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex h-full items-center justify-center flex-col gap-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <h2 className="text-lg font-semibold">Acceso denegado</h2>
        <p className="text-muted-foreground">No tienes permisos para acceder a esta sección.</p>
      </div>
    );
  }

  const approveMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", `/api/admin/users/${userId}/approve`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/pending"] });
      toast({
        title: "Usuario aprobado",
        description: "El usuario ahora puede acceder al sistema.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo aprobar el usuario",
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", `/api/admin/users/${userId}/reject`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/pending"] });
      toast({
        title: "Usuario rechazado",
        description: "La solicitud ha sido rechazada.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo rechazar el usuario",
        variant: "destructive",
      });
    },
  });

  const approveRequestMutation = useMutation({
    mutationFn: async ({ requestId, role, level }: { requestId: string; role?: string; level?: string }) => {
      const res = await apiRequest("POST", `/api/admin/access-requests/${requestId}/approve`, { role, level });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/access-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Solicitud aprobada",
        description: "El usuario ha sido creado y notificado por email.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo aprobar la solicitud",
        variant: "destructive",
      });
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const res = await apiRequest("POST", `/api/admin/access-requests/${requestId}/reject`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/access-requests"] });
      toast({
        title: "Solicitud rechazada",
        description: "La solicitud ha sido rechazada.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo rechazar la solicitud",
        variant: "destructive",
      });
    },
  });

  const roleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/users/${userId}/role`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Rol actualizado",
        description: "El rol del usuario ha sido actualizado.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el rol",
        variant: "destructive",
      });
    },
  });

  const levelMutation = useMutation({
    mutationFn: async ({ userId, level }: { userId: string; level: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/users/${userId}/level`, { level });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Nivel actualizado",
        description: "El nivel del distribuidor ha sido actualizado.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el nivel",
        variant: "destructive",
      });
    },
  });

  const discountMutation = useMutation({
    mutationFn: async ({ userId, customDiscount }: { userId: string; customDiscount: string | null }) => {
      const res = await apiRequest("PATCH", `/api/admin/users/${userId}/discount`, { customDiscount });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Descuento actualizado",
        description: "El descuento personalizado ha sido guardado.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el descuento",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("DELETE", `/api/admin/users/${userId}`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/pending"] });
      setDeleteDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: "Usuario eliminado",
        description: "El usuario ha sido eliminado del sistema.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el usuario",
        variant: "destructive",
      });
    },
  });

  const filteredUsers = allUsers.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      u.contactName?.toLowerCase().includes(search.toLowerCase())
  );

  function handleRoleChange() {
    if (!selectedUser || !newRole) return;
    roleMutation.mutate({
      userId: selectedUser.id,
      role: newRole,
    });
  }

  function handleLevelChange() {
    if (!selectedUser || !newLevel) return;
    levelMutation.mutate({
      userId: selectedUser.id,
      level: newLevel,
    });
  }

  function handleDiscountChange() {
    if (!selectedUser) return;
    discountMutation.mutate({
      userId: selectedUser.id,
      customDiscount: customDiscount || null,
    });
  }

  function handleDeleteUser() {
    if (!selectedUser) return;
    deleteMutation.mutate(selectedUser.id);
  }

  function openEditDialog(user: Distributor) {
    setSelectedUser(user);
    setNewRole(user.role);
    setNewLevel(user.distributorLevel || "bronce");
    setCustomDiscount(user.vipDiscountPercent || "");
    setRoleDialogOpen(true);
  }

  function openDeleteDialog(user: Distributor) {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Administración de Usuarios</h1>
        <p className="text-muted-foreground">
          Gestiona aprobaciones, roles y permisos de usuarios
        </p>
      </div>

      <Tabs defaultValue="requests">
        <TabsList>
          <TabsTrigger value="requests" className="flex items-center gap-2" data-testid="tab-requests">
            <UserPlus className="h-4 w-4" />
            Solicitudes
            {accessRequests.length > 0 && (
              <Badge variant="destructive" className="ml-1">{accessRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="pending" className="flex items-center gap-2" data-testid="tab-pending">
            <Clock className="h-4 w-4" />
            Pendientes
            {pendingUsers.length > 0 && (
              <Badge variant="secondary" className="ml-1">{pendingUsers.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="all" className="flex items-center gap-2" data-testid="tab-all">
            <Users className="h-4 w-4" />
            Todos los Usuarios
          </TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-4">
          {loadingRequests ? (
            <div className="text-center py-8 text-muted-foreground">Cargando solicitudes...</div>
          ) : accessRequests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <UserCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-medium mb-2">No hay solicitudes de acceso</h3>
                <p className="text-muted-foreground">
                  No hay solicitudes pendientes de revisión.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {accessRequests.map((request) => (
                <Card key={request.id} data-testid={`card-request-${request.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-1">
                        <p className="font-medium">{request.companyName}</p>
                        <p className="text-sm text-muted-foreground">{request.email}</p>
                        <p className="text-sm text-muted-foreground">Contacto: {request.contactName}</p>
                        {request.phone && (
                          <p className="text-sm text-muted-foreground">Tel: {request.phone}</p>
                        )}
                        {request.city && request.state && (
                          <p className="text-sm text-muted-foreground">
                            {request.city}, {request.state}
                          </p>
                        )}
                        {request.businessDescription && (
                          <p className="text-sm text-muted-foreground mt-2 italic">
                            "{request.businessDescription}"
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Solicitado: {request.createdAt ? new Date(request.createdAt).toLocaleDateString("es-MX", { dateStyle: "medium" }) : "N/A"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => approveRequestMutation.mutate({ requestId: request.id, role: "distribuidor", level: "bronce" })}
                          disabled={approveRequestMutation.isPending}
                          data-testid={`button-approve-request-${request.id}`}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Aprobar
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => rejectRequestMutation.mutate(request.id)}
                          disabled={rejectRequestMutation.isPending}
                          data-testid={`button-reject-request-${request.id}`}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Rechazar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          {loadingPending ? (
            <div className="text-center py-8 text-muted-foreground">Cargando...</div>
          ) : pendingUsers.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <UserCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-medium mb-2">No hay solicitudes pendientes</h3>
                <p className="text-muted-foreground">
                  Todas las solicitudes de registro han sido procesadas.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {pendingUsers.map((user) => (
                <Card key={user.id} data-testid={`card-pending-user-${user.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-1">
                        <p className="font-medium">{user.companyName || "Sin nombre"}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        {user.contactName && (
                          <p className="text-sm text-muted-foreground">Contacto: {user.contactName}</p>
                        )}
                        {user.phone && (
                          <p className="text-sm text-muted-foreground">Tel: {user.phone}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Registrado: {user.createdAt ? new Date(user.createdAt).toLocaleDateString("es-MX") : "N/A"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => approveMutation.mutate(user.id)}
                          disabled={approveMutation.isPending}
                          data-testid={`button-approve-${user.id}`}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Aprobar
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => rejectMutation.mutate(user.id)}
                          disabled={rejectMutation.isPending}
                          data-testid={`button-reject-${user.id}`}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Rechazar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          <Input
            placeholder="Buscar usuarios..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md"
            data-testid="input-search-users"
          />

          {loadingAll ? (
            <div className="text-center py-8 text-muted-foreground">Cargando...</div>
          ) : (
            <div className="grid gap-4">
              {filteredUsers.map((user) => {
                const status = statusLabels[user.status] || statusLabels.pending;
                const level = levelLabels[user.distributorLevel || "bronce"];
                const isDistributor = user.role === "distribuidor";
                return (
                  <Card key={user.id} data-testid={`card-user-${user.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium">{user.companyName || user.email}</p>
                            <Badge variant={status.variant}>{status.label}</Badge>
                            <Badge variant="outline">{roleLabels[user.role] || user.role}</Badge>
                            {isDistributor && level && (
                              <Badge variant="secondary">
                                <Award className="h-3 w-3 mr-1" />
                                {level.name} ({level.discount}%)
                              </Badge>
                            )}
                            {user.vipDiscountPercent && (
                              <Badge variant="default" className="bg-green-600">
                                Personalizado: {user.vipDiscountPercent}%
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                          {user.contactName && (
                            <p className="text-sm text-muted-foreground">Contacto: {user.contactName}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(user)}
                            data-testid={`button-edit-user-${user.id}`}
                          >
                            <Shield className="h-4 w-4 mr-1" />
                            Editar
                          </Button>
                          {isSuperAdmin && user.id !== distributor?.id && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => openDeleteDialog(user)}
                              data-testid={`button-delete-user-${user.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div>
                <p className="font-medium">{selectedUser.companyName || selectedUser.email}</p>
                <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
              </div>
              
              <div className="space-y-2">
                <Label>Rol</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger data-testid="select-new-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="asociado">Asociado</SelectItem>
                    <SelectItem value="distribuidor">Distribuidor</SelectItem>
                    {isSuperAdmin && (
                      <>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="superadmin">Super Admin</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                {!isSuperAdmin && (
                  <p className="text-xs text-muted-foreground">
                    Solo SuperAdmin puede asignar roles administrativos
                  </p>
                )}
              </div>

              {(newRole === "distribuidor" || selectedUser.role === "distribuidor") && (
                <div className="space-y-2">
                  <Label>Nivel de Distribuidor</Label>
                  <Select value={newLevel} onValueChange={setNewLevel}>
                    <SelectTrigger data-testid="select-new-level">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bronce">Bronce (30%)</SelectItem>
                      <SelectItem value="plata">Plata (35%)</SelectItem>
                      <SelectItem value="oro">Oro (40%)</SelectItem>
                      <SelectItem value="platino">Platino (50%)</SelectItem>
                      <SelectItem value="partner">Partner (65%)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    El nivel determina el descuento total del distribuidor
                  </p>
                </div>
              )}

              {isSuperAdmin && (
                <div className="space-y-2 pt-4 border-t">
                  <Label>Descuento Personalizado (%)</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="65"
                      value={customDiscount}
                      onChange={(e) => setCustomDiscount(e.target.value)}
                      placeholder="Ej: 45"
                      className="flex-1"
                      data-testid="input-custom-discount"
                    />
                    <Button
                      onClick={handleDiscountChange}
                      disabled={discountMutation.isPending}
                      size="sm"
                      data-testid="button-save-discount"
                    >
                      {discountMutation.isPending ? "..." : "Aplicar"}
                    </Button>
                    {(customDiscount || selectedUser.vipDiscountPercent) && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={discountMutation.isPending}
                        onClick={() => {
                          setCustomDiscount("");
                          discountMutation.mutate({ userId: selectedUser.id, customDiscount: null });
                        }}
                        data-testid="button-clear-discount"
                      >
                        {discountMutation.isPending ? "..." : "Quitar"}
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sobrescribe el descuento del nivel. Dejar vacío para usar el descuento por nivel. Máximo: 65%
                  </p>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)}>
              Cancelar
            </Button>
            {(newRole === "distribuidor" || selectedUser?.role === "distribuidor") && newLevel !== selectedUser?.distributorLevel && (
              <Button 
                onClick={handleLevelChange} 
                disabled={levelMutation.isPending}
                variant="secondary"
                data-testid="button-save-level"
              >
                {levelMutation.isPending ? "Guardando..." : "Guardar Nivel"}
              </Button>
            )}
            {newRole !== selectedUser?.role && (
              <Button 
                onClick={handleRoleChange} 
                disabled={roleMutation.isPending} 
                data-testid="button-save-role"
              >
                {roleMutation.isPending ? "Guardando..." : "Guardar Rol"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Usuario</DialogTitle>
            <DialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente el usuario y todos sus datos asociados.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4">
              <p className="font-medium">{selectedUser.companyName || selectedUser.email}</p>
              <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteUser} 
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Eliminando..." : "Eliminar Usuario"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
