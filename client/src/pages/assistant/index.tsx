import { useState } from "react";
import { Calculator, FileText, MessageCircle, HelpCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SizingCalculator from "@/components/assistant/SizingCalculator";
import PrequoteGenerator from "@/components/assistant/PrequoteGenerator";
import ChatInterface from "@/components/assistant/ChatInterface";

export default function AssistantPage() {
  const [activeTab, setActiveTab] = useState("sizing");

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Asistente de Campo</h1>
        <p className="text-muted-foreground mt-1">
          Herramientas de apoyo para ventas en campo
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="sizing" className="flex items-center gap-2" data-testid="tab-sizing">
            <Calculator className="h-4 w-4" />
            <span className="hidden sm:inline">Dimensionamiento</span>
          </TabsTrigger>
          <TabsTrigger value="prequote" className="flex items-center gap-2" data-testid="tab-prequote">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Pre-Cotización</span>
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-2" data-testid="tab-chat">
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Chat IA</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sizing" className="mt-6">
          <SizingCalculator />
        </TabsContent>

        <TabsContent value="prequote" className="mt-6">
          <PrequoteGenerator />
        </TabsContent>

        <TabsContent value="chat" className="mt-6">
          <ChatInterface />
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <HelpCircle className="h-4 w-4" />
            Guía Rápida
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <div>
            <span className="font-medium text-foreground">Calculadora de Sizing:</span>{" "}
            Ingresa longitud del sistema, flujo requerido y presión para obtener el diámetro de tubería recomendado.
          </div>
          <div>
            <span className="font-medium text-foreground">Pre-Cotización:</span>{" "}
            Genera una lista de materiales con precios basada en el diámetro y longitud del sistema.
          </div>
          <div>
            <span className="font-medium text-foreground">Chat IA:</span>{" "}
            Pregunta sobre productos, especificaciones o solicita ayuda con cálculos complejos.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
