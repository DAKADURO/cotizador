import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Shield, Smartphone, Key, Copy, Check, Loader2, Eye, EyeOff, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function SecurityPage() {
  const { distributor, checkAuth } = useAuth();
  const { toast } = useToast();
  const [setup2FAOpen, setSetup2FAOpen] = useState(false);
  const [disable2FAOpen, setDisable2FAOpen] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [step, setStep] = useState<"qr" | "verify" | "backup">("qr");
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const generate2FAMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/2fa/generate"),
    onSuccess: () => {
      setStep("qr");
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo generar la configuración 2FA",
      });
    },
  });

  const enable2FAMutation = useMutation({
    mutationFn: (token: string) => apiRequest("POST", "/api/2fa/enable", { token }),
    onSuccess: async (data: any) => {
      setBackupCodes(data.backupCodes || []);
      setStep("backup");
      await checkAuth();
      toast({
        title: "2FA Activado",
        description: "La autenticación de dos factores ha sido activada.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Código inválido",
        description: error.message || "El código de verificación no es correcto.",
      });
    },
  });

  const disable2FAMutation = useMutation({
    mutationFn: (token: string) => apiRequest("POST", "/api/2fa/disable", { token }),
    onSuccess: async () => {
      setDisable2FAOpen(false);
      setDisableCode("");
      await checkAuth();
      toast({
        title: "2FA Desactivado",
        description: "La autenticación de dos factores ha sido desactivada.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo desactivar 2FA.",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      apiRequest("POST", "/api/auth/change-password", data),
    onSuccess: () => {
      setChangePasswordOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Contraseña actualizada",
        description: "Tu contraseña ha sido cambiada exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo cambiar la contraseña.",
      });
    },
  });

  const { data: secretData } = useQuery({
    queryKey: ["/api/2fa/secret"],
    enabled: setup2FAOpen && step === "qr",
  });

  const handleStartSetup = () => {
    generate2FAMutation.mutate();
    setSetup2FAOpen(true);
    setStep("qr");
    setVerificationCode("");
    setBackupCodes([]);
  };

  const handleVerifyCode = () => {
    if (verificationCode.length === 6) {
      enable2FAMutation.mutate(verificationCode);
    }
  };

  const handleDisable2FA = () => {
    if (disableCode.length >= 6) {
      disable2FAMutation.mutate(disableCode);
    }
  };

  const handleChangePassword = () => {
    if (newPassword !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Las contraseñas no coinciden.",
      });
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const copyBackupCodes = () => {
    const codesText = backupCodes.join("\n");
    navigator.clipboard.writeText(codesText);
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const closeSetup = () => {
    setSetup2FAOpen(false);
    setStep("qr");
    setVerificationCode("");
    setBackupCodes([]);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6" />
          Seguridad
        </h1>
        <p className="text-muted-foreground mt-1">
          Administra la seguridad de tu cuenta
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Contraseña
          </CardTitle>
          <CardDescription>
            Cambia tu contraseña de acceso
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-change-password">
                Cambiar Contraseña
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cambiar Contraseña</DialogTitle>
                <DialogDescription>
                  Ingresa tu contraseña actual y la nueva contraseña
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Contraseña Actual</label>
                  <div className="relative">
                    <Input
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      data-testid="input-current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nueva Contraseña</label>
                  <div className="relative">
                    <Input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      data-testid="input-new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Confirmar Nueva Contraseña</label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    data-testid="input-confirm-new-password"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setChangePasswordOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={handleChangePassword}
                  disabled={changePasswordMutation.isPending || !currentPassword || !newPassword || !confirmPassword}
                  data-testid="button-submit-change-password"
                >
                  {changePasswordMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Guardar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5" />
                Autenticación de Dos Factores (2FA)
              </CardTitle>
              <CardDescription className="mt-1">
                Añade una capa extra de seguridad a tu cuenta
              </CardDescription>
            </div>
            <Badge variant={distributor?.twoFactorEnabled ? "default" : "secondary"}>
              {distributor?.twoFactorEnabled ? "Activado" : "Desactivado"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            La autenticación de dos factores (2FA) añade seguridad adicional requiriendo un código
            de tu aplicación de autenticación (como Google Authenticator o Authy) además de tu contraseña.
          </p>

          {distributor?.twoFactorEnabled ? (
            <Dialog open={disable2FAOpen} onOpenChange={setDisable2FAOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" data-testid="button-disable-2fa">
                  Desactivar 2FA
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Desactivar 2FA</DialogTitle>
                  <DialogDescription>
                    Ingresa un código de tu aplicación de autenticación para confirmar
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={8}
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="Código de 6 dígitos"
                    className="text-center text-lg tracking-widest"
                    data-testid="input-disable-2fa-code"
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDisable2FAOpen(false)}>
                    Cancelar
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleDisable2FA}
                    disabled={disable2FAMutation.isPending || disableCode.length < 6}
                    data-testid="button-confirm-disable-2fa"
                  >
                    {disable2FAMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Desactivar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : (
            <Dialog open={setup2FAOpen} onOpenChange={setSetup2FAOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleStartSetup} data-testid="button-enable-2fa">
                  <Shield className="h-4 w-4 mr-2" />
                  Activar 2FA
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {step === "qr" && "Configurar 2FA"}
                    {step === "verify" && "Verificar Código"}
                    {step === "backup" && "Códigos de Respaldo"}
                  </DialogTitle>
                  <DialogDescription>
                    {step === "qr" && "Escanea el código QR con tu aplicación de autenticación"}
                    {step === "verify" && "Ingresa el código que muestra tu aplicación"}
                    {step === "backup" && "Guarda estos códigos en un lugar seguro"}
                  </DialogDescription>
                </DialogHeader>

                {step === "qr" && (
                  <div className="py-4 space-y-4">
                    {generate2FAMutation.isPending ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                      </div>
                    ) : secretData ? (
                      <>
                        <div className="flex justify-center">
                          <img
                            src={(secretData as any).qrCode}
                            alt="QR Code para 2FA"
                            className="w-48 h-48 border rounded-lg"
                          />
                        </div>
                        <div className="text-center space-y-2">
                          <p className="text-sm text-muted-foreground">
                            Si no puedes escanear el código, ingresa esta clave manualmente:
                          </p>
                          <code className="block text-sm font-mono bg-muted p-2 rounded">
                            {(secretData as any).manualEntry}
                          </code>
                        </div>
                        <Button className="w-full" onClick={() => setStep("verify")} data-testid="button-continue-to-verify">
                          Continuar
                        </Button>
                      </>
                    ) : (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                      </div>
                    )}
                  </div>
                )}

                {step === "verify" && (
                  <div className="py-4 space-y-4">
                    <Input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      className="text-center text-2xl tracking-widest"
                      data-testid="input-2fa-verification-code"
                    />
                    <Button
                      className="w-full"
                      onClick={handleVerifyCode}
                      disabled={enable2FAMutation.isPending || verificationCode.length !== 6}
                      data-testid="button-verify-2fa"
                    >
                      {enable2FAMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      Verificar y Activar
                    </Button>
                    <Button variant="ghost" className="w-full" onClick={() => setStep("qr")}>
                      Volver
                    </Button>
                  </div>
                )}

                {step === "backup" && (
                  <div className="py-4 space-y-4">
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200">
                        <Key className="h-4 w-4 inline mr-1" />
                        Estos códigos son tu única forma de acceder si pierdes tu dispositivo.
                        Guárdalos en un lugar seguro.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                      {backupCodes.map((code, index) => (
                        <div
                          key={index}
                          className="bg-muted p-2 rounded text-center"
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={copyBackupCodes}
                      data-testid="button-copy-backup-codes"
                    >
                      {copiedCodes ? (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Copiar Códigos
                        </>
                      )}
                    </Button>
                    <Button className="w-full" onClick={closeSetup} data-testid="button-finish-2fa-setup">
                      Listo
                    </Button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
