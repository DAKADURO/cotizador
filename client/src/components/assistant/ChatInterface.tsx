import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Send, Bot, User, Loader2, AlertCircle, Share2, History, PanelLeftClose, PanelLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ChatHistory from "./ChatHistory";
import ShareQuoteModal from "./ShareQuoteModal";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  toolResults?: Array<{ tool: string; result: any }>;
}

interface ChatResponse {
  success: boolean;
  message: string;
  conversationId?: string;
  toolResults?: Array<{ tool: string; result: any }>;
  error?: string;
  usage?: { inputTokens: number; outputTokens: number; cached: boolean };
  warnings?: string[];
}

interface ConversationResponse {
  success: boolean;
  conversation: {
    id: string;
    title: string;
    messages: Array<{
      role: "user" | "assistant" | "system";
      content: string;
      toolResults?: any;
    }>;
  };
}

interface FeaturesResponse {
  showChat: boolean;
  llmEnabled: boolean;
  shareEnabled: boolean;
  historyEnabled: boolean;
}

interface QuoteData {
  quoteNumber: string;
  items: Array<{
    description: string;
    quantity: number;
    total?: number;
  }>;
  summary: {
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    total: number;
    currency: string;
  };
  clientName?: string;
  projectName?: string;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [showHistory, setShowHistory] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [lastQuote, setLastQuote] = useState<QuoteData | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: features, isLoading: featuresLoading } = useQuery<FeaturesResponse>({
    queryKey: ["/api/assistant/features"],
  });

  const loadConversationMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("GET", `/api/assistant/conversations/${id}`);
      return response.json() as Promise<ConversationResponse>;
    },
    onSuccess: (data) => {
      if (data.success && data.conversation) {
        setConversationId(data.conversation.id);
        setMessages(
          data.conversation.messages
            .filter((m) => m.role !== "system")
            .map((m) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
              toolResults: m.toolResults,
            }))
        );
        setShowHistory(false);
      }
    },
  });

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/assistant/chat", {
        message,
        conversationId,
        history: features?.historyEnabled
          ? []
          : messages.map((m) => ({ role: m.role, content: m.content })),
      });
      return response.json() as Promise<ChatResponse>;
    },
    onSuccess: (data) => {
      if (data.success) {
        if (data.conversationId && !conversationId) {
          setConversationId(data.conversationId);
          queryClient.invalidateQueries({ queryKey: ["/api/assistant/conversations"] });
        }

        const newMessage: ChatMessage = {
          role: "assistant",
          content: data.message,
          toolResults: data.toolResults,
        };
        setMessages((prev) => [...prev, newMessage]);

        if (data.toolResults) {
          const prequoteResult = data.toolResults.find((t) => t.tool === "generate_prequote");
          if (prequoteResult?.result) {
            extractQuoteData(prequoteResult.result);
          }
        }
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.error || "Error procesando mensaje" },
        ]);
      }
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error de conexión. Intenta de nuevo." },
      ]);
    },
  });

  function extractQuoteData(result: any) {
    if (!result) return;

    const quoteData: QuoteData = {
      quoteNumber: result.quoteNumber || `PRE-${Date.now()}`,
      items: result.items || [],
      summary: {
        subtotal: result.summary?.subtotal || result.subtotal || 0,
        discountPercent: result.summary?.discountPercent || result.discountPercent || 0,
        discountAmount: result.summary?.discountAmount || result.discountAmount || 0,
        total: result.summary?.total || result.total || 0,
        currency: result.summary?.currency || result.currency || "USD",
      },
      clientName: result.clientName,
      projectName: result.projectName,
    };
    setLastQuote(quoteData);
  }

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMessage = input.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setInput("");
    chatMutation.mutate(userMessage);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  function handleNewConversation() {
    setConversationId(undefined);
    setMessages([]);
    setLastQuote(null);
    setShowHistory(false);
  }

  function handleSelectConversation(id: string | null) {
    if (id) {
      loadConversationMutation.mutate(id);
    } else {
      handleNewConversation();
    }
  }

  if (featuresLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Asistente IA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
            <Loader2 className="h-12 w-12 mb-4 animate-spin" />
            <p className="text-sm">Cargando...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (features && !features.llmEnabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Asistente IA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
            <AlertCircle className="h-12 w-12 mb-4" />
            <p className="text-lg font-medium mb-2">Chat no disponible</p>
            <p className="text-sm">El asistente de IA no está habilitado actualmente.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex h-[600px] gap-4">
      {features?.historyEnabled && showHistory && (
        <Card className="w-72 flex-shrink-0">
          <ChatHistory
            currentConversationId={conversationId}
            onSelectConversation={handleSelectConversation}
            onNewConversation={handleNewConversation}
          />
        </Card>
      )}

      <Card className="flex flex-col flex-1">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {features?.historyEnabled && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowHistory(!showHistory)}
                  data-testid="button-toggle-history"
                >
                  {showHistory ? (
                    <PanelLeftClose className="h-4 w-4" />
                  ) : (
                    <PanelLeft className="h-4 w-4" />
                  )}
                </Button>
              )}
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-5 w-5" />
                  Asistente IA
                </CardTitle>
                <CardDescription>
                  Pregunta sobre productos, especificaciones o solicita cálculos
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {features?.shareEnabled && lastQuote && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShareModalOpen(true)}
                  data-testid="button-share-quote"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Compartir
                </Button>
              )}
              {features?.historyEnabled && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHistory(!showHistory)}
                  className="md:hidden"
                  data-testid="button-history-mobile"
                >
                  <History className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">
                    Hola, soy tu asistente de AIRpipe. Puedo ayudarte con:
                  </p>
                  <ul className="text-sm mt-2 space-y-1">
                    <li>• Dimensionamiento: "¿Qué diámetro para 200m, 150 CFM a 100 PSI?"</li>
                    <li>• Cotizaciones: "Cotiza 100m de DN50 con 6 codos y 4 tees"</li>
                    <li>• Información técnica: Especificaciones, certificaciones</li>
                  </ul>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-3 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-2 ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                    data-testid={`chat-message-${msg.role}-${i}`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  {msg.role === "user" && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
              ))}

              {chatMutation.isPending && (
                <div className="flex gap-3 justify-start">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <div className="bg-muted rounded-lg px-4 py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu pregunta..."
              className="min-h-[44px] max-h-[120px] resize-none"
              disabled={chatMutation.isPending}
              data-testid="input-chat-message"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || chatMutation.isPending}
              data-testid="button-send-chat"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>

      <ShareQuoteModal
        open={shareModalOpen}
        onOpenChange={setShareModalOpen}
        quoteData={lastQuote}
      />
    </div>
  );
}
