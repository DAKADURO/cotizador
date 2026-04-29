import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths,
  startOfWeek, endOfWeek, addWeeks, subWeeks, addDays, subDays, isAfter, isBefore
} from "date-fns";
import { es } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Edit,
  Download,
  Upload,
  RefreshCw,
} from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import type { CalendarEvent } from "@shared/schema";

interface EventPayload {
  title: string;
  description: string | null;
  location: string | null;
  startDate: string;
  endDate: string;
  allDay: boolean;
  context: string;
  isRecurring?: boolean;
  recurrenceRule?: string | null;
  recurrenceEndDate?: string | null;
}

const contextColors: Record<string, string> = {
  negocio: "bg-blue-500",
  personal: "bg-green-500",
  familia: "bg-purple-500",
};

const contextLabels: Record<string, string> = {
  negocio: "Negocio",
  personal: "Personal",
  familia: "Familia",
};

interface RecurringEventInstance extends CalendarEvent {
  isVirtualInstance?: boolean;
  originalEventId?: string;
}

function generateRecurringInstances(event: CalendarEvent, rangeStart: Date, rangeEnd: Date): RecurringEventInstance[] {
  if (!event.isRecurring || !event.recurrenceRule) {
    return [{ ...event, isVirtualInstance: false }];
  }

  const instances: RecurringEventInstance[] = [];
  const eventStart = new Date(event.startDate);
  const eventEnd = new Date(event.endDate);
  const duration = eventEnd.getTime() - eventStart.getTime();
  const recurrenceEnd = event.recurrenceEndDate ? new Date(event.recurrenceEndDate) : addMonths(rangeEnd, 12);

  let currentDate = new Date(eventStart);
  let iteration = 0;
  const maxIterations = 365;

  while (currentDate <= rangeEnd && currentDate <= recurrenceEnd && iteration < maxIterations) {
    if (currentDate >= rangeStart || isSameDay(currentDate, rangeStart)) {
      const isOriginal = iteration === 0;
      instances.push({
        ...event,
        id: isOriginal ? event.id : `${event.id}-recurrence-${iteration}`,
        startDate: new Date(currentDate),
        endDate: new Date(currentDate.getTime() + duration),
        isVirtualInstance: !isOriginal,
        originalEventId: event.id,
      });
    }

    switch (event.recurrenceRule) {
      case "FREQ=DAILY":
        currentDate = addDays(currentDate, 1);
        break;
      case "FREQ=WEEKLY":
        currentDate = addDays(currentDate, 7);
        break;
      case "FREQ=MONTHLY":
        currentDate = addMonths(currentDate, 1);
        break;
      case "FREQ=YEARLY":
        currentDate = addMonths(currentDate, 12);
        break;
      default:
        iteration = maxIterations;
    }
    iteration++;
  }

  return instances;
}

function getOriginalEventId(eventId: string): string {
  if (eventId.includes('-recurrence-')) {
    return eventId.split('-recurrence-')[0];
  }
  return eventId;
}

const recurrenceOptions = [
  { value: "none", label: "Sin repetición" },
  { value: "FREQ=DAILY", label: "Diario" },
  { value: "FREQ=WEEKLY", label: "Semanal" },
  { value: "FREQ=MONTHLY", label: "Mensual" },
  { value: "FREQ=YEARLY", label: "Anual" },
];

const eventFormSchema = z.object({
  title: z.string().min(1, "El título es requerido").max(200, "El título es muy largo"),
  description: z.string().max(1000, "La descripción es muy larga").optional(),
  location: z.string().max(200, "La ubicación es muy larga").optional(),
  startDate: z.string().min(1, "La fecha de inicio es requerida"),
  startTime: z.string(),
  endDate: z.string().min(1, "La fecha de fin es requerida"),
  endTime: z.string(),
  allDay: z.boolean().default(false),
  context: z.enum(["personal", "negocio", "familia"]).default("personal"),
  recurrence: z.string().default("none"),
  recurrenceEndDate: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!data.allDay) {
    if (!data.startTime || data.startTime.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La hora de inicio es requerida",
        path: ["startTime"],
      });
    }
    if (!data.endTime || data.endTime.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La hora de fin es requerida",
        path: ["endTime"],
      });
    }
  }
  
  const startTime = data.allDay ? "00:00" : (data.startTime || "00:00");
  const endTime = data.allDay ? "23:59" : (data.endTime || "23:59");
  const start = new Date(`${data.startDate}T${startTime}`);
  const end = new Date(`${data.endDate}T${endTime}`);
  
  if (end < start) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "La fecha de fin debe ser posterior a la fecha de inicio",
      path: ["endDate"],
    });
  }
  
  if (data.recurrence !== "none" && data.recurrenceEndDate) {
    const recEnd = new Date(data.recurrenceEndDate);
    if (recEnd < start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La fecha de fin de recurrencia debe ser posterior al inicio",
        path: ["recurrenceEndDate"],
      });
    }
  }
});

