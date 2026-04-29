import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, ArrowRight, Loader2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { z } from "zod";
import airpipeLogo from "@/assets/airpipe-logo.png";

const loginFormSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
  rememberMe: z.boolean().default(false),
});

type LoginFormData = z.infer<typeof loginFormSchema>;

type Step = "credentials" | "twoFactor";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { loginWithPassword, verifyTwoFactor, checkAuth } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("credentials");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { 
      email: "", 
      password: "",
      rememberMe: false,
    },
  });

  async function onSubmitCredentials(data: LoginFormData) {
    setIsLoading(true);
    try {
      const result = await loginWithPassword(data.email, data.password, data.rememberMe);
      
      if (result.success) {
        if (result.requiresTwoFactor) {
          setPendingUserId(result.userId || null);
          setStep("twoFactor");
          toast({
            title: "Verificación requerida",
            description: "Ingresa el código de tu aplicación de autenticación.",
          });
        } else {
          await checkAuth();
          toast({
            title: "Bienvenido",
            description: "Has iniciado sesión correctamente.",
          });
          setLocation("/dashboard");
        }
      } else {
        toast({
          variant: "destructive",
          title: "Error de autenticación",
          description: result.error || "Credenciales inválidas.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Ocurrió un error al iniciar sesión.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function onSubmitTwoFactor(e: React.FormEvent) {
    e.preventDefault();
    if (twoFactorCode.length !== 6 || !pendingUserId) return;

    setIsLoading(true);
    try {
      const result = await verifyTwoFactor(pendingUserId, twoFactorCode);
      if (result.success) {
        await checkAuth();
        toast({
          title: "Bienvenido",
          description: "Has iniciado sesión correctamente.",
        });
        setLocation("/dashboard");
      } else {
        toast({
          variant: "destructive",
          title: "Código inválido",
          description: result.error || "El código es incorrecto.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Ocurrió un error al verificar el código.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleTwoFactorChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setTwoFactorCode(value);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img 
            src={airpipeLogo} 
            alt="AIRpipe Logo" 
            className="h-24 mx-auto mb-2"
          />
          <p className="text-muted-foreground mt-1">Sistema de Cotizaciones B2B</p>
        </div>

        <Card>
          {step === "credentials" ? (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl">Iniciar Sesión</CardTitle>
                <CardDescription>
                  Ingresa tus credenciales para acceder al sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmitCredentials)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Correo electrónico</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type="email"
                                placeholder="tu@empresa.com"
                                className="pl-10"
                                data-testid="input-email"
                                {...field}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contraseña</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                className="pl-10 pr-10"
                                data-testid="input-password"
                                {...field}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                tabIndex={-1}
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex items-center justify-between">
                      <FormField
                        control={form.control}
                        name="rememberMe"
                        render={({ field }) => (
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id="remember"
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="checkbox-remember"
                            />
                            <Label htmlFor="remember" className="text-sm cursor-pointer">
                              Recordarme
                            </Label>
                          </div>
                        )}
                      />
                      <Link
                        href="/recuperar-contrasena"
                        className="text-sm text-primary hover:underline"
                        data-testid="link-forgot-password"
                      >
                        ¿Olvidaste tu contraseña?
                      </Link>
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isLoading}
                      data-testid="button-login"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Iniciando sesión...
                        </>
                      ) : (
                        <>
                          Iniciar Sesión
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Verificación de dos pasos
                </CardTitle>
                <CardDescription>
                  Ingresa el código de 6 dígitos de tu aplicación de autenticación
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={onSubmitTwoFactor} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="two-factor-code">Código de verificación</Label>
                    <Input
                      id="two-factor-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      maxLength={6}
                      value={twoFactorCode}
                      onChange={handleTwoFactorChange}
                      className="text-center text-lg tracking-widest"
                      data-testid="input-two-factor-code"
                      autoFocus
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || twoFactorCode.length !== 6}
                    data-testid="button-verify-two-factor"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verificando...
                      </>
                    ) : (
                      <>
                        Verificar
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      setStep("credentials");
                      setTwoFactorCode("");
                      setPendingUserId(null);
                    }}
                    disabled={isLoading}
                  >
                    Volver al inicio de sesión
                  </Button>
                </form>
              </CardContent>
            </>
          )}
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          ¿Aún no tienes acceso?{" "}
          <a
            href="/solicitar-acceso"
            className="text-primary hover:underline font-medium"
            data-testid="link-request-access"
          >
            Solicitar Acceso
          </a>
        </p>
        
        <div className="text-center mt-8 text-xs text-muted-foreground">
          <p>www.airpipe.com.mx | contacto@airpipe.com.mx</p>
        </div>
      </div>
    </div>
  );
}
