import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Shield, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TwoFactorAuthProps {
  isOpen: boolean;
  onClose: () => void;
  onEnable: (code: string) => Promise<void>;
  onDisable: (code: string) => Promise<void>;
  isEnabled: boolean;
  qrCode?: string;
  backupCodes?: string[];
}

const TwoFactorAuth = ({
  isOpen,
  onClose,
  onEnable,
  onDisable,
  isEnabled,
  qrCode,
  backupCodes
}: TwoFactorAuthProps) => {
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState<Set<number>>(new Set());
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setIsLoading(true);
    try {
      if (isEnabled) {
        await onDisable(code);
        toast({ title: "2FA disabled", description: "Two-factor authentication has been disabled." });
      } else {
        await onEnable(code);
        toast({ title: "2FA enabled", description: "Two-factor authentication has been enabled." });
      }
      setCode("");
      onClose();
    } catch (error: any) {
      toast({
        title: "Verification failed",
        description: error.message || "Invalid verification code.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyBackupCode = async (code: string, index: number) => {
    await navigator.clipboard.writeText(code);
    setCopiedCodes(prev => new Set(prev).add(index));
    setTimeout(() => setCopiedCodes(prev => {
      const newSet = new Set(prev);
      newSet.delete(index);
      return newSet;
    }), 2000);
    toast({ title: "Copied", description: "Backup code copied to clipboard." });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Two-Factor Authentication
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {!isEnabled && qrCode && (
            <div className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                Scan this QR code with your authenticator app:
              </p>
              <div className="flex justify-center">
                <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
              </div>
            </div>
          )}

          {!isEnabled && backupCodes && backupCodes.length > 0 && (
            <Alert>
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">Save these backup codes:</p>
                  <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                    {backupCodes.map((backupCode, index) => (
                      <div key={index} className="flex items-center justify-between bg-muted p-2 rounded">
                        <span>{backupCode}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyBackupCode(backupCode, index)}
                        >
                          {copiedCodes.has(index) ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="verification-code">
                {isEnabled ? "Enter code to disable 2FA" : "Enter verification code"}
              </Label>
              <Input
                id="verification-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                required
                disabled={isLoading}
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="submit"
                className="flex-1"
                disabled={isLoading || !code.trim()}
                variant={isEnabled ? "destructive" : "default"}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  isEnabled ? "Disable 2FA" : "Enable 2FA"
                )}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TwoFactorAuth;