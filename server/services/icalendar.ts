import ical, { ICalCalendar } from 'ical-generator';
import * as icalParser from 'ical';

interface CalendarEventInput {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  startDate: Date;
  endDate: Date;
  allDay?: boolean | null;
}

interface ParsedEvent {
  title: string;
  description?: string;
  location?: string;
  startDate: Date;
  endDate: Date;
  allDay: boolean;
  icalUid: string;
}

export function exportToICS(events: CalendarEventInput[], calendarName: string = 'AIRpipe Calendar'): string {
  const calendar: ICalCalendar = ical({ name: calendarName });
  
  events.forEach(event => {
    calendar.createEvent({
      id: event.id,
      start: new Date(event.startDate),
      end: new Date(event.endDate),
      summary: event.title,
      description: event.description || undefined,
      location: event.location || undefined,
      allDay: event.allDay || false,
    });
  });
  
  return calendar.toString();
}

export function parseICSFile(icsContent: string): ParsedEvent[] {
  const parsed = icalParser.parseICS(icsContent);
  const events: ParsedEvent[] = [];
  
  for (const key in parsed) {
    const item = parsed[key];
    if (item.type === 'VEVENT') {
      const startDate = item.start ? new Date(item.start) : new Date();
      const endDate = item.end ? new Date(item.end) : startDate;
      
      const isAllDay = !!(
        item.start && 
        typeof item.start === 'object' && 
        'dateOnly' in item.start && 
        item.start.dateOnly
      );

      events.push({
        title: item.summary || 'Sin título',
        description: item.description || undefined,
        location: item.location || undefined,
        startDate,
        endDate,
        allDay: isAllDay,
        icalUid: item.uid || key,
      });
    }
  }
  
  return events;
}

export function generateICalUID(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${random}@airpipe.com.mx`;
}
