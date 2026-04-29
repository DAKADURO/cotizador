import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Calculator, Check, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";

const sizingSchema = z.object({
  systemLengthM: z.string().min(1, "Requerido"),
  flowScfm: z.string().min(1, "Requerido"),
  pressurePsi: z.string().min(1, "Requerido"),
  systemType: z.enum(["closed_loop", "linear"]),
});

type SizingFormData = z.infer<typeof sizingSchema>;

interface SizingResult {
  success: boolean;
  recommended: {
    dn: number;
    inches: string;
    outerDiameterMm: number;
    innerDiameterMm: number;
    maxFlowScfm: number;
    capacityMarginPercent: number;
    maxPressurePsi: number;
  } | null;
  alternatives: Array<{
    dn: number;
    inches: string;
    maxFlowScfm: number;
    capacityMarginPercent: number;
  }>;
  inputSummary: {
    systemLengthM: number;
    effectiveLengthM: number;
    flowScfm: number;
    pressurePsi: number;
    systemType: string;
  };
  notes: string[];
  error?: string;
}

export default function SizingCalculator() {
  const [result, setResult] = useState<SizingResult | null>(null);

  const form = useForm<SizingFormData>({
    resolver: zodResolver(sizingSchema),
    defaultValues: {
      systemLengthM: "",
      flowScfm: "",
      pressurePsi: "100",
      systemType: "closed_loop",
    },
  });

  const sizingMutation = useMutation({
    mutationFn: async (data: SizingFormData) => {
      const response = await apiRequest("POST", "/api/assistant/sizing", data);
      return response.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
  });

  function onSubmit(data: SizingFormData) {
    sizingMutation.mutate(data);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Calculadora de Sizing
          </CardTitle>
          <CardDescription>
            Ingresa los parámetros del sistema para obtener el diámetro recomendado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="systemLengthM"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Longitud Total (metros)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Ej: 200"
                        {...field}
                        data-testid="input-system-length"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="flowScfm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flujo Requerido (SCFM)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Ej: 180"
                        {...field}
                        data-testid="input-flow-scfm"
                      />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">1 m³/min ≈ 35.3 SCFM</p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="pressurePsi"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Presión de Trabajo (PSI)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Ej: 100"
                        {...field}
                        data-testid="input-pressure-psi"
                      />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">1 bar ≈ 14.5 PSI</p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="systemType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Sistema</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-system-type">
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="closed_loop">Loop Cerrado (Anillo)</SelectItem>
                        <SelectItem value="linear">Lineal</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full"
                disabled={sizingMutation.isPending}
                data-testid="button-calculate-sizing"
              >
                {sizingMutation.isPending ? "Calculando..." : "Calcular Diámetro"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resultado</CardTitle>
        </CardHeader>
        <CardContent>
          {!result && !sizingMutation.isPending && (
            <div className="text-center py-8 text-muted-foreground">
              Ingresa los parámetros para ver el resultado
            </div>
          )}

          {sizingMutation.isPending && (
            <div className="text-center py-8 text-muted-foreground">
              Calculando...
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {result.success && result.recommended ? (
                <>
                  <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Check className="h-5 w-5 text-green-600" />
                      <span className="font-semibold text-green-700 dark:text-green-400">Diámetro Recomendado</span>
                    </div>
                    <div className="text-3xl font-bold text-green-700 dark:text-green-400">
                      DN{result.recommended.dn} ({result.recommended.inches})
                    </div>
                    <div className="text-sm text-green-600 dark:text-green-500 mt-1">
                      Flujo máx: {result.recommended.maxFlowScfm} SCFM • Margen: {result.recommended.capacityMarginPercent}%
                    </div>
                  </div>

                  {result.alternatives.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Alternativas:</p>
                      <div className="flex gap-2 flex-wrap">
                        {result.alternatives.map((alt) => (
                          <Badge key={alt.dn} variant="outline">
                            DN{alt.dn} ({alt.inches}) - {alt.capacityMarginPercent}% margen
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t pt-4">
                    <p className="text-sm font-medium mb-2">Notas:</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {result.notes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <div className="bg-amber-50 dark:bg-amber-950 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    <span className="font-semibold text-amber-700 dark:text-amber-400">Sin Resultado</span>
                  </div>
                  <p className="text-amber-600 dark:text-amber-500">{result.error}</p>
                  {result.notes.length > 0 && (
                    <ul className="text-sm text-amber-600 dark:text-amber-500 mt-2 space-y-1">
                      {result.notes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
