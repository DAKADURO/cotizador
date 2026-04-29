import { google } from 'googleapis';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

export async function getAuthUrl(userId: string): Promise<string> {
  const scopes = ['https://www.googleapis.com/auth/calendar'];
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    state: userId,
    prompt: 'consent',
  });
}

export async function handleCallback(code: string): Promise<{
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
}> {
  const { tokens } = await oauth2Client.getToken(code);
  return {
    accessToken: tokens.access_token || '',
    refreshToken: tokens.refresh_token || null,
    expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
  };
}

export async function syncFromGoogle(accessToken: string, refreshToken: string | null): Promise<any[]> {
  oauth2Client.setCredentials({ 
    access_token: accessToken, 
    refresh_token: refreshToken 
  });
  
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  
  const now = new Date();
  const threeMonthsAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const sixMonthsFromNow = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
  
  const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin: threeMonthsAgo.toISOString(),
    timeMax: sixMonthsFromNow.toISOString(),
    maxResults: 250,
    singleEvents: true,
    orderBy: 'startTime',
  });
  
  return response.data.items || [];
}

export async function pushToGoogle(
  accessToken: string, 
  refreshToken: string | null, 
  event: {
    title: string;
    description?: string;
    location?: string;
    startDate: Date;
    endDate: Date;
    allDay?: boolean;
  }
): Promise<any> {
  oauth2Client.setCredentials({ 
    access_token: accessToken, 
    refresh_token: refreshToken 
  });
  
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  
  const googleEvent: any = {
    summary: event.title,
    description: event.description || undefined,
    location: event.location || undefined,
  };

  if (event.allDay) {
    googleEvent.start = {
      date: event.startDate.toISOString().split('T')[0],
    };
    googleEvent.end = {
      date: event.endDate.toISOString().split('T')[0],
    };
  } else {
    googleEvent.start = {
      dateTime: event.startDate.toISOString(),
      timeZone: 'America/Mexico_City',
    };
    googleEvent.end = {
      dateTime: event.endDate.toISOString(),
      timeZone: 'America/Mexico_City',
    };
  }
  
  const response = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: googleEvent,
  });
  
  return response.data;
}

export async function updateGoogleEvent(
  accessToken: string,
  refreshToken: string | null,
  googleEventId: string,
  event: {
    title: string;
    description?: string;
    location?: string;
    startDate: Date;
    endDate: Date;
    allDay?: boolean;
  }
): Promise<any> {
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const googleEvent: any = {
    summary: event.title,
    description: event.description || undefined,
    location: event.location || undefined,
  };

  if (event.allDay) {
    googleEvent.start = {
      date: event.startDate.toISOString().split('T')[0],
    };
    googleEvent.end = {
      date: event.endDate.toISOString().split('T')[0],
    };
  } else {
    googleEvent.start = {
      dateTime: event.startDate.toISOString(),
      timeZone: 'America/Mexico_City',
    };
    googleEvent.end = {
      dateTime: event.endDate.toISOString(),
      timeZone: 'America/Mexico_City',
    };
  }

  const response = await calendar.events.update({
    calendarId: 'primary',
    eventId: googleEventId,
    requestBody: googleEvent,
  });

  return response.data;
}

export async function deleteGoogleEvent(
  accessToken: string,
  refreshToken: string | null,
  googleEventId: string
): Promise<void> {
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  
  await calendar.events.delete({
    calendarId: 'primary',
    eventId: googleEventId,
  });
}

export function isGoogleConfigured(): boolean {
  return !!(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REDIRECT_URI
  );
}
