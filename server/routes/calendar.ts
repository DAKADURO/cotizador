import { Router, Request, Response } from "express";
import { db } from "../db";
import { calendarEvents, googleCalendarTokens } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { authMiddleware, type AuthenticatedRequest } from "../middleware/auth";
import * as googleCalendarService from "../services/googleCalendar";
import * as icalendarService from "../services/icalendar";
import logger from '../utils/logger';
const log = logger.child({ module: 'calendar' });

const router = Router();

// GET /events - Listar eventos con filtros
router.get(
  "/events",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { start, end, context } = req.query;
      
      let query = db.select().from(calendarEvents)
        .where(eq(calendarEvents.userId, req.user!.id));

      const events = await query.orderBy(calendarEvents.startDate);
      
      let filteredEvents = events;
      
      if (start) {
        const startDate = new Date(start as string);
        filteredEvents = filteredEvents.filter(e => new Date(e.startDate) >= startDate);
      }
      if (end) {
        const endDate = new Date(end as string);
        filteredEvents = filteredEvents.filter(e => new Date(e.endDate) <= endDate);
      }
      if (context && context !== 'all') {
        filteredEvents = filteredEvents.filter(e => e.context === context);
      }
      
      res.json(filteredEvents);
    } catch (error) {
      log.error({ err: error }, 'Error fetching events');
      res.status(500).json({ error: "Error al obtener eventos" });
    }
  },
);

// POST /events - Crear evento
router.post(
  "/events",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { 
        title, description, location,
        startDate, endDate, allDay,
        context, color,
        isRecurring, recurrenceRule, recurrenceEndDate,
        reminders 
      } = req.body;

      if (!title || !startDate || !endDate) {
        return res.status(400).json({ error: "Título, fecha inicio y fecha fin son requeridos" });
      }

      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res.status(400).json({ error: "Formato de fecha inválido" });
      }

      if (end < start) {
        return res.status(400).json({ error: "La fecha fin debe ser posterior a la fecha inicio" });
      }

      const [event] = await db.insert(calendarEvents).values({
        title,
        description: description || null,
        location: location || null,
        startDate: start,
        endDate: end,
        allDay: allDay || false,
        context: context || "personal",
        color: color || null,
        isRecurring: isRecurring || false,
        recurrenceRule: recurrenceRule || null,
        recurrenceEndDate: recurrenceEndDate ? new Date(recurrenceEndDate) : null,
        reminders: reminders || [],
        userId: req.user!.id,
        externalSource: "local",
        icalUid: icalendarService.generateICalUID(),
      }).returning();

      log.info({ eventId: event.id }, 'Event created');
      res.status(201).json(event);
    } catch (error) {
      log.error({ err: error }, 'Error creating event');
      res.status(500).json({ error: "Error al guardar el evento" });
    }
  },
);

// PUT /events/:id - Actualizar evento
router.put(
  "/events/:id",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const eventId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const existingEvent = await db.select().from(calendarEvents)
        .where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.userId, req.user!.id)))
        .limit(1);

      if (existingEvent.length === 0) {
        return res.status(404).json({ error: "Evento no encontrado" });
      }

      const { 
        title, description, location,
        startDate, endDate, allDay,
        context, color,
        isRecurring, recurrenceRule, recurrenceEndDate,
        reminders 
      } = req.body;

      const updateData: Record<string, unknown> = { updatedAt: new Date() };
      
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (location !== undefined) updateData.location = location;
      if (startDate !== undefined) updateData.startDate = new Date(startDate);
      if (endDate !== undefined) updateData.endDate = new Date(endDate);
      if (allDay !== undefined) updateData.allDay = allDay;
      if (context !== undefined) updateData.context = context;
      if (color !== undefined) updateData.color = color;
      if (isRecurring !== undefined) updateData.isRecurring = isRecurring;
      if (recurrenceRule !== undefined) updateData.recurrenceRule = recurrenceRule;
      if (recurrenceEndDate !== undefined) updateData.recurrenceEndDate = recurrenceEndDate ? new Date(recurrenceEndDate) : null;
      if (reminders !== undefined) updateData.reminders = reminders;

      const [updated] = await db.update(calendarEvents)
        .set(updateData)
        .where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.userId, req.user!.id)))
        .returning();

      log.info({ eventId }, 'Event updated');
      res.json(updated);
    } catch (error) {
      log.error({ err: error }, 'Error updating event');
      res.status(500).json({ error: "Error al actualizar el evento" });
    }
  },
);

