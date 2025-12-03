import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import TwoFactorLogin from "./TwoFactorLogin";

const TestLogin = () => {
  const [email, setEmail] = useState("alexofficial427@gmail.com");
  const [password, setPassword] = useState("");
  const [show2FA, setShow2FA] = useState(false);
  const [pendingLogin, setPendingLogin] = useState<any>(null);

  const testLogin = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      console.log('Test login response:', data);
      
      if (data.requires_2fa) {
        console.log('2FA required - showing modal');
        setPendingLogin({ email, password });
        setShow2FA(true);
      } else if (data.success) {
        console.log('Login successful');
        alert('Login successful!');
      } else {
        console.log('Login failed:', data.error);
        alert('Login failed: ' + data.error);
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Login error: ' + error);
    }
  };

  const handle2FA = async (code: string) => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: pendingLogin.email, 
          password: pendingLogin.password,
          twoFactorCode: code 
        })
      });

      const data = await response.json();
      console.log('2FA verification response:', data);
      
      if (data.success) {
        alert('2FA verification successful!');
        setShow2FA(false);
        setPendingLogin(null);
      } else {
        throw new Error(data.error || '2FA verification failed');
      }
    } catch (error: any) {
      console.error('2FA error:', error);
      throw error;
    }
  };

  return (
    <div className="p-4 border rounded">
      <h3 className="font-bold mb-4">Test Login with 2FA</h3>
      <div className="space-y-2">
        <Input 
          value={email} 
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
        />
        <Input 
          type="password"
          value={password} 
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />
        <Button onClick={testLogin}>Test Login</Button>
      </div>
      
      <TwoFactorLogin
        isOpen={show2FA}
        onClose={() => {
          setShow2FA(false);
          setPendingLogin(null);
        }}
        onVerify={handle2FA}
        email={pendingLogin?.email || ""}
      />
    </div>
  );
};

export default TestLogin;