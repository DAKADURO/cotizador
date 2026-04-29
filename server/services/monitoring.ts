import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

const log = logger.child({ module: 'monitoring' });

interface RequestMetric {
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  timestamp: Date;
}

interface ErrorMetric {
  path: string;
  method: string;
  statusCode: number;
  message: string;
  timestamp: Date;
}

interface SystemMetrics {
  uptime: number;
  memoryUsage: NodeJS.MemoryUsage;
  cpuUsage: NodeJS.CpuUsage;
  timestamp: Date;
}

const MAX_METRICS_HISTORY = 1000;
const MAX_ERROR_HISTORY = 500;
const ALERT_THRESHOLDS = {
  errorRate: parseFloat(process.env.ALERT_ERROR_RATE_THRESHOLD || '0.1'),
  responseTime: parseInt(process.env.ALERT_RESPONSE_TIME_MS || '5000', 10),
  memoryPercent: parseFloat(process.env.ALERT_MEMORY_PERCENT || '90'),
};

const requestMetrics: RequestMetric[] = [];
const errorMetrics: ErrorMetric[] = [];
let totalRequests = 0;
let totalErrors = 0;
let alertsSent = 0;

export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const end = process.hrtime.bigint();
    const responseTime = Number(end - start) / 1_000_000;

    const normalizedPath = normalizePath(req.path);

    const metric: RequestMetric = {
      method: req.method,
      path: normalizedPath,
      statusCode: res.statusCode,
      responseTime,
      timestamp: new Date(),
    };

    requestMetrics.push(metric);
    totalRequests++;

    if (requestMetrics.length > MAX_METRICS_HISTORY) {
      requestMetrics.splice(0, requestMetrics.length - MAX_METRICS_HISTORY);
    }

    if (res.statusCode >= 400) {
      totalErrors++;
      errorMetrics.push({
        path: normalizedPath,
        method: req.method,
        statusCode: res.statusCode,
        message: res.statusMessage || '',
        timestamp: new Date(),
      });

      if (errorMetrics.length > MAX_ERROR_HISTORY) {
        errorMetrics.splice(0, errorMetrics.length - MAX_ERROR_HISTORY);
      }
    }

    if (responseTime > ALERT_THRESHOLDS.responseTime) {
      triggerAlert('slow_response', {
        path: normalizedPath,
        method: req.method,
        responseTime: Math.round(responseTime),
        threshold: ALERT_THRESHOLDS.responseTime,
      });
    }

    checkErrorRate();
    checkMemoryUsage();
  });

  next();
}

function normalizePath(path: string): string {
  return path
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
    .replace(/\/\d+/g, '/:id');
}

let lastErrorRateCheck = 0;
function checkErrorRate(): void {
  const now = Date.now();
  if (now - lastErrorRateCheck < 60000) return;
  lastErrorRateCheck = now;

  const recentWindow = 5 * 60 * 1000;
  const cutoff = new Date(now - recentWindow);
  const recentRequests = requestMetrics.filter((m) => m.timestamp > cutoff);
  const recentErrors = recentRequests.filter((m) => m.statusCode >= 500);

  if (recentRequests.length > 10) {
    const errorRate = recentErrors.length / recentRequests.length;
    if (errorRate > ALERT_THRESHOLDS.errorRate) {
      triggerAlert('high_error_rate', {
        errorRate: (errorRate * 100).toFixed(1) + '%',
        errors5xx: recentErrors.length,
        totalRequests: recentRequests.length,
        threshold: (ALERT_THRESHOLDS.errorRate * 100) + '%',
      });
    }
  }
}