// DELETE /events/:id - Eliminar evento
router.delete(
  "/events/:id",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const eventId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      
      const existingEvent = await db.select().from(calendarEvents)
        .where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.userId, req.user!.id)))
        .limit(1);

      if (existingEvent.length === 0) {
        return res.status(404).json({ error: "Evento no encontrado" });
      }

      await db.delete(calendarEvents)
        .where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.userId, req.user!.id)));

      log.info({ eventId }, 'Event deleted');
      res.json({ success: true, message: "Evento eliminado correctamente" });
    } catch (error) {
      log.error({ err: error }, 'Error deleting event');
      res.status(500).json({ error: "Error al eliminar el evento" });
    }
  },
);

// GET /sync/google - Iniciar OAuth con Google
router.get(
  "/sync/google",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!googleCalendarService.isGoogleConfigured()) {
        return res.status(503).json({ error: "Google Calendar no está configurado" });
      }
      
      const authUrl = await googleCalendarService.getAuthUrl(req.user!.id);
      res.json({ authUrl });
    } catch (error) {
      log.error({ err: error }, 'Error initiating OAuth');
      res.status(500).json({ error: "Error al iniciar sincronización con Google" });
    }
  },
);

// GET /sync/google/callback - Callback de Google OAuth (no auth middleware - intentional)
router.get(
  "/sync/google/callback",
  async (req, res) => {
    try {
      const { code, state: userId } = req.query;
      
      if (!code || !userId) {
        return res.status(400).send("Parámetros faltantes");
      }

      const tokens = await googleCalendarService.handleCallback(code as string);
      
      await db.insert(googleCalendarTokens)
        .values({
          userId: userId as string,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresAt: tokens.expiresAt,
        })
        .onConflictDoUpdate({
          target: googleCalendarTokens.userId,
          set: {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            expiresAt: tokens.expiresAt,
            updatedAt: new Date(),
          },
        });

      log.info({ userId }, 'Google Calendar linked for user');
      res.send('<html><body><h2>Google Calendar vinculado exitosamente</h2><p>Puedes cerrar esta ventana.</p><script>window.close();</script></body></html>');
    } catch (error) {
      log.error({ err: error }, 'Error in Google OAuth callback');
      res.status(500).send("Error al vincular Google Calendar");
    }
  },
);

// POST /sync/google/pull - Importar eventos de Google
router.post(
  "/sync/google/pull",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const [tokens] = await db.select().from(googleCalendarTokens)
        .where(eq(googleCalendarTokens.userId, req.user!.id))
        .limit(1);

      if (!tokens) {
        return res.status(400).json({ error: "Google Calendar no está vinculado" });
      }

      const googleEvents = await googleCalendarService.syncFromGoogle(
        tokens.accessToken,
        tokens.refreshToken
      );

      let imported = 0;
      for (const gEvent of googleEvents) {
        if (!gEvent.id || !gEvent.summary) continue;

        const existing = await db.select().from(calendarEvents)
          .where(and(
            eq(calendarEvents.googleEventId, gEvent.id),
            eq(calendarEvents.userId, req.user!.id)
          ))
          .limit(1);

        const startDate = gEvent.start?.dateTime 
          ? new Date(gEvent.start.dateTime) 
          : gEvent.start?.date 
            ? new Date(gEvent.start.date) 
            : new Date();
            
        const endDate = gEvent.end?.dateTime 
          ? new Date(gEvent.end.dateTime) 
          : gEvent.end?.date 
            ? new Date(gEvent.end.date) 
            : startDate;

        const isAllDay = !!gEvent.start?.date;

        if (existing.length === 0) {
          await db.insert(calendarEvents).values({
            title: gEvent.summary,
            description: gEvent.description || null,
            location: gEvent.location || null,
            startDate,
            endDate,
            allDay: isAllDay,
            googleEventId: gEvent.id,
            externalSource: "google",
            lastSyncedAt: new Date(),
            userId: req.user!.id,
            icalUid: icalendarService.generateICalUID(),
          });
          imported++;
        } else {
          await db.update(calendarEvents)
            .set({
              title: gEvent.summary,
              description: gEvent.description || null,
              location: gEvent.location || null,
              startDate,
              endDate,
              allDay: isAllDay,
              lastSyncedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(calendarEvents.id, existing[0].id));
        }
      }

      log.info({ imported, userId: req.user!.id }, 'Google events imported');
      res.json({ success: true, imported, total: googleEvents.length });
    } catch (error) {
      log.error({ err: error }, 'Error importing from Google');
      res.status(500).json({ error: "Error al importar eventos de Google" });
    }
  },
);