type EventFormData = z.infer<typeof eventFormSchema>;

const getDefaultFormValues = (date?: Date): EventFormData => ({
  title: "",
  description: "",
  location: "",
  startDate: format(date || new Date(), "yyyy-MM-dd"),
  startTime: "09:00",
  endDate: format(date || new Date(), "yyyy-MM-dd"),
  endTime: "10:00",
  allDay: false,
  context: "personal",
  recurrence: "none",
  recurrenceEndDate: "",
});

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [icsContent, setIcsContent] = useState("");
  const [isPollingGoogleStatus, setIsPollingGoogleStatus] = useState(false);
  const [contextFilter, setContextFilter] = useState<string>("all");
  const [calendarView, setCalendarView] = useState<"month" | "week" | "day" | "agenda">("month");
  const { toast } = useToast();
  
  const MAX_ICS_FILE_SIZE = 1024 * 1024;
  
  const form = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: getDefaultFormValues(),
  });

  const { data: events = [], isLoading } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/calendar/events"],
  });

  const { data: googleStatus } = useQuery<{
    configured: boolean;
    connected: boolean;
    expiresAt: string | null;
  }>({
    queryKey: ["/api/calendar/google/status"],
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: EventPayload) => {
      const response = await apiRequest("POST", "/api/calendar/events", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
      toast({ title: "Evento creado", description: "El evento se guardó correctamente." });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<EventPayload> }) => {
      const response = await apiRequest("PUT", `/api/calendar/events/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
      toast({ title: "Evento actualizado", description: "Los cambios se guardaron." });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/calendar/events/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
      toast({ title: "Evento eliminado", description: "El evento fue eliminado." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const importIcsMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/calendar/import/ical", { icsContent: content });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
      toast({ title: "Importación completada", description: `Se importaron ${data.imported} eventos.` });
      setShowImportDialog(false);
      setIcsContent("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const syncGooglePullMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/calendar/sync/google/pull");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
      toast({ title: "Sincronización completada", description: `Se importaron ${data.imported} eventos de Google.` });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const syncGooglePushMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/calendar/sync/google/push");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
      toast({ title: "Exportación completada", description: `Se exportaron ${data.exported} eventos a Google.` });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleCloseDialog = () => {
    setShowEventDialog(false);
    setEditingEvent(null);
    form.reset(getDefaultFormValues());
  };

  const handleOpenCreateDialog = (date?: Date) => {
    form.reset(getDefaultFormValues(date));
    setEditingEvent(null);
    setShowEventDialog(true);
  };

  const handleOpenEditDialog = (eventInstance: CalendarEvent | RecurringEventInstance) => {
    const originalId = getOriginalEventId(eventInstance.id);
    const originalEvent = events.find(e => e.id === originalId);
    
    if (!originalEvent) {
      toast({ title: "Error", description: "No se encontró el evento original", variant: "destructive" });
      return;
    }
    
    const start = new Date(originalEvent.startDate);
    const end = new Date(originalEvent.endDate);
    form.reset({
      title: originalEvent.title,
      description: originalEvent.description || "",
      location: originalEvent.location || "",
      startDate: format(start, "yyyy-MM-dd"),
      startTime: format(start, "HH:mm"),
      endDate: format(end, "yyyy-MM-dd"),
      endTime: format(end, "HH:mm"),
      allDay: originalEvent.allDay || false,
      context: (originalEvent.context as "personal" | "negocio" | "familia") || "personal",
      recurrence: originalEvent.recurrenceRule || "none",
      recurrenceEndDate: originalEvent.recurrenceEndDate ? format(new Date(originalEvent.recurrenceEndDate), "yyyy-MM-dd") : "",
    });
    setEditingEvent(originalEvent);
    setShowEventDialog(true);
  };

  const onSubmitEvent = (formData: EventFormData) => {
    if (!formData.allDay) {
      if (!formData.startTime || formData.startTime.length === 0) {
        toast({ title: "Error", description: "La hora de inicio es requerida", variant: "destructive" });
        return;
      }
      if (!formData.endTime || formData.endTime.length === 0) {
        toast({ title: "Error", description: "La hora de fin es requerida", variant: "destructive" });
        return;
      }
    }
    
    const startDateTime = formData.allDay
      ? new Date(`${formData.startDate}T00:00:00`)
      : new Date(`${formData.startDate}T${formData.startTime}:00`);
    const endDateTime = formData.allDay
      ? new Date(`${formData.endDate}T23:59:59`)
      : new Date(`${formData.endDate}T${formData.endTime}:00`);
    
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      toast({ title: "Error", description: "Las fechas proporcionadas no son válidas", variant: "destructive" });
      return;
    }

    const isRecurring = formData.recurrence !== "none";
    const eventData: EventPayload = {
      title: formData.title,
      description: formData.description || null,
      location: formData.location || null,
      startDate: startDateTime.toISOString(),
      endDate: endDateTime.toISOString(),
      allDay: formData.allDay,
      context: formData.context,
      isRecurring,
      recurrenceRule: isRecurring ? formData.recurrence : null,
      recurrenceEndDate: isRecurring && formData.recurrenceEndDate 
        ? new Date(formData.recurrenceEndDate).toISOString() 
        : null,
    };

    if (editingEvent) {
      updateEventMutation.mutate({ id: editingEvent.id, data: eventData });
    } else {
      createEventMutation.mutate(eventData);
    }
  };

  useEffect(() => {
    if (!isPollingGoogleStatus) return;
    
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/google/status"] });
    }, 2000);
    
    const timeout = setTimeout(() => {
      setIsPollingGoogleStatus(false);
    }, 60000);
    
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [isPollingGoogleStatus]);
  
  useEffect(() => {
    if (isPollingGoogleStatus && googleStatus?.connected) {
      setIsPollingGoogleStatus(false);
      toast({ title: "Conectado", description: "Google Calendar conectado exitosamente." });
    }
  }, [googleStatus?.connected, isPollingGoogleStatus]);

  const handleConnectGoogle = async () => {
    try {
      const response = await apiRequest("GET", "/api/calendar/sync/google");
      const data = await response.json();
      if (data.authUrl) {
        window.open(data.authUrl, "_blank", "width=500,height=600");
        setIsPollingGoogleStatus(true);
      }
    } catch (error) {
      toast({ title: "Error", description: "No se pudo iniciar la conexión con Google", variant: "destructive" });
    }
  };

  const handleExportIcs = () => {
    window.open("/api/calendar/export/ical", "_blank");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > MAX_ICS_FILE_SIZE) {
        toast({ 
          title: "Archivo muy grande", 
          description: "El archivo .ics no puede ser mayor a 1MB", 
          variant: "destructive" 
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setIcsContent(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const firstDayOfWeek = monthStart.getDay();
  const paddingDays = Array(firstDayOfWeek).fill(null);

  const baseFilteredEvents = contextFilter === "all" 
    ? events 
    : events.filter(e => e.context === contextFilter);

  const getDisplayRange = (): { start: Date; end: Date } => {
    const baseDate = selectedDate || currentMonth;
    switch (calendarView) {
      case "week":
        return {
          start: subWeeks(startOfWeek(baseDate, { weekStartsOn: 0 }), 2),
          end: addWeeks(endOfWeek(baseDate, { weekStartsOn: 0 }), 2),
        };
      case "day":
        return {
          start: subDays(baseDate, 30),
          end: addDays(baseDate, 30),
        };
      case "agenda":
        return {
          start: subDays(new Date(), 1),
          end: addMonths(new Date(), 6),
        };
      default:
        return {
          start: subMonths(currentMonth, 1),
          end: addMonths(currentMonth, 2),
        };
    }
  };

  const displayRange = getDisplayRange();

  const filteredEvents = baseFilteredEvents.flatMap(event => 
    generateRecurringInstances(event, displayRange.start, displayRange.end)
  );

  const getEventsForDay = (date: Date) => {
    return filteredEvents.filter((event) => {
      const eventStart = new Date(event.startDate);
      const eventEnd = new Date(event.endDate);
      return date >= new Date(eventStart.toDateString()) && date <= new Date(eventEnd.toDateString());
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Calendario</h1>
          <p className="text-muted-foreground">Gestiona tus eventos y citas</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => handleOpenCreateDialog()} data-testid="button-new-event">
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Evento
          </Button>
          <Button variant="outline" onClick={handleExportIcs} data-testid="button-export-ics">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Button variant="outline" onClick={() => setShowImportDialog(true)} data-testid="button-import-ics">
            <Upload className="h-4 w-4 mr-2" />
            Importar
          </Button>
        </div>
      </div>
      
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-1">
          <Button 
            variant={calendarView === "month" ? "default" : "outline"} 
            size="sm"
            onClick={() => setCalendarView("month")}
            data-testid="button-view-month"
          >
            Mes
          </Button>
          <Button 
            variant={calendarView === "week" ? "default" : "outline"} 
            size="sm"
            onClick={() => setCalendarView("week")}
            data-testid="button-view-week"
          >
            Semana
          </Button>
          <Button 
            variant={calendarView === "day" ? "default" : "outline"} 
            size="sm"
            onClick={() => setCalendarView("day")}
            data-testid="button-view-day"
          >
            Día
          </Button>
          <Button 
            variant={calendarView === "agenda" ? "default" : "outline"} 
            size="sm"
            onClick={() => setCalendarView("agenda")}
            data-testid="button-view-agenda"
          >
            Agenda
          </Button>
        </div>
        <Select value={contextFilter} onValueChange={setContextFilter}>
          <SelectTrigger className="w-[140px]" data-testid="select-context-filter">
            <SelectValue placeholder="Filtrar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="personal">Personal</SelectItem>
            <SelectItem value="negocio">Negocio</SelectItem>
            <SelectItem value="familia">Familia</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {googleStatus?.configured && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <SiGoogle className="h-5 w-5" />
                <span className="font-medium">Google Calendar</span>
                {googleStatus.connected ? (
                  <Badge variant="default">Conectado</Badge>
                ) : (
                  <Badge variant="secondary">No conectado</Badge>
                )}
              </div>
              {googleStatus.connected ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => syncGooglePullMutation.mutate()}
                    disabled={syncGooglePullMutation.isPending}
                    data-testid="button-google-pull"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${syncGooglePullMutation.isPending ? "animate-spin" : ""}`} />
                    Importar de Google
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => syncGooglePushMutation.mutate()}
                    disabled={syncGooglePushMutation.isPending}
                    data-testid="button-google-push"
                  >
                    <Upload className={`h-4 w-4 mr-2 ${syncGooglePushMutation.isPending ? "animate-spin" : ""}`} />
                    Exportar a Google
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={handleConnectGoogle} data-testid="button-connect-google">
                  Conectar con Google
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {calendarView === "month" && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <CardTitle>{format(currentMonth, "MMMM yyyy", { locale: es })}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map((day) => (
                <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {paddingDays.map((_, index) => (
                <div key={`padding-${index}`} className="h-24 bg-muted/30 rounded" />
              ))}
              {daysInMonth.map((day) => {
                const dayEvents = getEventsForDay(day);
                const isToday = isSameDay(day, new Date());
                const isSelected = selectedDate && isSameDay(day, selectedDate);

                return (
                  <div
                    key={day.toISOString()}
                    className={`h-24 p-1 border rounded cursor-pointer transition-colors hover:bg-muted/50 ${
                      isToday ? "border-primary" : "border-border"
                    } ${isSelected ? "bg-muted" : ""}`}
                    onClick={() => {
                      setSelectedDate(day);
                      if (dayEvents.length === 0) {
                        handleOpenCreateDialog(day);
                      }
                    }}
                    data-testid={`calendar-day-${format(day, "yyyy-MM-dd")}`}
                  >
                    <div className={`text-sm font-medium ${isToday ? "text-primary" : ""}`}>
                      {format(day, "d")}
                    </div>
                    <div className="space-y-0.5 overflow-hidden">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          className={`text-xs truncate px-1 rounded text-white ${contextColors[event.context || "personal"]}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditDialog(event);
                          }}
                          data-testid={`event-${event.id}`}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-xs text-muted-foreground px-1">+{dayEvents.length - 2} más</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {calendarView === "week" && (() => {
        const weekStart = startOfWeek(selectedDate || new Date(), { weekStartsOn: 0 });
        const weekEnd = endOfWeek(selectedDate || new Date(), { weekStartsOn: 0 });
        const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
        
        return (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="icon" onClick={() => setSelectedDate(subWeeks(selectedDate || new Date(), 1))} data-testid="button-week-prev">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <CardTitle data-testid="text-week-title">
                  {format(weekStart, "d MMM", { locale: es })} - {format(weekEnd, "d MMM yyyy", { locale: es })}
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setSelectedDate(addWeeks(selectedDate || new Date(), 1))} data-testid="button-week-next">
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-2">
                {weekDays.map((day, idx) => {
                  const dayEvents = getEventsForDay(day);
                  const isToday = isSameDay(day, new Date());
                  
                  return (
                    <div key={day.toISOString()} className="min-h-[200px]" data-testid={`week-day-${idx}`}>
                      <div className={`text-center p-2 rounded-t ${isToday ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                        <div className="text-xs">{format(day, "EEE", { locale: es })}</div>
                        <div className="font-bold">{format(day, "d")}</div>
                      </div>
                      <div className="border border-t-0 rounded-b p-1 space-y-1 min-h-[150px]">
                        {dayEvents.map((event) => (
                          <div
                            key={event.id}
                            className={`text-xs p-1 rounded cursor-pointer text-white ${contextColors[event.context || "personal"]}`}
                            onClick={() => handleOpenEditDialog(event)}
                            data-testid={`week-event-${event.id}`}
                          >
                            <div className="font-medium truncate">{event.title}</div>
                            {!event.allDay && (
                              <div className="text-xs opacity-80">
                                {format(new Date(event.startDate), "HH:mm")}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {calendarView === "day" && (() => {
        const currentDay = selectedDate || new Date();
        const dayEvents = getEventsForDay(currentDay).sort((a, b) => 
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        );
        
        return (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="icon" onClick={() => setSelectedDate(subDays(currentDay, 1))} data-testid="button-day-prev">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <CardTitle data-testid="text-day-title">{format(currentDay, "EEEE, d 'de' MMMM yyyy", { locale: es })}</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setSelectedDate(addDays(currentDay, 1))} data-testid="button-day-next">
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {dayEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p data-testid="text-no-events">No hay eventos para este día</p>
                  <Button className="mt-4" onClick={() => handleOpenCreateDialog(currentDay)} data-testid="button-create-event-day">
                    <Plus className="h-4 w-4 mr-2" />
                    Crear evento
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {dayEvents.map((event) => (
                    <div 
                      key={event.id} 
                      className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleOpenEditDialog(event)}
                      data-testid={`day-event-${event.id}`}
                    >
                      <div className={`w-1 h-full min-h-[60px] rounded ${contextColors[event.context || "personal"]}`} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium" data-testid={`text-event-title-${event.id}`}>{event.title}</h3>
                          <Badge variant="outline" data-testid={`badge-context-${event.id}`}>{contextLabels[event.context || "personal"]}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1" data-testid={`text-event-time-${event.id}`}>
                          {event.allDay ? "Todo el día" : 
                            `${format(new Date(event.startDate), "HH:mm")} - ${format(new Date(event.endDate), "HH:mm")}`
                          }
                        </p>
                        {event.location && (
                          <p className="text-sm text-muted-foreground" data-testid={`text-event-location-${event.id}`}>{event.location}</p>
                        )}
                        {event.description && (
                          <p className="text-sm mt-2" data-testid={`text-event-desc-${event.id}`}>{event.description}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleOpenEditDialog(event); }} data-testid={`button-edit-event-${event.id}`}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive" onClick={(e) => { e.stopPropagation(); deleteEventMutation.mutate(getOriginalEventId(event.id)); }} data-testid={`button-delete-event-${event.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}

      {calendarView === "agenda" && (() => {
        const upcomingEvents = filteredEvents
          .filter(e => isAfter(new Date(e.startDate), subDays(new Date(), 1)))
          .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
          .slice(0, 20);
        
        return (
          <Card>
            <CardHeader>
              <CardTitle data-testid="text-agenda-title">Próximos eventos</CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p data-testid="text-no-upcoming-events">No hay eventos próximos</p>
                  <Button className="mt-4" onClick={() => handleOpenCreateDialog()} data-testid="button-create-event-agenda">
                    <Plus className="h-4 w-4 mr-2" />
                    Crear evento
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {upcomingEvents.map((event, idx) => {
                    const eventDate = new Date(event.startDate);
                    const isToday = isSameDay(eventDate, new Date());
                    
                    return (
                      <div 
                        key={event.id} 
                        className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                        onClick={() => handleOpenEditDialog(event)}
                        data-testid={`agenda-event-${event.id}`}
                      >
                        <div className="text-center min-w-[60px]" data-testid={`agenda-date-${idx}`}>
                          <div className={`text-xs uppercase ${isToday ? "text-primary font-bold" : "text-muted-foreground"}`}>
                            {isToday ? "Hoy" : format(eventDate, "EEE", { locale: es })}
                          </div>
                          <div className="text-lg font-bold">{format(eventDate, "d")}</div>
                          <div className="text-xs text-muted-foreground">{format(eventDate, "MMM", { locale: es })}</div>
                        </div>
                        <div className={`w-1 h-12 rounded ${contextColors[event.context || "personal"]}`} />
                        <div className="flex-1">
                          <div className="font-medium" data-testid={`agenda-event-title-${event.id}`}>{event.title}</div>
                          <div className="text-sm text-muted-foreground" data-testid={`agenda-event-time-${event.id}`}>
                            {event.allDay ? "Todo el día" : 
                              `${format(eventDate, "HH:mm")} - ${format(new Date(event.endDate), "HH:mm")}`
                            }
                          </div>
                        </div>
                        <Badge variant="outline" data-testid={`agenda-event-context-${event.id}`}>{contextLabels[event.context || "personal"]}</Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}

      {selectedDate && calendarView === "month" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Eventos del {format(selectedDate, "d 'de' MMMM", { locale: es })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {getEventsForDay(selectedDate).length === 0 ? (
              <p className="text-muted-foreground">No hay eventos para este día</p>
            ) : (
              <div className="space-y-2">
                {getEventsForDay(selectedDate).map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${contextColors[event.context || "personal"]}`} />
                      <div>
                        <p className="font-medium">{event.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {event.allDay
                            ? "Todo el día"
                            : `${format(new Date(event.startDate), "HH:mm")} - ${format(new Date(event.endDate), "HH:mm")}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenEditDialog(event)} data-testid={`button-edit-selected-${event.id}`}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        onClick={() => deleteEventMutation.mutate(getOriginalEventId(event.id))}
                        data-testid={`button-delete-selected-${event.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={showEventDialog} onOpenChange={setShowEventDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Editar Evento" : "Nuevo Evento"}</DialogTitle>
            <DialogDescription>
              {editingEvent ? "Modifica los detalles del evento" : "Crea un nuevo evento en tu calendario"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmitEvent)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Título del evento" data-testid="input-event-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Descripción del evento" data-testid="input-event-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ubicación</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ubicación" data-testid="input-event-location" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="allDay"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <Checkbox
                        id="allDay"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel htmlFor="allDay" className="!mt-0">Todo el día</FormLabel>
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha inicio *</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" data-testid="input-event-start-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!form.watch("allDay") && (
                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hora inicio</FormLabel>
                        <FormControl>
                          <Input {...field} type="time" data-testid="input-event-start-time" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha fin *</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" data-testid="input-event-end-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!form.watch("allDay") && (
                  <FormField
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hora fin</FormLabel>
                        <FormControl>
                          <Input {...field} type="time" data-testid="input-event-end-time" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
              <FormField
                control={form.control}
                name="context"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-event-context">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="personal">Personal</SelectItem>
                        <SelectItem value="negocio">Negocio</SelectItem>
                        <SelectItem value="familia">Familia</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recurrence"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Repetir</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-event-recurrence">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {recurrenceOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {form.watch("recurrence") !== "none" && (
                <FormField
                  control={form.control}
                  name="recurrenceEndDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fin de repetición</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" data-testid="input-event-recurrence-end" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleCloseDialog}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createEventMutation.isPending || updateEventMutation.isPending}
                  data-testid="button-save-event"
                >
                  {createEventMutation.isPending || updateEventMutation.isPending ? "Guardando..." : "Guardar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importar Calendario</DialogTitle>
            <DialogDescription>
              Sube un archivo .ics para importar eventos a tu calendario
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Archivo .ics</label>
              <Input
                type="file"
                accept=".ics"
                onChange={handleFileUpload}
                data-testid="input-ics-file"
              />
            </div>
            {icsContent && (
              <div className="p-2 bg-muted rounded text-sm">
                <p className="text-muted-foreground">Archivo cargado ({icsContent.length} caracteres)</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => importIcsMutation.mutate(icsContent)}
              disabled={!icsContent || importIcsMutation.isPending}
              data-testid="button-confirm-import"
            >
              {importIcsMutation.isPending ? "Importando..." : "Importar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
