import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { MessageSquare, Plus, Trash2, ChevronRight, History, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface ConversationsResponse {
  success: boolean;
  conversations: Conversation[];
}

interface ChatHistoryProps {
  currentConversationId?: string;
  onSelectConversation: (id: string | null) => void;
  onNewConversation: () => void;
}

export default function ChatHistory({
  currentConversationId,
  onSelectConversation,
  onNewConversation,
}: ChatHistoryProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<string | null>(null);

  const { data, isLoading } = useQuery<ConversationsResponse>({
    queryKey: ["/api/assistant/conversations"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/assistant/conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assistant/conversations"] });
      if (conversationToDelete === currentConversationId) {
        onNewConversation();
      }
      setDeleteDialogOpen(false);
      setConversationToDelete(null);
    },
  });

  function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    setConversationToDelete(id);
    setDeleteDialogOpen(true);
  }

  function confirmDelete() {
    if (conversationToDelete) {
      deleteMutation.mutate(conversationToDelete);
    }
  }

  function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return "Hoy";
    if (days === 1) return "Ayer";
    if (days < 7) return `Hace ${days} días`;
    return date.toLocaleDateString("es-MX", { month: "short", day: "numeric" });
  }

  const conversations = data?.conversations || [];

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b">
        <Button
          variant="outline"
          className="w-full justify-start gap-2"
          onClick={onNewConversation}
          data-testid="button-new-conversation"
        >
          <Plus className="h-4 w-4" />
          Nueva Conversación
        </Button>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground">
        <History className="h-4 w-4" />
        Historial
      </div>

      <ScrollArea className="flex-1">
        <div className="px-2 space-y-1">
          {isLoading && (
            <div className="flex justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {!isLoading && conversations.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>Sin conversaciones</p>
            </div>
          )}

          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => onSelectConversation(conv.id)}
              className={cn(
                "group flex items-center gap-2 px-3 py-2 rounded-md cursor-pointer hover-elevate",
                currentConversationId === conv.id
                  ? "bg-accent text-accent-foreground"
                  : "text-foreground"
              )}
              data-testid={`conversation-item-${conv.id}`}
            >
              <MessageSquare className="h-4 w-4 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{conv.title}</p>
                <p className="text-xs text-muted-foreground">{formatDate(conv.updatedAt)}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => handleDelete(e, conv.id)}
                data-testid={`button-delete-conversation-${conv.id}`}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </div>
          ))}
        </div>
      </ScrollArea>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Conversación</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de eliminar esta conversación? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
