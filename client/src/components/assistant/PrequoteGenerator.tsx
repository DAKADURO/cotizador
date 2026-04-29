import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { FileText, Package, Wrench } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiRequest } from "@/lib/queryClient";

const prequoteSchema = z.object({
  pipeDiameterDn: z.string().min(1, "Requerido"),
  totalLengthM: z.string().min(1, "Requerido"),
  num90Elbows: z.string().optional(),
  num45Elbows: z.string().optional(),
  numTees: z.string().optional(),
  numQuickDrops: z.string().optional(),
  numBallValves: z.string().optional(),
  numEndCaps: z.string().optional(),
  includeInstallation: z.boolean().optional(),
  clientName: z.string().optional(),
  projectName: z.string().optional(),
});

type PrequoteFormData = z.infer<typeof prequoteSchema>;

interface QuoteItem {
  sku: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  category: string;
}

interface PrequoteResult {
  success: boolean;
  quoteNumber: string;
  createdAt: string;
  items: QuoteItem[];
  summary: {
    materialsSubtotal: number;
    installationSubtotal: number;
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    total: number;
    currency: string;
  };
  specifications: {
    pipeDiameter: string;
    totalLengthM: number;
    numSections: number;
    components: Record<string, number>;
  };
  metadata: {
    clientName?: string;
    projectName?: string;
    validityDays: number;
    notes: string[];
  };
}

const DIAMETER_OPTIONS = [
  { value: "20", label: 'DN20 (3/4")' },
  { value: "25", label: 'DN25 (1")' },
  { value: "40", label: 'DN40 (1-1/2")' },
  { value: "50", label: 'DN50 (2")' },
  { value: "63", label: 'DN63 (2-1/2")' },
  { value: "80", label: 'DN80 (3")' },
  { value: "100", label: 'DN100 (4")' },
  { value: "150", label: 'DN150 (6")' },
  { value: "200", label: 'DN200 (8")' },
];

export default function PrequoteGenerator() {
  const [result, setResult] = useState<PrequoteResult | null>(null);

  const form = useForm<PrequoteFormData>({
    resolver: zodResolver(prequoteSchema),
    defaultValues: {
      pipeDiameterDn: "",
      totalLengthM: "",
      num90Elbows: "0",
      num45Elbows: "0",
      numTees: "0",
      numQuickDrops: "0",
      numBallValves: "0",
      numEndCaps: "2",
      includeInstallation: false,
      clientName: "",
      projectName: "",
    },
  });

  const prequoteMutation = useMutation({
    mutationFn: async (data: PrequoteFormData) => {
      const response = await apiRequest("POST", "/api/assistant/prequote", data);
      return response.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
  });

  function onSubmit(data: PrequoteFormData) {
    prequoteMutation.mutate(data);
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "USD",
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Pre-Cotización
            </CardTitle>
            <CardDescription>
              Genera una lista de materiales con precios
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="pipeDiameterDn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Diámetro de Tubería</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-diameter">
                            <SelectValue placeholder="Seleccionar..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DIAMETER_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="totalLengthM"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Longitud Total (metros)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="Ej: 100" {...field} data-testid="input-length" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="num90Elbows"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Codos 90°</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-elbows-90" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="num45Elbows"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Codos 45°</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-elbows-45" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="numTees"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tees</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-tees" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="numQuickDrops"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quick Drops</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-quick-drops" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="includeInstallation"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-installation"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-sm font-normal">
                          Incluir estimado de instalación
                        </FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full"
                  disabled={prequoteMutation.isPending}
                  data-testid="button-generate-prequote"
                >
                  {prequoteMutation.isPending ? "Generando..." : "Generar Pre-Cotización"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Lista de Materiales
            </CardTitle>
            {result && (
              <CardDescription>
                {result.quoteNumber} • {result.specifications.pipeDiameter} • {result.specifications.totalLengthM}m
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {!result && !prequoteMutation.isPending && (
              <div className="text-center py-12 text-muted-foreground">
                Completa el formulario para generar la pre-cotización
              </div>
            )}

            {prequoteMutation.isPending && (
              <div className="text-center py-12 text-muted-foreground">
                Generando pre-cotización...
              </div>
            )}

            {result && result.items.length > 0 && (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead>
                      <TableHead>Descripción</TableHead>
                      <TableHead className="text-right">Cant.</TableHead>
                      <TableHead className="text-right">P. Unit.</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                        <TableCell className="text-sm">{item.description}</TableCell>
                        <TableCell className="text-right">{item.quantity} {item.unit}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(item.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Materiales:</span>
                    <span>{formatCurrency(result.summary.materialsSubtotal)}</span>
                  </div>
                  {result.summary.installationSubtotal > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Instalación:</span>
                      <span>{formatCurrency(result.summary.installationSubtotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(result.summary.total)}</span>
                  </div>
                </div>

                <div className="bg-muted p-3 rounded-lg text-xs text-muted-foreground">
                  <p className="font-medium mb-1">Notas:</p>
                  <ul className="space-y-0.5">
                    {result.metadata.notes.map((note, i) => (
                      <li key={i}>• {note}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {result && result.items.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                No se encontraron productos para los parámetros especificados
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
