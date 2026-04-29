import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Mail, Send, Eye, Trash2, TestTube, Users, Building, UserCheck, Edit, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

type Campaign = {
  id: string;
  title: string;
  subject: string;
  recipientType: string;
  status: string;
  totalRecipients: number | null;
  sentCount: number | null;
  failedCount: number | null;
  createdAt: string;
  sentAt: string | null;
  content: ContentBlock[] | null;
};

type ContentBlock = {
  id: string;
  type: 'header' | 'text' | 'image' | 'button' | 'divider' | 'spacer' | 'footer';
  data: Record<string, any>;
  order: number;
};

export default function CampaignsPage() {
  const { toast } = useToast();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [showEditorDialog, setShowEditorDialog] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  
  const [newCampaign, setNewCampaign] = useState({
    title: "",
    subject: "",
    recipientType: "distributors" as "distributors" | "customers" | "custom"
  });

  const [editorBlocks, setEditorBlocks] = useState<ContentBlock[]>([]);

  const { data: campaignsData, isLoading } = useQuery<{ campaigns: Campaign[] }>({
    queryKey: ['/api/campaigns'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newCampaign) => {
      const response = await apiRequest('POST', '/api/campaigns', data);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      setShowCreateDialog(false);
      setNewCampaign({ title: "", subject: "", recipientType: "distributors" });
      setSelectedCampaign(data.campaign);
      setEditorBlocks([]);
      setShowEditorDialog(true);
      toast({ title: "Campaña creada", description: "Ahora puedes diseñar el contenido" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "No se pudo crear la campaña", variant: "destructive" });
    }
  });

  const updateContentMutation = useMutation({
    mutationFn: async ({ id, blocks }: { id: string; blocks: ContentBlock[] }) => {
      const response = await apiRequest('PUT', `/api/campaigns/${id}/content`, { blocks });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({ title: "Contenido guardado" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const testEmailMutation = useMutation({
    mutationFn: async ({ id, email }: { id: string; email: string }) => {
      const response = await apiRequest('POST', `/api/campaigns/${id}/test`, { email });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Email de prueba enviado", description: `Revisa ${testEmail}` });
      setTestEmail("");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('POST', `/api/campaigns/${id}/send`);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      setShowSendDialog(false);
      toast({ 
        title: "Campaña enviada", 
        description: data.message || `${data.sentCount} emails enviados` 
      });
    },
    onError: (error: any) => {
      toast({ title: "Error al enviar", description: error.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('DELETE', `/api/campaigns/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({ title: "Campaña eliminada" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const addBlock = (type: ContentBlock['type']) => {
    const newBlock: ContentBlock = {
      id: crypto.randomUUID(),
      type,
      order: editorBlocks.length,
      data: getDefaultBlockData(type)
    };
    setEditorBlocks([...editorBlocks, newBlock]);
  };

  const getDefaultBlockData = (type: ContentBlock['type']): Record<string, any> => {
    switch (type) {
      case 'header': return { text: 'Título del Email', level: 1 };
      case 'text': return { text: 'Escribe tu mensaje aquí...' };
      case 'image': return { src: '', alt: 'Imagen' };
      case 'button': return { text: 'Ver Más', url: '#', color: '#0284c7' };
      case 'divider': return { style: 'solid' };
      case 'spacer': return { height: 20 };
      case 'footer': return { text: 'AIRpipe México - contacto@airpipe.mx' };
      default: return {};
    }
  };

  const updateBlock = (id: string, data: Record<string, any>) => {
    setEditorBlocks(blocks => 
      blocks.map(b => b.id === id ? { ...b, data: { ...b.data, ...data } } : b)
    );
  };

  const removeBlock = (id: string) => {
    setEditorBlocks(blocks => blocks.filter(b => b.id !== id));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return <Badge variant="secondary">Borrador</Badge>;
      case 'sending': return <Badge className="bg-yellow-500">Enviando...</Badge>;
      case 'sent': return <Badge className="bg-green-600">Enviada</Badge>;
      case 'failed': return <Badge variant="destructive">Error</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getRecipientIcon = (type: string) => {
    switch (type) {
      case 'distributors': return <Building className="h-4 w-4" />;
      case 'customers': return <Users className="h-4 w-4" />;
      case 'custom': return <UserCheck className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const campaigns = campaignsData?.campaigns || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Campañas de Email</h1>
          <p className="text-muted-foreground">Envía comunicaciones masivas a distribuidores y clientes</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} data-testid="button-create-campaign">
          <Plus className="h-4 w-4 mr-2" />
          Nueva Campaña
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : campaigns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Sin campañas</h3>
            <p className="text-muted-foreground mb-4">Crea tu primera campaña de email</p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Crear Campaña
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} data-testid={`card-campaign-${campaign.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate">{campaign.title}</CardTitle>
                    <CardDescription className="truncate">{campaign.subject}</CardDescription>
                  </div>
                  {getStatusBadge(campaign.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {getRecipientIcon(campaign.recipientType)}
                  <span className="capitalize">
                    {campaign.recipientType === 'distributors' ? 'Distribuidores' : 
                     campaign.recipientType === 'customers' ? 'Clientes' : 'Personalizado'}
                  </span>
                </div>
                {campaign.totalRecipients && (
                  <p className="text-sm">
                    {campaign.sentCount || 0} / {campaign.totalRecipients} enviados
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Creada: {format(new Date(campaign.createdAt), "d MMM yyyy", { locale: es })}
                </p>
              </CardContent>
              <CardFooter className="flex gap-2 flex-wrap">
                {campaign.status === 'draft' && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedCampaign(campaign);
                        setEditorBlocks(campaign.content || []);
                        setShowEditorDialog(true);
                      }}
                      data-testid={`button-edit-${campaign.id}`}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedCampaign(campaign);
                        setShowSendDialog(true);
                      }}
                      data-testid={`button-send-${campaign.id}`}
                    >
                      <Send className="h-4 w-4 mr-1" />
                      Enviar
                    </Button>
                  </>
                )}
                {campaign.status === 'sent' && (
                  <Button size="sm" variant="outline">
                    <Eye className="h-4 w-4 mr-1" />
                    Ver Resultados
                  </Button>
                )}
                {campaign.status !== 'sending' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (confirm('¿Eliminar esta campaña?')) {
                        deleteMutation.mutate(campaign.id);
                      }
                    }}
                    data-testid={`button-delete-${campaign.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Campaña</DialogTitle>
            <DialogDescription>Configura los detalles básicos de tu campaña de email</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Nombre de la campaña</Label>
              <Input
                id="title"
                value={newCampaign.title}
                onChange={(e) => setNewCampaign({ ...newCampaign, title: e.target.value })}
                placeholder="Promoción de Verano 2026"
                data-testid="input-campaign-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Asunto del email</Label>
              <Input
                id="subject"
                value={newCampaign.subject}
                onChange={(e) => setNewCampaign({ ...newCampaign, subject: e.target.value })}
                placeholder="¡Nuevos productos AIRpipe disponibles!"
                data-testid="input-campaign-subject"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recipientType">Destinatarios</Label>
              <Select
                value={newCampaign.recipientType}
                onValueChange={(value: any) => setNewCampaign({ ...newCampaign, recipientType: value })}
              >
                <SelectTrigger data-testid="select-recipient-type">
                  <SelectValue placeholder="Selecciona destinatarios" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="distributors">Todos los Distribuidores</SelectItem>
                  <SelectItem value="customers">Todos los Clientes</SelectItem>
                  <SelectItem value="custom">Selección Personalizada</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancelar</Button>
            <Button 
              onClick={() => createMutation.mutate(newCampaign)}
              disabled={!newCampaign.title || !newCampaign.subject || createMutation.isPending}
              data-testid="button-confirm-create"
            >
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditorDialog} onOpenChange={setShowEditorDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Editor de Contenido</DialogTitle>
            <DialogDescription>{selectedCampaign?.title}</DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => addBlock('header')}>+ Título</Button>
                <Button size="sm" variant="outline" onClick={() => addBlock('text')}>+ Texto</Button>
                <Button size="sm" variant="outline" onClick={() => addBlock('button')}>+ Botón</Button>
                <Button size="sm" variant="outline" onClick={() => addBlock('divider')}>+ Línea</Button>
                <Button size="sm" variant="outline" onClick={() => addBlock('spacer')}>+ Espacio</Button>
                <Button size="sm" variant="outline" onClick={() => addBlock('footer')}>+ Pie</Button>
              </div>

              <div className="space-y-3 max-h-96 overflow-auto">
                {editorBlocks.map((block) => (
                  <Card key={block.id} className="p-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1 space-y-2">
                        <Badge variant="secondary" className="text-xs">{block.type}</Badge>
                        {block.type === 'header' && (
                          <Input
                            value={block.data.text}
                            onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                            placeholder="Título"
                          />
                        )}
                        {block.type === 'text' && (
                          <Textarea
                            value={block.data.text}
                            onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                            placeholder="Contenido"
                            rows={3}
                          />
                        )}
                        {block.type === 'button' && (
                          <div className="space-y-2">
                            <Input
                              value={block.data.text}
                              onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                              placeholder="Texto del botón"
                            />
                            <Input
                              value={block.data.url}
                              onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                              placeholder="URL"
                            />
                          </div>
                        )}
                        {block.type === 'footer' && (
                          <Input
                            value={block.data.text}
                            onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                            placeholder="Texto del pie"
                          />
                        )}
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => removeBlock(block.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
                {editorBlocks.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    Agrega bloques usando los botones de arriba
                  </p>
                )}
              </div>
            </div>

            <div className="border rounded-lg p-4 bg-white">
              <p className="text-xs text-muted-foreground mb-4">Vista previa</p>
              <div className="space-y-4">
                {editorBlocks.map((block) => (
                  <div key={block.id}>
                    {block.type === 'header' && (
                      <h1 className="text-xl font-bold text-gray-900">{block.data.text}</h1>
                    )}
                    {block.type === 'text' && (
                      <p className="text-gray-700 whitespace-pre-wrap">{block.data.text}</p>
                    )}
                    {block.type === 'button' && (
                      <div className="text-center">
                        <span 
                          className="inline-block px-6 py-2 rounded text-white font-medium"
                          style={{ backgroundColor: block.data.color }}
                        >
                          {block.data.text}
                        </span>
                      </div>
                    )}
                    {block.type === 'divider' && <hr className="border-gray-300" />}
                    {block.type === 'spacer' && <div style={{ height: block.data.height }} />}
                    {block.type === 'footer' && (
                      <p className="text-xs text-gray-500 text-center">{block.data.text}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <div className="flex gap-2 flex-1">
              <Input
                placeholder="Email para prueba"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="max-w-xs"
                data-testid="input-test-email"
              />
              <Button
                variant="outline"
                onClick={() => {
                  if (selectedCampaign && testEmail) {
                    updateContentMutation.mutate({ id: selectedCampaign.id, blocks: editorBlocks }, {
                      onSuccess: () => {
                        testEmailMutation.mutate({ id: selectedCampaign.id, email: testEmail });
                      }
                    });
                  }
                }}
                disabled={!testEmail || testEmailMutation.isPending}
                data-testid="button-send-test"
              >
                <TestTube className="h-4 w-4 mr-1" />
                Enviar Prueba
              </Button>
            </div>
            <Button
              onClick={() => {
                if (selectedCampaign) {
                  updateContentMutation.mutate({ id: selectedCampaign.id, blocks: editorBlocks });
                }
              }}
              disabled={updateContentMutation.isPending}
              data-testid="button-save-content"
            >
              {updateContentMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Guardar Contenido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Envío</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas enviar la campaña "{selectedCampaign?.title}"?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
              <p className="font-medium text-yellow-800">Importante:</p>
              <ul className="list-disc list-inside text-yellow-700 mt-2 space-y-1">
                <li>Esta acción no se puede deshacer</li>
                <li>Los emails se enviarán a todos los destinatarios seleccionados</li>
                <li>Límite diario: 100 emails (tier gratuito de Resend)</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSendDialog(false)}>Cancelar</Button>
            <Button
              onClick={() => selectedCampaign && sendMutation.mutate(selectedCampaign.id)}
              disabled={sendMutation.isPending}
              data-testid="button-confirm-send"
            >
              {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Enviar Campaña
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