// POST /sync/google/push - Exportar eventos a Google
router.post(
  "/sync/google/push",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const [tokens] = await db.select().from(googleCalendarTokens)
        .where(eq(googleCalendarTokens.userId, req.user!.id))
        .limit(1);

      if (!tokens) {
        return res.status(400).json({ error: "Google Calendar no está vinculado" });
      }

      const localEvents = await db.select().from(calendarEvents)
        .where(and(
          eq(calendarEvents.userId, req.user!.id),
          eq(calendarEvents.externalSource, "local")
        ));

      let exported = 0;
      for (const event of localEvents) {
        if (!event.googleEventId) {
          const googleEvent = await googleCalendarService.pushToGoogle(
            tokens.accessToken,
            tokens.refreshToken,
            {
              title: event.title,
              description: event.description || undefined,
              location: event.location || undefined,
              startDate: new Date(event.startDate),
              endDate: new Date(event.endDate),
              allDay: event.allDay || false,
            }
          );

          await db.update(calendarEvents)
            .set({ 
              googleEventId: googleEvent.id,
              lastSyncedAt: new Date(),
            })
            .where(eq(calendarEvents.id, event.id));
          
          exported++;
        }
      }

      log.info({ exported, userId: req.user!.id }, 'Events exported to Google');
      res.json({ success: true, exported });
    } catch (error) {
      log.error({ err: error }, 'Error exporting to Google');
      res.status(500).json({ error: "Error al exportar eventos a Google" });
    }
  },
);

// POST /import/ical - Importar archivo .ics
router.post(
  "/import/ical",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { icsContent } = req.body;
      
      if (!icsContent) {
        return res.status(400).json({ error: "Contenido ICS requerido" });
      }
      
      const MAX_ICS_SIZE = 1024 * 1024;
      if (typeof icsContent === 'string' && icsContent.length > MAX_ICS_SIZE) {
        return res.status(413).json({ error: "El archivo ICS es demasiado grande (máximo 1MB)" });
      }

      const parsedEvents = icalendarService.parseICSFile(icsContent);
      let imported = 0;

      for (const event of parsedEvents) {
        const existing = await db.select().from(calendarEvents)
          .where(and(
            eq(calendarEvents.icalUid, event.icalUid),
            eq(calendarEvents.userId, req.user!.id)
          ))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(calendarEvents).values({
            title: event.title,
            description: event.description || null,
            location: event.location || null,
            startDate: event.startDate,
            endDate: event.endDate,
            allDay: event.allDay,
            icalUid: event.icalUid,
            externalSource: "ical",
            userId: req.user!.id,
          });
          imported++;
        }
      }

      log.info({ imported, userId: req.user!.id }, 'ICS events imported');
      res.json({ success: true, imported, total: parsedEvents.length });
    } catch (error) {
      log.error({ err: error }, 'Error importing ICS');
      res.status(500).json({ error: "Error al importar archivo ICS" });
    }
  },
);

// GET /export/ical - Exportar calendario como .ics
router.get(
  "/export/ical",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const events = await db.select().from(calendarEvents)
        .where(eq(calendarEvents.userId, req.user!.id));

      const icsContent = icalendarService.exportToICS(
        events.map(e => ({
          id: e.id,
          title: e.title,
          description: e.description,
          location: e.location,
          startDate: new Date(e.startDate),
          endDate: new Date(e.endDate),
          allDay: e.allDay,
        })),
        'AIRpipe Calendar'
      );

      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="airpipe-calendar.ics"');
      res.send(icsContent);
    } catch (error) {
      log.error({ err: error }, 'Error exporting ICS');
      res.status(500).json({ error: "Error al exportar calendario" });
    }
  },
);

// GET /google/status - Verificar estado de conexión con Google
router.get(
  "/google/status",
  authMiddleware,
  async (req: AuthenticatedRequest, res) => {
    try {
      const [tokens] = await db.select().from(googleCalendarTokens)
        .where(eq(googleCalendarTokens.userId, req.user!.id))
        .limit(1);

      res.json({
        configured: googleCalendarService.isGoogleConfigured(),
        connected: !!tokens,
        expiresAt: tokens?.expiresAt || null,
      });
    } catch (error) {
      log.error({ err: error }, 'Error checking Google status');
      res.status(500).json({ error: "Error al verificar estado" });
    }
  },
);

export default router;
