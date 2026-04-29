import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, Package, History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { ExcelImportExportButtons, ImportHistoryTable } from "@/components/products";
import type { Product, ProductCategory } from "@shared/schema";

function formatCurrency(value: string | number | null) {
  if (value === null) return "$0.00";
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(num);
}

export default function ProductsPage() {
  const { distributor } = useAuth();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [diameterFilter, setDiameterFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("products");

  const isSuperAdmin = distributor?.role === "superadmin";

  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: categoriesResponse } = useQuery<{ success: boolean; categories: ProductCategory[] }>({
    queryKey: ["/api/categories"],
  });

  const categoriesById = useMemo(() => {
    const cats = categoriesResponse?.categories || [];
    return new Map(cats.map((c) => [c.id, c]));
  }, [categoriesResponse]);

  const categories = useMemo(() => {
    if (!products) return [];
    const unique = [...new Set(products.map((p) => p.category))].filter(Boolean);
    return unique.sort();
  }, [products]);

  const diameters = useMemo(() => {
    if (!products) return [];
    const unique = [...new Set(products.map((p) => p.nominalDiameterInches))].filter(Boolean);
    return unique.sort((a, b) => {
      const numA = parseInt(a?.replace(/"/g, "") || "0");
      const numB = parseInt(b?.replace(/"/g, "") || "0");
      return numB - numA;
    });
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    return products.filter((product) => {
      const matchesSearch =
        product.itemCode.toLowerCase().includes(search.toLowerCase()) ||
        product.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        categoryFilter === "all" || product.category === categoryFilter;
      const matchesDiameter =
        diameterFilter === "all" || product.nominalDiameterInches === diameterFilter;
      return matchesSearch && matchesCategory && matchesDiameter;
    });
  }, [products, search, categoryFilter, diameterFilter]);

  const selectedCategoryId = useMemo(() => {
    if (categoryFilter === "all" || !products) return null;
    const productInCategory = products.find((p) => p.category === categoryFilter);
    return productInCategory?.categoryId || null;
  }, [categoryFilter, products]);

  const selectedCategory = selectedCategoryId ? categoriesById.get(selectedCategoryId) : null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Catálogo de Productos</h1>
          <p className="text-muted-foreground">
            Explora todos los productos AIRpipe disponibles
          </p>
        </div>

        {isSuperAdmin && selectedCategory && (
          <ExcelImportExportButtons
            categoryId={selectedCategory.id}
            categoryName={selectedCategory.name}
          />
        )}
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar por código o descripción..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-products"
              />
            </div>
            <div className="flex gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-category">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat!}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={diameterFilter} onValueChange={setDiameterFilter}>
                <SelectTrigger className="w-[140px]" data-testid="select-diameter">
                  <SelectValue placeholder="Diámetro" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {diameters.map((d) => (
                    <SelectItem key={d} value={d!}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        {isSuperAdmin && selectedCategory ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="px-6">
              <TabsList>
                <TabsTrigger value="products" data-testid="tab-products">
                  <Package className="h-4 w-4 mr-2" />
                  Productos
                </TabsTrigger>
                <TabsTrigger value="history" data-testid="tab-history">
                  <History className="h-4 w-4 mr-2" />
                  Historial
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="products" className="mt-0">
              <CardContent className="p-0">
                <ProductTable
                  products={filteredProducts}
                  isLoading={isLoading}
                />
              </CardContent>
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <CardContent>
                <ImportHistoryTable categoryId={selectedCategory.id} />
              </CardContent>
            </TabsContent>
          </Tabs>
        ) : (
          <CardContent className="p-0">
            <ProductTable products={filteredProducts} isLoading={isLoading} />
          </CardContent>
        )}
      </Card>

      <p className="text-sm text-muted-foreground text-center">
        Mostrando {filteredProducts.length} de {products?.length || 0} productos
        {isSuperAdmin && !selectedCategory && (
          <span className="block mt-1 text-xs">
            Selecciona una categoría para ver opciones de importación/exportación Excel
          </span>
        )}
      </p>
    </div>
  );
}

function ProductTable({
  products,
  isLoading,
}: {
  products: Product[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="p-12 text-center">
        <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <p className="text-muted-foreground">No se encontraron productos</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Código</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead className="w-[140px]">Categoría</TableHead>
            <TableHead className="w-[100px] text-center">Diámetro</TableHead>
            <TableHead className="w-[120px] text-right">Precio Lista</TableHead>
            <TableHead className="w-[120px] text-right">Tu Costo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const listPrice = parseFloat(product.listPriceUsd as string);
            const costPrice = listPrice * 0.5;
            return (
              <TableRow key={product.id} data-testid={`product-row-${product.itemCode}`}>
                <TableCell className="font-mono font-medium">
                  {product.itemCode}
                </TableCell>
                <TableCell className="max-w-[300px]">
                  <p className="truncate" title={product.description}>
                    {product.description}
                  </p>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal">
                    {product.category}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  {product.nominalDiameterInches || "-"}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(listPrice)}
                </TableCell>
                <TableCell className="text-right font-medium text-primary">
                  {formatCurrency(costPrice)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
