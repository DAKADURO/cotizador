import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  FileText,
  ShoppingCart,
  Users,
  Plus,
  TrendingUp,
  Clock,
  Package,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

interface DashboardStats {
  quotesThisMonth: number;
  pendingQuotes: number;
  pendingOrders: number;
  totalCustomers: number;
}

export default function DashboardPage() {
  const { distributor } = useAuth();

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const statCards = [
    {
      title: "Cotizaciones este mes",
      value: stats?.quotesThisMonth ?? 0,
      icon: TrendingUp,
      color: "text-chart-1",
      bgColor: "bg-chart-1/10",
    },
    {
      title: "Cotizaciones pendientes",
      value: stats?.pendingQuotes ?? 0,
      icon: Clock,
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
    {
      title: "Órdenes pendientes",
      value: stats?.pendingOrders ?? 0,
      icon: Package,
      color: "text-chart-4",
      bgColor: "bg-chart-4/10",
    },
    {
      title: "Clientes registrados",
      value: stats?.totalCustomers ?? 0,
      icon: Users,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
  ];

  const quickActions = [
    {
      title: "Nueva Cotización",
      description: "Crea una cotización para tu cliente",
      icon: FileText,
      href: "/cotizaciones/nueva",
      testId: "link-new-quote",
    },
    {
      title: "Nueva Orden de Compra",
      description: "Genera una orden para AIRpipe",
      icon: ShoppingCart,
      href: "/ordenes/nueva",
      testId: "link-new-order",
    },
    {
      title: "Ver Clientes",
      description: "Gestiona tu cartera de clientes",
      icon: Users,
      href: "/clientes",
      testId: "link-customers",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground" data-testid="text-welcome">
          Bienvenido, {distributor?.contactName || distributor?.companyName || "Distribuidor"}
        </h1>
        <p className="text-muted-foreground">
          Aquí tienes un resumen de tu actividad
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-2xl font-bold" data-testid={`stat-${index}`}>
                      {stat.value}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Acciones Rápidas</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action, index) => (
            <Card key={index} className="hover-elevate cursor-pointer">
              <Link href={action.href} data-testid={action.testId}>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <action.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{action.title}</CardTitle>
                      <CardDescription className="text-sm">
                        {action.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button variant="ghost" size="sm" className="gap-1">
                    <Plus className="h-4 w-4" />
                    Ir
                  </Button>
                </CardContent>
              </Link>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información de Contacto AIRpipe</CardTitle>
          <CardDescription>
            Para soporte o consultas sobre productos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="font-medium">Email de órdenes:</span>{" "}
            <a href="mailto:almacen@airpipe.com.mx" className="text-primary hover:underline">
              almacen@airpipe.com.mx
            </a>
          </p>
          <p>
            <span className="font-medium">Contacto:</span>{" "}
            <a href="mailto:contacto@airpipe.com.mx" className="text-primary hover:underline">
              contacto@airpipe.com.mx
            </a>
          </p>
          <p>
            <span className="font-medium">Sitio web:</span>{" "}
            <a href="https://www.airpipe.com.mx" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              www.airpipe.com.mx
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
