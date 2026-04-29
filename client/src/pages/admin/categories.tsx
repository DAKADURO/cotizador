import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Layers, Plus, Edit, Trash2, AlertTriangle, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type { ProductCategory } from "@shared/schema";

export default function AdminCategoriesPage() {
  const { toast } = useToast();
  const { distributor, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    isActive: true,
    sortOrder: 0,
    customFields: [] as { name: string; type: string; required: boolean }[],
  });

  const isSuperAdmin = distributor?.role === "superadmin";

  useEffect(() => {
    if (!authLoading && distributor && !isSuperAdmin) {
      navigate("/dashboard");
      toast({
        title: "Acceso denegado",
        description: "Solo los superadmins pueden gestionar categorías.",
        variant: "destructive",
      });
    }
  }, [authLoading, distributor, isSuperAdmin, navigate, toast]);

  interface CategoriesResponse {
    success: boolean;
    categories: ProductCategory[];
  }

  const { data: categoriesData, isLoading } = useQuery<CategoriesResponse>({
    queryKey: ["/api/categories"],
    enabled: !!isSuperAdmin,
  });

  const categories = categoriesData?.categories || [];

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/categories", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Éxito", description: "Categoría creada correctamente." });
      setCreateDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const res = await apiRequest("PUT", `/api/categories/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Éxito", description: "Categoría actualizada correctamente." });
      setEditDialogOpen(false);
      setSelectedCategory(null);
      resetForm();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/categories/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Éxito", description: "Categoría eliminada correctamente." });
      setDeleteDialogOpen(false);
      setSelectedCategory(null);
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      isActive: true,
      sortOrder: 0,
      customFields: [],
    });
  };

  const openEditDialog = (category: ProductCategory) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      description: category.description || "",
      isActive: category.isActive ?? true,
      sortOrder: category.sortOrder ?? 0,
      customFields: (category.customFields as { name: string; type: string; required: boolean }[]) || [],
    });
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (category: ProductCategory) => {
    setSelectedCategory(category);
    setDeleteDialogOpen(true);
  };

  const addCustomField = () => {
    setFormData({
      ...formData,
      customFields: [...formData.customFields, { name: "", type: "text", required: false }],
    });
  };

  const updateCustomField = (index: number, field: { name: string; type: string; required: boolean }) => {
    const newFields = [...formData.customFields];
    newFields[index] = field;
    setFormData({ ...formData, customFields: newFields });
  };

  const removeCustomField = (index: number) => {
    setFormData({
      ...formData,
      customFields: formData.customFields.filter((_, i) => i !== index),
    });
  };

  if (authLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex h-full items-center justify-center flex-col gap-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <h2 className="text-lg font-semibold">Acceso denegado</h2>
        <p className="text-muted-foreground">Solo los superadmins pueden gestionar categorías.</p>
      </div>
    );
  }

  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Layers className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Gestión de Categorías</h1>
            <p className="text-muted-foreground">Administra las categorías de productos</p>
          </div>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setCreateDialogOpen(true);
          }}
          data-testid="button-create-category"
        >
          <Plus className="h-4 w-4 mr-2" />
          Nueva Categoría
        </Button>
      </div>

      <div className="flex gap-4">
        <Input
          placeholder="Buscar categorías..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
          data-testid="input-search-categories"
        />
      </div>

      {isLoading ? (
        <div className="text-center text-muted-foreground py-8">Cargando categorías...</div>
      ) : filteredCategories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Layers className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No hay categorías</h3>
            <p className="text-muted-foreground">Crea una categoría para comenzar</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredCategories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onEdit={openEditDialog}
              onDelete={openDeleteDialog}
            />
          ))}
        </div>
      )}

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nueva Categoría</DialogTitle>
            <DialogDescription>Crea una nueva categoría de productos</DialogDescription>
          </DialogHeader>
          <CategoryForm
            formData={formData}
            setFormData={setFormData}
            onAddCustomField={addCustomField}
            onUpdateCustomField={updateCustomField}
            onRemoveCustomField={removeCustomField}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => createMutation.mutate(formData)}
              disabled={createMutation.isPending || !formData.name.trim()}
              data-testid="button-confirm-create-category"
            >
              {createMutation.isPending ? "Creando..." : "Crear Categoría"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Categoría</DialogTitle>
            <DialogDescription>Modifica los datos de la categoría</DialogDescription>
          </DialogHeader>
          <CategoryForm
            formData={formData}
            setFormData={setFormData}
            onAddCustomField={addCustomField}
            onUpdateCustomField={updateCustomField}
            onRemoveCustomField={removeCustomField}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => selectedCategory && updateMutation.mutate({ id: selectedCategory.id, data: formData })}
              disabled={updateMutation.isPending || !formData.name.trim()}
              data-testid="button-confirm-edit-category"
            >
              {updateMutation.isPending ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar la categoría "{selectedCategory?.name}"?
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedCategory && deleteMutation.mutate(selectedCategory.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-category"
            >
              {deleteMutation.isPending ? "Eliminando..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoryCard({
  category,
  onEdit,
  onDelete,
}: {
  category: ProductCategory;
  onEdit: (cat: ProductCategory) => void;
  onDelete: (cat: ProductCategory) => void;
}) {
  const customFieldsArray = Array.isArray(category.customFields) 
    ? category.customFields as { name: string; type: string }[]
    : [];

  return (
    <Card data-testid={`card-category-${category.id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
        <div className="flex items-center gap-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              {category.name}
              {!category.isActive && (
                <Badge variant="secondary">
                  <EyeOff className="h-3 w-3 mr-1" />
                  Inactiva
                </Badge>
              )}
            </CardTitle>
            {category.description && (
              <CardDescription>{category.description}</CardDescription>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(category)}
            data-testid={`button-edit-category-${category.id}`}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(category)}
            data-testid={`button-delete-category-${category.id}`}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          <span>Slug: {category.slug}</span>
          <span className="text-muted-foreground/50">|</span>
          <span>Orden: {category.sortOrder ?? 0}</span>
        </div>
        {customFieldsArray.length > 0 && (
          <div className="mt-3">
            <span className="text-sm text-muted-foreground">Campos personalizados: </span>
            <div className="flex flex-wrap gap-1 mt-1">
              {customFieldsArray.map((field, i) => (
                <Badge key={i} variant="outline">
                  {field.name} ({field.type})
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CategoryForm({
  formData,
  setFormData,
  onAddCustomField,
  onUpdateCustomField,
  onRemoveCustomField,
}: {
  formData: {
    name: string;
    description: string;
    isActive: boolean;
    sortOrder: number;
    customFields: { name: string; type: string; required: boolean }[];
  };
  setFormData: (data: typeof formData) => void;
  onAddCustomField: () => void;
  onUpdateCustomField: (index: number, field: { name: string; type: string; required: boolean }) => void;
  onRemoveCustomField: (index: number) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Nombre *</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Ej: Tuberías de aluminio"
          data-testid="input-category-name"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Descripción de la categoría..."
          data-testid="input-category-description"
        />
      </div>

      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Activa</Label>
          <p className="text-sm text-muted-foreground">Los productos de esta categoría serán visibles</p>
        </div>
        <Switch
          checked={formData.isActive}
          onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
          data-testid="switch-category-active"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="sortOrder">Orden de Visualización</Label>
        <Input
          id="sortOrder"
          type="number"
          value={formData.sortOrder}
          onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
          placeholder="0"
          data-testid="input-category-sort-order"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Campos Personalizados</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddCustomField}
            data-testid="button-add-custom-field"
          >
            <Plus className="h-3 w-3 mr-1" />
            Agregar Campo
          </Button>
        </div>

        {formData.customFields.map((field, index) => (
          <div key={index} className="flex gap-2 items-start p-3 border rounded-md bg-muted/30">
            <div className="flex-1 space-y-2">
              <Input
                placeholder="Nombre del campo"
                value={field.name}
                onChange={(e) => onUpdateCustomField(index, { ...field, name: e.target.value })}
                data-testid={`input-custom-field-name-${index}`}
              />
            </div>
            <Select
              value={field.type}
              onValueChange={(v) => onUpdateCustomField(index, { ...field, type: v })}
            >
              <SelectTrigger className="w-32" data-testid={`select-custom-field-type-${index}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Texto</SelectItem>
                <SelectItem value="number">Número</SelectItem>
                <SelectItem value="boolean">Sí/No</SelectItem>
                <SelectItem value="select">Selección</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Switch
                checked={field.required}
                onCheckedChange={(c) => onUpdateCustomField(index, { ...field, required: c })}
                data-testid={`switch-custom-field-required-${index}`}
              />
              <span className="text-xs text-muted-foreground">Req.</span>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => onRemoveCustomField(index)}
              data-testid={`button-remove-custom-field-${index}`}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