let lastMemoryCheck = 0;
function checkMemoryUsage(): void {
  const now = Date.now();
  if (now - lastMemoryCheck < 120000) return;
  lastMemoryCheck = now;

  const mem = process.memoryUsage();
  const heapPercent = (mem.heapUsed / mem.heapTotal) * 100;

  if (heapPercent > ALERT_THRESHOLDS.memoryPercent) {
    triggerAlert('high_memory', {
      heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
      heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
      percent: heapPercent.toFixed(1) + '%',
      threshold: ALERT_THRESHOLDS.memoryPercent + '%',
    });
  }
}

function triggerAlert(type: string, data: Record<string, any>): void {
  alertsSent++;
  log.warn({ alertType: type, ...data }, `Alert triggered: ${type}`);
}

export function getMetricsSummary(periodMinutes: number = 60): {
  requests: {
    total: number;
    period: number;
    avgResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    byStatus: Record<string, number>;
    byMethod: Record<string, number>;
    topEndpoints: Array<{ path: string; count: number; avgTime: number }>;
  };
  errors: {
    total: number;
    recent: number;
    topErrors: Array<{ path: string; statusCode: number; count: number }>;
  };
  system: SystemMetrics;
  alerts: {
    total: number;
    thresholds: typeof ALERT_THRESHOLDS;
  };
} {
  const cutoff = new Date(Date.now() - periodMinutes * 60 * 1000);
  const recentRequests = requestMetrics.filter((m) => m.timestamp > cutoff);
  const recentErrors = errorMetrics.filter((e) => e.timestamp > cutoff);

  const byStatus: Record<string, number> = {};
  const byMethod: Record<string, number> = {};
  const endpointMap = new Map<string, { count: number; totalTime: number }>();

  const responseTimes: number[] = [];

  for (const m of recentRequests) {
    const statusGroup = `${Math.floor(m.statusCode / 100)}xx`;
    byStatus[statusGroup] = (byStatus[statusGroup] || 0) + 1;
    byMethod[m.method] = (byMethod[m.method] || 0) + 1;
    responseTimes.push(m.responseTime);

    const key = `${m.method} ${m.path}`;
    const existing = endpointMap.get(key) || { count: 0, totalTime: 0 };
    existing.count++;
    existing.totalTime += m.responseTime;
    endpointMap.set(key, existing);
  }

  responseTimes.sort((a, b) => a - b);
  const avgResponseTime = responseTimes.length > 0
    ? responseTimes.reduce((sum, t) => sum + t, 0) / responseTimes.length
    : 0;
  const p95 = responseTimes.length > 0
    ? responseTimes[Math.floor(responseTimes.length * 0.95)] || 0
    : 0;
  const p99 = responseTimes.length > 0
    ? responseTimes[Math.floor(responseTimes.length * 0.99)] || 0
    : 0;

  const topEndpoints = Array.from(endpointMap.entries())
    .map(([path, data]) => ({
      path,
      count: data.count,
      avgTime: Math.round(data.totalTime / data.count),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const errorMap = new Map<string, { path: string; statusCode: number; count: number }>();
  for (const e of recentErrors) {
    const key = `${e.method} ${e.path} ${e.statusCode}`;
    const existing = errorMap.get(key) || { path: `${e.method} ${e.path}`, statusCode: e.statusCode, count: 0 };
    existing.count++;
    errorMap.set(key, existing);
  }

  const topErrors = Array.from(errorMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const mem = process.memoryUsage();
  const cpu = process.cpuUsage();

  return {
    requests: {
      total: totalRequests,
      period: recentRequests.length,
      avgResponseTime: Math.round(avgResponseTime),
      p95ResponseTime: Math.round(p95),
      p99ResponseTime: Math.round(p99),
      byStatus,
      byMethod,
      topEndpoints,
    },
    errors: {
      total: totalErrors,
      recent: recentErrors.length,
      topErrors,
    },
    system: {
      uptime: process.uptime(),
      memoryUsage: mem,
      cpuUsage: cpu,
      timestamp: new Date(),
    },
    alerts: {
      total: alertsSent,
      thresholds: ALERT_THRESHOLDS,
    },
  };
}
