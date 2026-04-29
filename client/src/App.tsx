import { useEffect } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import ProductsPage from "@/pages/products";
import CustomersPage from "@/pages/customers";
import QuotesListPage from "@/pages/quotes/index";
import NewQuotePage from "@/pages/quotes/new";
import QuoteDetailPage from "@/pages/quotes/detail";
import OrdersListPage from "@/pages/orders/index";
import NewOrderPage from "@/pages/orders/new";
import ProfilePage from "@/pages/profile";
import ProjectsListPage from "@/pages/projects/index";
import ProjectDetailPage from "@/pages/projects/detail";
import AdminUsersPage from "@/pages/admin/users";
import AdminBackupsPage from "@/pages/admin/backups";
import AdminAnalyticsPage from "@/pages/admin/analytics";
import AdminCategoriesPage from "@/pages/admin/categories";
import AdminCampaignsPage from "@/pages/admin/campaigns";
import RegisterPage from "@/pages/register";
import SecurityPage from "@/pages/security";
import RecuperarContrasenaPage from "@/pages/recuperar-contrasena";
import RequestAccessPage from "@/pages/request-access";
import AssistantPage from "@/pages/assistant/index";
import CalendarPage from "@/pages/calendar";
import { Loader2 } from "lucide-react";
import { registerServiceWorker } from "@/lib/pwa";
import { initOfflineDB } from "@/lib/offline-storage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { distributor, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground mt-2">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!distributor) {
    return <Redirect to="/login" />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { distributor, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground mt-2">Cargando...</p>
        </div>
      </div>
    );
  }

  if (distributor) {
    return <Redirect to="/dashboard" />;
  }

  return <>{children}</>;
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3.5rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between p-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>

      <Route path="/login">
        <PublicRoute>
          <LoginPage />
        </PublicRoute>
      </Route>

      <Route path="/registro">
        <PublicRoute>
          <RegisterPage />
        </PublicRoute>
      </Route>

      <Route path="/recuperar-contrasena">
        <PublicRoute>
          <RecuperarContrasenaPage />
        </PublicRoute>
      </Route>

      <Route path="/dashboard">
        <ProtectedRoute>
          <AppLayout>
            <DashboardPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/productos">
        <ProtectedRoute>
          <AppLayout>
            <ProductsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/cotizaciones">
        <ProtectedRoute>
          <AppLayout>
            <QuotesListPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/cotizaciones/nueva">
        <ProtectedRoute>
          <AppLayout>
            <NewQuotePage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/cotizaciones/:id">
        <ProtectedRoute>
          <AppLayout>
            <QuoteDetailPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/ordenes">
        <ProtectedRoute>
          <AppLayout>
            <OrdersListPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/ordenes/nueva">
        <ProtectedRoute>
          <AppLayout>
            <NewOrderPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/clientes">
        <ProtectedRoute>
          <AppLayout>
            <CustomersPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/perfil">
        <ProtectedRoute>
          <AppLayout>
            <ProfilePage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/seguridad">
        <ProtectedRoute>
          <AppLayout>
            <SecurityPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/asistente">
        <ProtectedRoute>
          <AppLayout>
            <AssistantPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/proyectos">
        <ProtectedRoute>
          <AppLayout>
            <ProjectsListPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/proyectos/:id">
        <ProtectedRoute>
          <AppLayout>
            <ProjectDetailPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/usuarios">
        <ProtectedRoute>
          <AppLayout>
            <AdminUsersPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/usuarios">
        <Redirect to="/admin/usuarios" />
      </Route>

      <Route path="/admin/respaldos">
        <ProtectedRoute>
          <AppLayout>
            <AdminBackupsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/respaldos">
        <Redirect to="/admin/respaldos" />
      </Route>

      <Route path="/admin/categorias">
        <ProtectedRoute>
          <AppLayout>
            <AdminCategoriesPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/analytics">
        <ProtectedRoute>
          <AppLayout>
            <AdminAnalyticsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/campanas">
        <ProtectedRoute>
          <AppLayout>
            <AdminCampaignsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/calendario">
        <ProtectedRoute>
          <AppLayout>
            <CalendarPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/solicitar-acceso">
        <RequestAccessPage />
      </Route>

      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

function App() {
  useEffect(() => {
    registerServiceWorker();
    initOfflineDB().catch(console.error);
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <TooltipProvider>
              <Router />
              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
