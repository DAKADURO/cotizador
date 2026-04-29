import { db } from '../../db';
import { sql } from 'drizzle-orm';
import logger from '../../utils/logger';
const log = logger.child({ module: 'analytics-tracker' });

interface AnalyticsEvent {
  type: 'chat' | 'sizing' | 'prequote' | 'rag_search' | 'share' | 'login' | 'page_view';
  userId?: string;
  sessionId: string;
  data?: Record<string, any>;
}

interface UsageStats {
  totalQueries: number;
  queriesByType: Record<string, number>;
  avgResponseTime: number;
  topQuestions: Array<{ question: string; count: number }>;
  ragUsage: {
    totalSearches: number;
    avgChunksRetrieved: number;
    avgScore: number;
  };
  costs: {
    embeddings: number;
    llm: number;
    total: number;
  };
}

export async function trackEvent(event: AnalyticsEvent): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO analytics_events (type, user_id, session_id, data)
      VALUES (${event.type}, ${event.userId || null}, ${event.sessionId}, ${JSON.stringify(event.data || {})})
    `);
  } catch (error) {
    log.error({ err: error }, 'Error tracking event');
  }
}

export async function getUsageStats(period: 'day' | 'week' | 'month'): Promise<UsageStats> {
  const intervalMap: Record<string, string> = {
    day: '1 day',
    week: '7 days',
    month: '30 days',
  };
  
  // Security: Validate period is one of the allowed values
  if (!['day', 'week', 'month'].includes(period)) {
    throw new Error('Invalid period parameter');
  }
  
  const interval = intervalMap[period];

  try {
    const totalResult = await db.execute(sql`
      SELECT COUNT(*) as total FROM analytics_events 
      WHERE created_at > NOW() - INTERVAL '${sql.raw(interval)}'
    `);

    const typeResult = await db.execute(sql`
      SELECT type, COUNT(*) as count FROM analytics_events 
      WHERE created_at > NOW() - INTERVAL '${sql.raw(interval)}'
      GROUP BY type
    `);

    const avgTimeResult = await db.execute(sql`
      SELECT AVG((data::jsonb->>'response_time')::float) as avg_time 
      FROM analytics_events 
      WHERE type IN ('chat', 'sizing', 'prequote')
      AND data::jsonb->>'response_time' IS NOT NULL
      AND created_at > NOW() - INTERVAL '${sql.raw(interval)}'
    `);

    const ragResult = await db.execute(sql`
      SELECT 
        COUNT(*) as total,
        AVG((data::jsonb->>'chunks_retrieved')::float) as avg_chunks,
        AVG((data::jsonb->>'avg_score')::float) as avg_score
      FROM analytics_events 
      WHERE type = 'rag_search'
      AND created_at > NOW() - INTERVAL '${sql.raw(interval)}'
    `);

    const costResult = await db.execute(sql`
      SELECT 
        COALESCE(SUM((data::jsonb->>'embedding_cost')::float), 0) as embedding_cost,
        COALESCE(SUM((data::jsonb->>'llm_cost')::float), 0) as llm_cost
      FROM analytics_events 
      WHERE created_at > NOW() - INTERVAL '${sql.raw(interval)}'
    `);

    const queriesByType: Record<string, number> = {};
    (typeResult.rows as any[]).forEach((row) => {
      queriesByType[row.type] = parseInt(row.count);
    });

    const embeddingCost = parseFloat((costResult.rows[0] as any)?.embedding_cost || '0');
    const llmCost = parseFloat((costResult.rows[0] as any)?.llm_cost || '0');

    return {
      totalQueries: parseInt((totalResult.rows[0] as any)?.total || '0'),
      queriesByType,
      avgResponseTime: parseFloat((avgTimeResult.rows[0] as any)?.avg_time || '0'),
      topQuestions: [],
      ragUsage: {
        totalSearches: parseInt((ragResult.rows[0] as any)?.total || '0'),
        avgChunksRetrieved: parseFloat((ragResult.rows[0] as any)?.avg_chunks || '0'),
        avgScore: parseFloat((ragResult.rows[0] as any)?.avg_score || '0'),
      },
      costs: {
        embeddings: embeddingCost,
        llm: llmCost,
        total: embeddingCost + llmCost,
      },
    };
  } catch (error) {
    log.error({ err: error }, 'Error getting usage stats');
    return {
      totalQueries: 0,
      queriesByType: {},
      avgResponseTime: 0,
      topQuestions: [],
      ragUsage: {
        totalSearches: 0,
        avgChunksRetrieved: 0,
        avgScore: 0,
      },
      costs: {
        embeddings: 0,
        llm: 0,
        total: 0,
      },
    };
  }
}

export async function getDailySummary(date: Date): Promise<any> {
  try {
    const dateStr = date.toISOString().split('T')[0];
    const result = await db.execute(sql`
      SELECT * FROM analytics_daily_summary WHERE date = ${dateStr}
    `);
    return result.rows[0] || null;
  } catch (error) {
    log.error({ err: error }, 'Error getting daily summary');
    return null;
  }
}

export async function updateDailySummary(): Promise<void> {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const stats = await db.execute(sql`
      SELECT 
        COUNT(*) as total_queries,
        COUNT(CASE WHEN type = 'chat' THEN 1 END) as chat_queries,
        COUNT(CASE WHEN type = 'sizing' THEN 1 END) as sizing_queries,
        COUNT(CASE WHEN type = 'prequote' THEN 1 END) as prequote_queries,
        COUNT(CASE WHEN type = 'rag_search' THEN 1 END) as rag_searches,
        COALESCE(SUM((data::jsonb->>'embedding_cost')::float), 0) + COALESCE(SUM((data::jsonb->>'llm_cost')::float), 0) as total_cost,
        AVG((data::jsonb->>'response_time')::float) as avg_response_time,
        COUNT(DISTINCT user_id) as unique_users
      FROM analytics_events 
      WHERE DATE(created_at) = ${today}
    `);

    const row = stats.rows[0] as any;
    
    await db.execute(sql`
      INSERT INTO analytics_daily_summary (date, total_queries, chat_queries, sizing_queries, prequote_queries, rag_searches, total_cost, avg_response_time, unique_users)
      VALUES (${today}, ${row.total_queries}, ${row.chat_queries}, ${row.sizing_queries}, ${row.prequote_queries}, ${row.rag_searches}, ${row.total_cost || 0}, ${row.avg_response_time || 0}, ${row.unique_users || 0})
      ON CONFLICT (date) DO UPDATE SET
        total_queries = EXCLUDED.total_queries,
        chat_queries = EXCLUDED.chat_queries,
        sizing_queries = EXCLUDED.sizing_queries,
        prequote_queries = EXCLUDED.prequote_queries,
        rag_searches = EXCLUDED.rag_searches,
        total_cost = EXCLUDED.total_cost,
        avg_response_time = EXCLUDED.avg_response_time,
        unique_users = EXCLUDED.unique_users
    `);
  } catch (error) {
    log.error({ err: error }, 'Error updating daily summary');
  }
}

export const analyticsService = {
  trackEvent,
  getUsageStats,
  getDailySummary,
  updateDailySummary,
};
