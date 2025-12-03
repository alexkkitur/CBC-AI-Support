import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAPI } from './APIContext';

interface User {
  id: string;
  email: string;
  fullName: string;
  xp?: number;
  twoFactorEnabled?: boolean;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  backendAvailable: boolean;
  login: (email: string, password: string, twoFactorCode?: string) => Promise<any>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(true);

  useEffect(() => {
    // Check for existing auth token
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        setIsAuthenticated(true);
      } catch (error) {
        console.error('Failed to parse saved user:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    
    setLoading(false);
  }, []);
  const { API_BASE_URL } = useAPI();

  const login = async (email: string, password: string, twoFactorCode?: string) => {
    setLoading(true);
    try {
      const body: any = { email, password };
      if (twoFactorCode) {
        body.twoFactorCode = twoFactorCode;
      }
      
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      // Handle 2FA requirement first - this takes precedence over success/error checks
      if (data.requires_2fa) {
        return data;
      }
      
      // Check for errors
      if (data.error) {
        throw new Error(data.error);
      }
      
      // Check for success
      if (!data.success) {
        throw new Error('Login failed');
      }

      const token = data.token;
      const userInfo = data.user;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userInfo));
      setUser({ 
        id: userInfo.id, 
        email: userInfo.email, 
        fullName: userInfo.full_name || userInfo.fullName,
        xp: userInfo.xp || 0,
        twoFactorEnabled: userInfo.twoFactorEnabled
      });
      setIsAuthenticated(true);
      return data;
    } catch (err: any) {

      throw err instanceof Error ? err : new Error(String(err));
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, fullName: string) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName, userType: 'parent' })
      });

      const data = await res.json();
      if (!res.ok || data.error || !data.success) {
        const msg = data.error || data.message || 'Registration failed';
        throw new Error(msg);
      }

      const token = data.token;
      const userInfo = data.user;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userInfo));
      setUser({ id: userInfo.id, email: userInfo.email, fullName: userInfo.full_name || userInfo.fullName, xp: userInfo.xp || 0 });
      setIsAuthenticated(true);
      return;
    } catch (err: any) {

      throw err instanceof Error ? err : new Error(String(err));
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    const token = localStorage.getItem('token');
    if (!token || !isAuthenticated) return;
    
    try {
      console.log('🔄 Refreshing user data...');
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        }
      });
      
      const data = await res.json();
      console.log('📊 Profile response:', data);
      
      if (data.success && data.user) {
        const updatedUser = {
          id: data.user.user_id,
          email: data.user.email,
          fullName: data.user.full_name,
          xp: data.user.xp || 0,
          twoFactorEnabled: data.user.twoFactorEnabled
        };
        console.log('👤 Updated user object:', updatedUser);
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        loading,
        backendAvailable,
        login,
        register,
        logout,
        setUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
