import { useState } from "react";
import { useAPI } from "@/context/APIContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const ForgotPassword = () => {
  const { API_BASE_URL } = useAPI();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!email.trim()) {
      toast({ title: 'Email required', description: 'Please enter your email address', variant: 'destructive' });
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok) {
        toast({ 
          title: 'Reset email sent', 
          description: 'Check your email for reset instructions with a token link' 
        });
        setEmail('');
      } else {
        toast({ title: 'Error', description: data.error || data.message, variant: 'destructive' });
      }
    } catch (err: any) {
      toast({ title: 'Network error', description: err.message || String(err), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-background p-6 rounded-lg shadow">
        <h2 className="text-2xl font-semibold mb-2">Reset your password</h2>
        <p className="text-sm text-muted-foreground mb-4">Enter the email associated with your account and we'll send reset instructions.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send reset email'}</Button>
            <Button variant="secondary" onClick={() => window.history.back()} disabled={loading}>Back</Button>
          </div>
        </form>
        
        <div className="mt-6 pt-4 border-t">
          <p className="text-sm text-muted-foreground mb-2">Already have a reset token?</p>
          <Button variant="outline" onClick={() => window.location.href = '/reset-password'} className="w-full">
            Enter Reset Token
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
