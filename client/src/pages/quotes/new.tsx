import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  User,
  Loader2,
  AlertCircle,
  FileText,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Product, Customer } from "@shared/schema";

interface QuoteLineItem {
  productId: string;
  itemCode: string;
  description: string;
  quantity: number;
  listPriceUsd: number;
  costPriceUsd: number;
  salePriceUsd: number;
  marginPercent: number;
  lineTotalUsd: number;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(value);
}

export default function NewQuotePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [customerId, setCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [items, setItems] = useState<QuoteLineItem[]>([]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [installationLabor, setInstallationLabor] = useState(0);
  const [installationMaterials, setInstallationMaterials] = useState(0);
  const [includeIva, setIncludeIva] = useState(true);
  const [notes, setNotes] = useState("");

  const IVA_RATE = 16;

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const filteredProducts = useMemo(() => {
    if (!products || !productSearch) return [];
    const search = productSearch.toLowerCase();
    return products
      .filter(
        (p) =>
          p.itemCode.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search)
      )
      .slice(0, 10);
  }, [products, productSearch]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.lineTotalUsd, 0),
    [items]
  );

  const discountAmount = subtotal * (discountPercent / 100);
  const installationTotal = installationLabor + installationMaterials;
  const subtotalBeforeIva = subtotal - discountAmount + installationTotal;
  const ivaAmount = includeIva ? subtotalBeforeIva * (IVA_RATE / 100) : 0;
  const total = subtotalBeforeIva + ivaAmount;

  function handleSelectCustomer(id: string) {
    setCustomerId(id);
    const customer = customers?.find((c) => c.id === id);
    if (customer) {
      setCustomerName(customer.companyName);
      setCustomerEmail(customer.email || "");
      setCustomerPhone(customer.phone || "");
    }
  }

  function addProduct(product: Product) {
    const listPrice = parseFloat(product.listPriceUsd as string);
    const costPrice = listPrice;
    const defaultMargin = 0;
    const salePrice = costPrice * (1 + defaultMargin / 100);

    const existingIndex = items.findIndex((i) => i.productId === product.id);
    if (existingIndex >= 0) {
      const newItems = [...items];
      newItems[existingIndex].quantity += 1;
      newItems[existingIndex].lineTotalUsd =
        newItems[existingIndex].quantity * newItems[existingIndex].salePriceUsd;
      setItems(newItems);
    } else {
      setItems([
        ...items,
        {
          productId: product.id,
          itemCode: product.itemCode,
          description: product.description,
          quantity: 1,
          listPriceUsd: listPrice,
          costPriceUsd: costPrice,
          salePriceUsd: salePrice,
          marginPercent: defaultMargin,
          lineTotalUsd: salePrice,
        },
      ]);
    }
    setProductSearch("");
  }

  function updateItemQuantity(index: number, delta: number) {
    const newItems = [...items];
    newItems[index].quantity = Math.max(1, newItems[index].quantity + delta);
    newItems[index].lineTotalUsd = newItems[index].quantity * newItems[index].salePriceUsd;
    setItems(newItems);
  }

  function updateItemMargin(index: number, marginStr: string) {
    const margin = parseFloat(marginStr) || 0;
    const newItems = [...items];
    newItems[index].marginPercent = margin;
    newItems[index].salePriceUsd = newItems[index].costPriceUsd * (1 + margin / 100);
    newItems[index].lineTotalUsd = newItems[index].quantity * newItems[index].salePriceUsd;
    setItems(newItems);
  }

  function updateItemSalePrice(index: number, priceStr: string) {
    const price = parseFloat(priceStr) || 0;
    const newItems = [...items];
    newItems[index].salePriceUsd = price;
    newItems[index].marginPercent =
      ((price / newItems[index].costPriceUsd) - 1) * 100;
    newItems[index].lineTotalUsd = newItems[index].quantity * price;
    setItems(newItems);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function applyMarginToAll(marginStr: string) {
    const margin = parseFloat(marginStr);
    if (isNaN(margin)) return;
    const newItems = items.map((item) => ({
      ...item,
      marginPercent: margin,
      salePriceUsd: item.costPriceUsd * (1 + margin / 100),
      lineTotalUsd: item.quantity * item.costPriceUsd * (1 + margin / 100),
    }));
    setItems(newItems);
  }

  function isMarginValid(margin: number) {
    return margin >= -50 && margin <= 50;
  }

  const hasInvalidMargins = items.some((item) => !isMarginValid(item.marginPercent));

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/quotes", data),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      toast({
        title: "Cotización creada",
        description: `Cotización ${response.quoteNumber} guardada correctamente.`,
      });
      setLocation("/cotizaciones");
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo crear la cotización.",
      });
    },
  });

  function handleSave(status: "draft" | "sent") {
    if (items.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Agrega al menos un producto.",
      });
      return;
    }

    if (hasInvalidMargins) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Corrige los márgenes fuera del rango permitido (-50% a 50%).",
      });
      return;
    }

    createMutation.mutate({
      customerId: customerId || null,
      customerName,
      customerEmail,
      customerPhone,
      subtotalUsd: subtotal.toFixed(2),
      installationLaborUsd: installationLabor.toFixed(2),
      installationMaterialsUsd: installationMaterials.toFixed(2),
      discountPercent: discountPercent.toFixed(2),
      discountAmountUsd: discountAmount.toFixed(2),
      includeIva,
      ivaRate: IVA_RATE.toFixed(2),
      ivaAmountUsd: ivaAmount.toFixed(2),
      totalUsd: total.toFixed(2),
      notes,
      status,
      items: items.map((item) => ({
        productId: item.productId,
        itemCode: item.itemCode,
        description: item.description,
        quantity: item.quantity,
        listPriceUsd: item.listPriceUsd.toFixed(2),
        costPriceUsd: item.costPriceUsd.toFixed(2),
        salePriceUsd: item.salePriceUsd.toFixed(2),
        marginPercent: item.marginPercent.toFixed(2),
        lineTotalUsd: item.lineTotalUsd.toFixed(2),
      })),
    });
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Nueva Cotización</h1>
        <p className="text-muted-foreground">
          Crea una cotización para tu cliente
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Información del Cliente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Seleccionar cliente existente</Label>
                <Select value={customerId} onValueChange={handleSelectCustomer}>
                  <SelectTrigger data-testid="select-customer">
                    <SelectValue placeholder="Buscar cliente..." />
                  </SelectTrigger>
                  <SelectContent>
                    {customers?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.companyName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <p className="text-sm text-muted-foreground">O ingresa los datos manualmente:</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="customerName">Nombre / Empresa</Label>
                  <Input
                    id="customerName"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nombre del cliente"
                    data-testid="input-customer-name"
                  />
                </div>
                <div>
                  <Label htmlFor="customerEmail">Email</Label>
                  <Input
                    id="customerEmail"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="email@ejemplo.com"
                    data-testid="input-customer-email"
                  />
                </div>
                <div>
                  <Label htmlFor="customerPhone">Teléfono</Label>
                  <Input
                    id="customerPhone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+52 55 1234 5678"
                    data-testid="input-customer-phone"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Productos
              </CardTitle>
              <CardDescription>
                Busca y agrega productos a la cotización
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar por código o descripción..."
                  className="pl-10"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  data-testid="input-search-products"
                />
              </div>

              {filteredProducts.length > 0 && (
                <Card className="border-dashed">
                  <CardContent className="p-2 max-h-[300px] overflow-y-auto">
                    {filteredProducts.map((product) => {
                      const listPrice = parseFloat(product.listPriceUsd as string);
                      const costPrice = listPrice * 0.5;
                      return (
                        <div
                          key={product.id}
                          className="flex items-center justify-between p-2 rounded hover-elevate cursor-pointer"
                          onClick={() => addProduct(product)}
                          data-testid={`product-option-${product.itemCode}`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="font-mono">
                                {product.itemCode}
                              </Badge>
                              <span className="text-sm truncate">{product.description}</span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Lista: {formatCurrency(listPrice)} | Tu costo:{" "}
                              <span className="text-primary font-medium">
                                {formatCurrency(costPrice)}
                              </span>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              )}

              {items.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No hay productos agregados</p>
                  <p className="text-sm">Usa el buscador para agregar productos</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm font-medium">Aplicar margen a todos:</span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => applyMarginToAll("-50")}
                        data-testid="button-margin-all-minus50"
                      >
                        -50%
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => applyMarginToAll("-25")}
                        data-testid="button-margin-all-minus25"
                      >
                        -25%
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => applyMarginToAll("0")}
                        data-testid="button-margin-all-0"
                      >
                        0%
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => applyMarginToAll("25")}
                        data-testid="button-margin-all-25"
                      >
                        +25%
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => applyMarginToAll("50")}
                        data-testid="button-margin-all-50"
                      >
                        +50%
                      </Button>
                    </div>
                    <div className="flex items-center gap-1 ml-auto">
                      <Input
                        type="number"
                        className="w-20 h-8"
                        placeholder="%"
                        min="-50"
                        max="50"
                        step="1"
                        data-testid="input-margin-all-custom"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            applyMarginToAll((e.target as HTMLInputElement).value);
                          }
                        }}
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          const input = (e.currentTarget.previousElementSibling as HTMLInputElement);
                          if (input) applyMarginToAll(input.value);
                        }}
                        data-testid="button-apply-custom-margin"
                      >
                        Aplicar
                      </Button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead className="w-[100px] text-center">Cantidad</TableHead>
                        <TableHead className="w-[120px] text-right">Precio Venta</TableHead>
                        <TableHead className="w-[100px] text-right">Margen %</TableHead>
                        <TableHead className="w-[120px] text-right">Total</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item, index) => {
                        const marginValid = isMarginValid(item.marginPercent);
                        return (
                          <TableRow key={item.productId} data-testid={`quote-item-${item.itemCode}`}>
                            <TableCell>
                              <Badge variant="secondary" className="font-mono mr-2">
                                {item.itemCode}
                              </Badge>
                              <span className="text-sm">{item.description.slice(0, 40)}...</span>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => updateItemQuantity(index, -1)}
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <span className="w-8 text-center">{item.quantity}</span>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => updateItemQuantity(index, 1)}
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Input
                                type="number"
                                className="w-24 h-8 text-right ml-auto"
                                value={item.salePriceUsd.toFixed(2)}
                                onChange={(e) => updateItemSalePrice(index, e.target.value)}
                                step="0.01"
                                min="0"
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Input
                                  type="number"
                                  className={`w-16 h-8 text-right ${
                                    !marginValid ? "border-destructive" : ""
                                  }`}
                                  value={item.marginPercent.toFixed(0)}
                                  onChange={(e) => updateItemMargin(index, e.target.value)}
                                  min="0"
                                  max="200"
                                />
                                {!marginValid && (
                                  <AlertCircle className="h-4 w-4 text-destructive" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(item.lineTotalUsd)}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(index)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  </div>
                </div>
              )}

              {hasInvalidMargins && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-md text-sm">
                  <AlertCircle className="h-4 w-4" />
                  <p>
                    El margen debe estar entre <strong>-50%</strong> y <strong>50%</strong>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-sm text-muted-foreground whitespace-nowrap">
                    Descuento %
                  </Label>
                  <Input
                    type="number"
                    className="w-20 h-8 text-right"
                    value={discountPercent}
                    onChange={(e) =>
                      setDiscountPercent(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))
                    }
                    min="0"
                    max="100"
                    data-testid="input-discount"
                  />
                  <span className="text-sm text-destructive">-{formatCurrency(discountAmount)}</span>
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm text-muted-foreground whitespace-nowrap flex-1">
                      Mano de Obra
                    </Label>
                    <span className="text-sm text-muted-foreground">$</span>
                    <Input
                      type="number"
                      className="w-28 h-8 text-right"
                      value={installationLabor || ""}
                      onChange={(e) =>
                        setInstallationLabor(Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      data-testid="input-labor"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-sm text-muted-foreground whitespace-nowrap flex-1">
                      Materiales Instalación
                    </Label>
                    <span className="text-sm text-muted-foreground">$</span>
                    <Input
                      type="number"
                      className="w-28 h-8 text-right"
                      value={installationMaterials || ""}
                      onChange={(e) =>
                        setInstallationMaterials(Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      data-testid="input-materials"
                    />
                  </div>
                  {installationTotal > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Instalación</span>
                      <span className="text-green-600">+{formatCurrency(installationTotal)}</span>
                    </div>
                  )}
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="includeIva"
                        checked={includeIva}
                        onCheckedChange={setIncludeIva}
                        data-testid="switch-iva"
                      />
                      <Label htmlFor="includeIva" className="text-sm cursor-pointer">
                        Incluir IVA (16%)
                      </Label>
                    </div>
                  </div>
                  {includeIva && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">IVA (16%)</span>
                      <span>+{formatCurrency(ivaAmount)}</span>
                    </div>
                  )}
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total USD</span>
                  <span className="text-primary" data-testid="text-total">
                    {formatCurrency(total)}
                  </span>
                </div>
                {!includeIva && (
                  <p className="text-xs text-muted-foreground">
                    * Precio no incluye IVA
                  </p>
                )}
              </div>

              <div>
                <Label>Notas / Observaciones</Label>
                <Textarea
                  placeholder="Notas adicionales para el cliente..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  data-testid="textarea-notes"
                />
              </div>

              <div className="text-sm text-muted-foreground">
                <p>Vigencia: 30 días desde la fecha de emisión</p>
              </div>

              <div className="space-y-2 pt-4">
                <Button
                  className="w-full"
                  onClick={() => handleSave("draft")}
                  disabled={createMutation.isPending}
                  variant="outline"
                  data-testid="button-save-draft"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Guardar Borrador
                </Button>
                <Button
                  className="w-full"
                  onClick={() => handleSave("sent")}
                  disabled={createMutation.isPending}
                  data-testid="button-generate-quote"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="mr-2 h-4 w-4" />
                  )}
                  Generar Cotización
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
