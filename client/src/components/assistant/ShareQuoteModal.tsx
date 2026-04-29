import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Share2, MessageCircle, Mail, Copy, Check, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface QuoteItem {
  sku?: string;
  description: string;
  quantity: number;
  unitPrice?: number;
  total?: number;
}

interface QuoteSummary {
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  currency: string;
}

interface QuoteData {
  quoteNumber: string;
  items: QuoteItem[];
  summary: QuoteSummary;
  clientName?: string;
  projectName?: string;
}

interface ShareQuoteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quoteData: QuoteData | null;
}

interface ShareResponse {
  success: boolean;
  shareUrl?: string;
  method: "whatsapp" | "email";
  error?: string;
}

export default function ShareQuoteModal({
  open,
  onOpenChange,
  quoteData,
}: ShareQuoteModalProps) {
  const { toast } = useToast();
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const whatsappMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/assistant/share/whatsapp", {
        quoteData,
        recipientPhone: recipientPhone || undefined,
        customMessage: customMessage || undefined,
      });
      return response.json() as Promise<ShareResponse>;
    },
    onSuccess: (data) => {
      if (data.success && data.shareUrl) {
        window.open(data.shareUrl, "_blank");
        toast({
          title: "WhatsApp abierto",
          description: "Se abrió WhatsApp con la cotización",
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo generar el enlace de WhatsApp",
        variant: "destructive",
      });
    },
  });

  const emailMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/assistant/share/email", {
        quoteData,
        recipientEmail: recipientEmail || undefined,
        customMessage: customMessage || undefined,
      });
      return response.json() as Promise<ShareResponse>;
    },
    onSuccess: (data) => {
      if (data.success && data.shareUrl) {
        window.location.href = data.shareUrl;
        toast({
          title: "Email abierto",
          description: "Se abrió tu cliente de correo",
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo generar el email",
        variant: "destructive",
      });
    },
  });

  async function handleCopyToClipboard() {
    if (!quoteData) return;

    const text = generateTextSummary(quoteData);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Copiado",
        description: "Cotización copiada al portapapeles",
      });
    } catch {
      toast({
        title: "Error",
        description: "No se pudo copiar al portapapeles",
        variant: "destructive",
      });
    }
  }

  function generateTextSummary(data: QuoteData): string {
    const { items, summary } = data;
    let text = `Pre-Cotización AIRpipe ${data.quoteNumber}\n`;
    text += `================================\n\n`;

    if (data.clientName) text += `Cliente: ${data.clientName}\n`;
    if (data.projectName) text += `Proyecto: ${data.projectName}\n`;
    text += `\nLista de Materiales:\n`;

    items.forEach((item, idx) => {
      text += `${idx + 1}. ${item.description}\n`;
      text += `   Cant: ${item.quantity} | $${item.total?.toLocaleString() || 0}\n`;
    });

    text += `\n================================\n`;
    text += `Subtotal: $${summary.subtotal?.toLocaleString() || 0} ${summary.currency}\n`;
    if (summary.discountPercent > 0) {
      text += `Descuento: -$${summary.discountAmount?.toLocaleString() || 0}\n`;
    }
    text += `TOTAL: $${summary.total?.toLocaleString() || 0} ${summary.currency}\n`;

    return text;
  }

  if (!quoteData) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Compartir Cotización
          </DialogTitle>
          <DialogDescription>
            {quoteData.quoteNumber} - Total: ${quoteData.summary.total?.toLocaleString()} {quoteData.summary.currency}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="whatsapp" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="whatsapp" data-testid="tab-share-whatsapp">
              <MessageCircle className="h-4 w-4 mr-2" />
              WhatsApp
            </TabsTrigger>
            <TabsTrigger value="email" data-testid="tab-share-email">
              <Mail className="h-4 w-4 mr-2" />
              Email
            </TabsTrigger>
          </TabsList>

          <TabsContent value="whatsapp" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="whatsapp-phone">Número de teléfono (opcional)</Label>
              <Input
                id="whatsapp-phone"
                placeholder="+52 1 55 1234 5678"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                data-testid="input-whatsapp-phone"
              />
              <p className="text-xs text-muted-foreground">
                Incluye el código de país. Deja vacío para elegir destinatario.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="whatsapp-message">Mensaje adicional (opcional)</Label>
              <Textarea
                id="whatsapp-message"
                placeholder="Agregar nota personal..."
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={2}
                data-testid="input-whatsapp-message"
              />
            </div>

            <Button
              onClick={() => whatsappMutation.mutate()}
              disabled={whatsappMutation.isPending}
              className="w-full"
              data-testid="button-send-whatsapp"
            >
              {whatsappMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4 mr-2" />
              )}
              Abrir WhatsApp
            </Button>
          </TabsContent>

          <TabsContent value="email" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="email-address">Correo electrónico (opcional)</Label>
              <Input
                id="email-address"
                type="email"
                placeholder="cliente@empresa.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                data-testid="input-email-address"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email-message">Mensaje adicional (opcional)</Label>
              <Textarea
                id="email-message"
                placeholder="Agregar nota personal..."
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={2}
                data-testid="input-email-message"
              />
            </div>

            <Button
              onClick={() => emailMutation.mutate()}
              disabled={emailMutation.isPending}
              className="w-full"
              data-testid="button-send-email"
            >
              {emailMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Mail className="h-4 w-4 mr-2" />
              )}
              Abrir Cliente de Correo
            </Button>
          </TabsContent>
        </Tabs>

        <div className="border-t pt-4 mt-4">
          <Button
            variant="outline"
            onClick={handleCopyToClipboard}
            className="w-full"
            data-testid="button-copy-quote"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 mr-2" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 mr-2" />
                Copiar al Portapapeles
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
