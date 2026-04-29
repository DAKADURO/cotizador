import { useLocation, Link } from "wouter";
import {
  LayoutDashboard,
  Package,
  FileText,
  ShoppingCart,
  Users,
  User,
  LogOut,
  FolderOpen,
  Shield,
  Database,
  Lock,
  HelpCircle,
  Layers,
  Calendar,
  Mail,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import airpipeLogo from "@assets/AIRpipe_Stacked_Logo_1769704415968.png";

const menuItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Asistente de Campo", url: "/asistente", icon: HelpCircle },
  { title: "Calendario", url: "/calendario", icon: Calendar },
  { title: "Productos", url: "/productos", icon: Package },
  { title: "Proyectos", url: "/proyectos", icon: FolderOpen },
  { title: "Cotizaciones", url: "/cotizaciones", icon: FileText },
  { title: "Órdenes de Compra", url: "/ordenes", icon: ShoppingCart },
  { title: "Clientes", url: "/clientes", icon: Users },
  { title: "Mi Perfil", url: "/perfil", icon: User },
  { title: "Seguridad", url: "/seguridad", icon: Lock },
];

const adminMenuItems = [
  { title: "Usuarios", url: "/admin/usuarios", icon: Shield },
  { title: "Campañas de Email", url: "/admin/campanas", icon: Mail },
  { title: "Gestión Categorías", url: "/admin/categorias", icon: Layers, superAdminOnly: true },
  { title: "Respaldos", url: "/admin/respaldos", icon: Database, superAdminOnly: true },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { distributor, logout } = useAuth();

  const isAdmin = distributor?.role && ["superadmin", "admin"].includes(distributor.role);
  const isSuperAdmin = distributor?.role === "superadmin";
  
  const filteredAdminMenuItems = adminMenuItems.filter(
    (item) => !item.superAdminOnly || isSuperAdmin
  );

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <Link href="/dashboard" className="flex items-center gap-3">
          <img 
            src={airpipeLogo} 
            alt="AIRpipe" 
            className="h-10 w-auto object-contain"
          />
          <div>
            <p className="text-xs text-muted-foreground">Sistema de Cotizaciones</p>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menú Principal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url || location.startsWith(item.url + "/")}
                  >
                    <Link href={item.url} data-testid={`nav-${item.url.slice(1).replace("/", "-")}`}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administración</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredAdminMenuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.url || location.startsWith(item.url + "/")}
                    >
                      <Link href={item.url} data-testid={`nav-${item.url.slice(1).replace("/", "-")}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex flex-col gap-2">
          <div className="text-sm">
            <p className="font-medium text-sidebar-foreground truncate">
              {distributor?.companyName || "Distribuidor"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {distributor?.email}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="justify-start"
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Cerrar Sesión
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
