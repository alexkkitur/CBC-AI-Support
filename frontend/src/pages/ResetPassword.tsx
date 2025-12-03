import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAPI } from "@/context/APIContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Check, X } from "lucide-react";

const ResetPassword = () => {
  const { API_BASE_URL } = useAPI();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [formData, setFormData] = useState({
    token: searchParams.get('token') || '',
    email: searchParams.get('email') || '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);

  const validatePassword = (password: string) => {
    return {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
  };

  const passwordValidation = validatePassword(formData.newPassword);
  const isPasswordValid = Object.values(passwordValidation).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.token.trim()) {
      toast({ title: 'Token required', description: 'Please enter the reset token from your email', variant: 'destructive' });
      return;
    }
    
    if (!isPasswordValid) {
      toast({ title: 'Password requirements not met', description: 'Please ensure your password meets all requirements', variant: 'destructive' });
      return;
    }
    
    if (formData.newPassword !== formData.confirmPassword) {
      toast({ title: 'Passwords don\'t match', description: 'Please ensure both passwords are identical', variant: 'destructive' });
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: formData.token,
          email: formData.email,
          newPassword: formData.newPassword
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        toast({ 
          title: 'Password reset successful', 
          description: 'You can now login with your new password' 
        });
        navigate('/');
      } else {
        toast({ 
          title: 'Reset failed', 
          description: data.error || 'Invalid or expired token', 
          variant: 'destructive' 
        });
      }
    } catch (err: any) {
      toast({ 
        title: 'Network error', 
        description: err.message || 'Please try again', 
        variant: 'destructive' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-background p-6 rounded-lg shadow">
        <h2 className="text-2xl font-semibold mb-2">Reset Password</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Enter the token from your email and choose a new password.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Reset Token</Label>
            <Input 
              type="text" 
              value={formData.token} 
              onChange={(e) => setFormData({...formData, token: e.target.value})}
              placeholder="Enter token from email"
              required 
            />
          </div>
          
          <div>
            <Label>Email (optional)</Label>
            <Input 
              type="email" 
              value={formData.email} 
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              placeholder="your@email.com"
            />
          </div>

          <div>
            <Label>New Password</Label>
            <Input 
              type="password" 
              value={formData.newPassword} 
              onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
              placeholder="••••••••"
              required
              className={formData.newPassword ? (isPasswordValid ? 'border-green-500' : 'border-red-500') : ''}
            />
            {formData.newPassword && (
              <div className="space-y-1 text-sm mt-2">
                <div className={`flex items-center gap-2 ${passwordValidation.length ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordValidation.length ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  At least 8 characters
                </div>
                <div className={`flex items-center gap-2 ${passwordValidation.uppercase ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordValidation.uppercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  One uppercase letter
                </div>
                <div className={`flex items-center gap-2 ${passwordValidation.lowercase ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordValidation.lowercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  One lowercase letter
                </div>
                <div className={`flex items-center gap-2 ${passwordValidation.number ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordValidation.number ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  One number
                </div>
                <div className={`flex items-center gap-2 ${passwordValidation.special ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordValidation.special ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  One special character
                </div>
              </div>
            )}
          </div>
          
          <div>
            <Label>Confirm Password</Label>
            <Input 
              type="password" 
              value={formData.confirmPassword} 
              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
              placeholder="••••••••"
              required 
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={loading || !isPasswordValid}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/')} disabled={loading}>
              Back to Login
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;