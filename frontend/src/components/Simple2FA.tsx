import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Simple2FAProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

const Simple2FA = ({ isOpen, onClose, user }: Simple2FAProps) => {
  const [step, setStep] = useState<'status' | 'setup' | 'verify' | 'disable'>('status');
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && user) {
      checkTwoFactorStatus();
    }
  }, [isOpen, user]);

  const checkTwoFactorStatus = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/security/2fa/status', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setTwoFactorEnabled(data.enabled || false);
      }
    } catch (error) {
      console.error('Failed to check 2FA status:', error);
    }
  };

  const setupTwoFactor = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/security/2fa/setup', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('2FA Setup response:', data);
        setQrCode(data.qr_code);
        setSecret(data.secret);
        setStep('setup');
      } else {
        const errorData = await response.json();
        console.error('2FA Setup error:', errorData);
        throw new Error(errorData.error || 'Failed to setup 2FA');
      }
    } catch (error: any) {
      console.error('2FA Setup error:', error);
      toast({
        title: "Setup failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const enableTwoFactor = async () => {
    if (!code.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/security/2fa/enable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ code }),
      });

      if (response.ok) {
        const data = await response.json();
        setTwoFactorEnabled(true);
        setBackupCodes(data.backup_codes || []);
        setStep('status');
        setCode("");
        toast({
          title: "2FA enabled",
          description: "Two-factor authentication has been enabled successfully.",
        });
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Invalid verification code');
      }
    } catch (error: any) {
      toast({
        title: "Verification failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const disableTwoFactor = async () => {
    if (!code.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/security/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ code }),
      });

      if (response.ok) {
        setTwoFactorEnabled(false);
        setStep('status');
        setCode("");
        toast({
          title: "2FA disabled",
          description: "Two-factor authentication has been disabled.",
        });
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Invalid verification code');
      }
    } catch (error: any) {
      toast({
        title: "Verification failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copySecret = async () => {
    await navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
    toast({ title: "Copied", description: "Secret key copied to clipboard." });
  };

  const copyBackupCode = async (backupCode: string) => {
    await navigator.clipboard.writeText(backupCode);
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
          {step === 'status' && (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  {twoFactorEnabled 
                    ? "Two-factor authentication is currently enabled for your account."
                    : "Two-factor authentication is not enabled. Enable it to add an extra layer of security to your account."
                  }
                </AlertDescription>
              </Alert>
              
              <div className="flex gap-2">
                {twoFactorEnabled ? (
                  <Button 
                    variant="destructive" 
                    onClick={() => setStep('disable')}
                    disabled={isLoading}
                  >
                    Disable 2FA
                  </Button>
                ) : (
                  <Button 
                    onClick={setupTwoFactor}
                    disabled={isLoading}
                  >
                    {isLoading ? "Setting up..." : "Enable 2FA"}
                  </Button>
                )}
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>

            </div>
          )}

          {step === 'setup' && (
            <div className="space-y-4">
              <div className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  Scan this QR code with Google Authenticator or any TOTP app:
                </p>
                {qrCode && (
                  <div className="flex justify-center">
                    <img src={qrCode} alt="2FA QR Code" className="w-48 h-48 border rounded" />
                  </div>
                )}
                
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Or enter this secret key manually:
                  </p>
                  <div className="flex items-center gap-2 p-2 bg-muted rounded font-mono text-sm">
                    <span className="flex-1">{secret}</span>
                    <Button size="sm" variant="ghost" onClick={copySecret}>
                      {copiedSecret ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="setup-code">Enter verification code from your app:</Label>
                <Input
                  id="setup-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                  disabled={isLoading}
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={enableTwoFactor} disabled={isLoading || !code.trim()}>
                  {isLoading ? "Verifying..." : "Enable 2FA"}
                </Button>
                <Button variant="outline" onClick={() => setStep('status')}>
                  Back
                </Button>
              </div>
            </div>
          )}

          {step === 'disable' && (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  Enter a verification code from your authenticator app to disable 2FA.
                </AlertDescription>
              </Alert>
              
              <div className="space-y-2">
                <Label htmlFor="disable-code">Verification code:</Label>
                <Input
                  id="disable-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                  disabled={isLoading}
                />
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="destructive" 
                  onClick={disableTwoFactor} 
                  disabled={isLoading || !code.trim()}
                >
                  {isLoading ? "Verifying..." : "Disable 2FA"}
                </Button>
                <Button variant="outline" onClick={() => setStep('status')}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {backupCodes.length > 0 && (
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
                          onClick={() => copyBackupCode(backupCode)}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Simple2FA;