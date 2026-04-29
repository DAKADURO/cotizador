import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, FileText, Loader2 } from "lucide-react";
import type { Quote, QuoteItem, Customer } from "@shared/schema";

interface QuoteWithItems extends Quote {
  items: QuoteItem[];
}

export default function QuoteDetailPage() {
  const [, params] = useRoute("/cotizaciones/:id");
  const quoteId = params?.id;

  const { data: quote, isLoading: quoteLoading } = useQuery<QuoteWithItems>({
    queryKey: ["/api/quotes", quoteId],
    enabled: !!quoteId,
  });

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  if (quoteLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">Cotización no encontrada</h3>
            <p className="text-muted-foreground mt-1">
              La cotización que buscas no existe o no tienes acceso.
            </p>
            <Link href="/cotizaciones">
              <Button className="mt-4" data-testid="button-back-to-quotes">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver a Cotizaciones
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const customer = customers.find((c) => c.id === quote.customerId);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">Borrador</Badge>;
      case "sent":
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Enviada</Badge>;
      case "accepted":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Aceptada</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rechazada</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const handleDownloadPdf = () => {
    window.open(`/api/quotes/${quoteId}/pdf`, "_blank");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/cotizaciones">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-quote-number">
              {quote.quoteNumber}
            </h1>
            <p className="text-muted-foreground">
              {customer?.companyName || "Cliente no especificado"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(quote.status || "draft")}
          <Button onClick={handleDownloadPdf} data-testid="button-download-pdf">
            <Download className="h-4 w-4 mr-2" />
            Descargar PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Productos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-2 font-medium">Producto</th>
                    <th className="text-right py-3 px-2 font-medium">Cant.</th>
                    <th className="text-right py-3 px-2 font-medium">Precio Lista</th>
                    <th className="text-right py-3 px-2 font-medium">Margen</th>
                    <th className="text-right py-3 px-2 font-medium">Precio Venta</th>
                    <th className="text-right py-3 px-2 font-medium">Total Línea</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item, index) => (
                    <tr
                      key={item.id}
                      className={index % 2 === 0 ? "bg-muted/30" : ""}
                      data-testid={`row-quote-item-${index}`}
                    >
                      <td className="py-3 px-2">
                        <div className="font-medium">{item.itemCode}</div>
                        <div className="text-sm text-muted-foreground truncate max-w-[200px]">{item.description}</div>
                      </td>
                      <td className="py-3 px-2 text-right">{item.quantity}</td>
                      <td className="py-3 px-2 text-right">
                        ${Number(item.listPriceUsd).toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        {Number(item.marginPercent).toFixed(0)}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        ${Number(item.salePriceUsd).toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-right font-medium">
                        ${Number(item.lineTotalUsd).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t">
                    <td colSpan={5} className="py-2 px-2 text-right text-muted-foreground">
                      Subtotal Productos:
                    </td>
                    <td className="py-2 px-2 text-right">
                      ${Number(quote.subtotalUsd || 0).toFixed(2)}
                    </td>
                  </tr>
                  {Number(quote.installationLaborUsd || 0) > 0 && (
                    <tr>
                      <td colSpan={5} className="py-1 px-2 text-right text-muted-foreground">
                        Mano de Obra:
                      </td>
                      <td className="py-1 px-2 text-right text-green-600">
                        +${Number(quote.installationLaborUsd).toFixed(2)}
                      </td>
                    </tr>
                  )}
                  {Number(quote.installationMaterialsUsd || 0) > 0 && (
                    <tr>
                      <td colSpan={5} className="py-1 px-2 text-right text-muted-foreground">
                        Materiales Instalación:
                      </td>
                      <td className="py-1 px-2 text-right text-green-600">
                        +${Number(quote.installationMaterialsUsd).toFixed(2)}
                      </td>
                    </tr>
                  )}
                  <tr className="border-t font-bold">
                    <td colSpan={5} className="py-3 px-2 text-right">
                      Total:
                    </td>
                    <td className="py-3 px-2 text-right" data-testid="text-quote-total">
                      ${Number(quote.totalUsd).toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Cliente</p>
                <p className="font-medium" data-testid="text-customer-name">
                  {customer?.companyName || "No especificado"}
                </p>
              </div>
              {customer?.contactName && (
                <div>
                  <p className="text-sm text-muted-foreground">Contacto</p>
                  <p className="font-medium">{customer.contactName}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Fecha de Creación</p>
                <p className="font-medium">
                  {quote.createdAt ? new Date(quote.createdAt).toLocaleDateString("es-MX", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  }) : "No especificado"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Válida hasta</p>
                <p className="font-medium">
                  {quote.validUntil
                    ? new Date(quote.validUntil).toLocaleDateString("es-MX", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "No especificado"}
                </p>
              </div>
            </CardContent>
          </Card>

          {quote.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {quote.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
