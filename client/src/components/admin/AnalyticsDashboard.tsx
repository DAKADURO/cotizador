import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  MessageCircle, Clock, Search,
  DollarSign
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface Stats {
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

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const typeLabels: Record<string, string> = {
  chat: 'Chat IA',
  sizing: 'Calculadora',
  prequote: 'Pre-Cotización',
  rag_search: 'Búsqueda RAG',
  share: 'Compartir',
  login: 'Inicio de Sesión',
  page_view: 'Vista de Página',
};

export default function AnalyticsDashboard() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');

  const { data, isLoading, error } = useQuery<{ success: boolean; stats: Stats }>({
    queryKey: ['/api/admin/analytics', period],
    queryFn: async () => {
      const response = await fetch(`/api/admin/analytics?period=${period}`);
      if (!response.ok) throw new Error('Error cargando analytics');
      return response.json();
    },
  });

  const stats = data?.stats;

  if (error) {
    return (
      <div className="p-8 text-center text-red-400" data-testid="analytics-error">
        Error al cargar estadísticas: {(error as Error).message}
      </div>
    );
  }

  const typeData = stats?.queriesByType 
    ? Object.entries(stats.queriesByType).map(([type, count]) => ({
        name: typeLabels[type] || type,
        value: count,
      }))
    : [];

  return (
    <div className="p-6 space-y-6" data-testid="analytics-dashboard">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="dashboard-title">Panel de Analytics</h1>
          <p className="text-muted-foreground">Métricas del Asistente AIRpipe</p>
        </div>
        <div className="flex gap-2">
          {(['day', 'week', 'month'] as const).map((p) => (
            <Button
              key={p}
              onClick={() => setPeriod(p)}
              variant={period === p ? 'default' : 'outline'}
              size="sm"
              data-testid={`period-${p}`}
            >
              {p === 'day' ? 'Hoy' : p === 'week' ? 'Semana' : 'Mes'}
            </Button>
          ))}
        </div>
      </div>

      {isLoading || !stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-12 w-12 rounded-lg mb-4" />
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={<MessageCircle className="h-6 w-6" />}
              label="Total Consultas"
              value={stats.totalQueries.toLocaleString()}
              color="blue"
            />
            <StatCard
              icon={<Clock className="h-6 w-6" />}
              label="Tiempo Promedio"
              value={`${stats.avgResponseTime.toFixed(1)}s`}
              color="green"
            />
            <StatCard
              icon={<Search className="h-6 w-6" />}
              label="Búsquedas RAG"
              value={stats.ragUsage.totalSearches.toLocaleString()}
              color="yellow"
            />
            <StatCard
              icon={<DollarSign className="h-6 w-6" />}
              label="Costo Total"
              value={`$${stats.costs.total.toFixed(2)}`}
              color="red"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Consultas por Tipo</CardTitle>
              </CardHeader>
              <CardContent>
                {typeData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={typeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {typeData.map((entry, index) => (
                            <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap justify-center gap-4 mt-4">
                      {typeData.map((entry, index) => (
                        <div key={entry.name} className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="text-sm text-muted-foreground">{entry.name}: {entry.value}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground">
                    No hay datos para este período
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Desglose de Costos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <CostBar
                    label="Embeddings (OpenAI)"
                    value={stats.costs.embeddings}
                    total={stats.costs.total}
                    color="#10b981"
                  />
                  <CostBar
                    label="LLM (GPT-4o)"
                    value={stats.costs.llm}
                    total={stats.costs.total}
                    color="#2563eb"
                  />
                </div>
                <div className="pt-4 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Costo total del período</span>
                    <span className="text-2xl font-bold" data-testid="total-cost">${stats.costs.total.toFixed(2)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Proyección mensual: ${(stats.costs.total * (period === 'day' ? 30 : period === 'week' ? 4 : 1)).toFixed(2)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Rendimiento RAG</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-blue-500" data-testid="rag-total-searches">
                    {stats.ragUsage.totalSearches}
                  </p>
                  <p className="text-muted-foreground">Búsquedas totales</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-500" data-testid="rag-avg-chunks">
                    {stats.ragUsage.avgChunksRetrieved.toFixed(1)}
                  </p>
                  <p className="text-muted-foreground">Chunks promedio</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-yellow-500" data-testid="rag-avg-score">
                    {(stats.ragUsage.avgScore * 100).toFixed(0)}%
                  </p>
                  <p className="text-muted-foreground">Score promedio</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: 'blue' | 'green' | 'yellow' | 'red'
}) {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-500',
    green: 'bg-green-500/10 text-green-500',
    yellow: 'bg-yellow-500/10 text-yellow-500',
    red: 'bg-red-500/10 text-red-500',
  };

  return (
    <Card data-testid={`stat-${color}`}>
      <CardContent className="p-6">
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colors[color]} mb-4`}>
          {icon}
        </div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-muted-foreground text-sm">{label}</p>
      </CardContent>
    </Card>
  );
}

function CostBar({ label, value, total, color }: {
  label: string;
  value: number;
  total: number;
  color: string
}) {
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">${value.toFixed(2)}</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
