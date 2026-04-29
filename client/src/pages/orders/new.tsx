import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Loader2,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Product } from "@shared/schema";

interface OrderLineItem {
  productId: string;
  itemCode: string;
  description: string;
  quantity: number;
  listPriceUsd: number;
  costPriceUsd: number;
  lineTotalUsd: number;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(value);
}

export default function NewOrderPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [productSearch, setProductSearch] = useState("");
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [notes, setNotes] = useState("");

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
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

  function addProduct(product: Product) {
    const listPrice = parseFloat(product.listPriceUsd as string);
    const costPrice = listPrice * 0.5;

    const existingIndex = items.findIndex((i) => i.productId === product.id);
    if (existingIndex >= 0) {
      const newItems = [...items];
      newItems[existingIndex].quantity += 1;
      newItems[existingIndex].lineTotalUsd =
        newItems[existingIndex].quantity * newItems[existingIndex].costPriceUsd;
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
          lineTotalUsd: costPrice,
        },
      ]);
    }
    setProductSearch("");
  }

  function updateItemQuantity(index: number, delta: number) {
    const newItems = [...items];
    newItems[index].quantity = Math.max(1, newItems[index].quantity + delta);
    newItems[index].lineTotalUsd = newItems[index].quantity * newItems[index].costPriceUsd;
    setItems(newItems);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/purchase-orders", data),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      toast({
        title: "Orden creada",
        description: `Orden ${response.orderNumber} creada correctamente.`,
      });
      setLocation("/ordenes");
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo crear la orden.",
      });
    },
  });

  function handleSubmit() {
    if (items.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Agrega al menos un producto.",
      });
      return;
    }

    createMutation.mutate({
      subtotalUsd: subtotal.toFixed(2),
      totalUsd: subtotal.toFixed(2),
      notes,
      status: "pending",
      items: items.map((item) => ({
        productId: item.productId,
        itemCode: item.itemCode,
        description: item.description,
        quantity: item.quantity,
        listPriceUsd: item.listPriceUsd.toFixed(2),
        costPriceUsd: item.costPriceUsd.toFixed(2),
        lineTotalUsd: item.lineTotalUsd.toFixed(2),
      })),
    });
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Nueva Orden de Compra</h1>
        <p className="text-muted-foreground">
          Crea una orden de compra para AIRpipe (al 50% del precio de lista)
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Productos
              </CardTitle>
              <CardDescription>
                Busca y agrega productos a la orden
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
                              Tu costo:{" "}
                              <span className="text-primary font-medium">
                                {formatCurrency(costPrice)}
                              </span>
                              <span className="ml-2 text-muted-foreground/60">
                                (Lista: {formatCurrency(listPrice)})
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
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead className="w-[100px] text-center">Cantidad</TableHead>
                        <TableHead className="w-[120px] text-right">Precio Lista</TableHead>
                        <TableHead className="w-[120px] text-right">Tu Costo</TableHead>
                        <TableHead className="w-[120px] text-right">Total</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item, index) => (
                        <TableRow key={item.productId} data-testid={`order-item-${item.itemCode}`}>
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
                          <TableCell className="text-right text-muted-foreground">
                            {formatCurrency(item.listPriceUsd)}
                          </TableCell>
                          <TableCell className="text-right text-primary font-medium">
                            {formatCurrency(item.costPriceUsd)}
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
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumen de Orden</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Productos</span>
                  <span>{items.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Unidades</span>
                  <span>{items.reduce((sum, i) => sum + i.quantity, 0)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total USD</span>
                  <span className="text-primary" data-testid="text-total">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  (Precio de costo = 50% del precio de lista)
                </p>
              </div>

              <div>
                <Label>Notas / Observaciones</Label>
                <Textarea
                  placeholder="Notas adicionales para la orden..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  data-testid="textarea-notes"
                />
              </div>

              <div className="text-sm text-muted-foreground">
                <p>
                  La orden se enviará a:{" "}
                  <a href="mailto:almacen@airpipe.com.mx" className="text-primary">
                    almacen@airpipe.com.mx
                  </a>
                </p>
              </div>

              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                data-testid="button-create-order"
              >
                {createMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Generar Orden de Compra
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
