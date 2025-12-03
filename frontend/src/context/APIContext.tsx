import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface APIContextType {
  API_BASE_URL: string;
  backendStatus: 'healthy' | 'offline' | 'checking';
}

const APIContext = createContext<APIContextType | undefined>(undefined);

export const APIProvider = ({ children }: { children: ReactNode }) => {
  const [backendStatus, setBackendStatus] = useState<'healthy' | 'offline' | 'checking'>('checking');
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

  useEffect(() => {
    // Simulate backend health check
    const checkBackend = async () => {
      try {
        // In production, this would actually ping your backend
        // For demo purposes, we'll assume it's healthy
        setTimeout(() => {
          setBackendStatus('healthy');
        }, 1000);
      } catch (error) {
        setBackendStatus('offline');
      }
    };

    checkBackend();
  }, []);

  return (
    <APIContext.Provider
      value={{
        API_BASE_URL,
        backendStatus,
      }}
    >
      {children}
    </APIContext.Provider>
  );
};

export const useAPI = () => {
  const context = useContext(APIContext);
  if (context === undefined) {
    throw new Error('useAPI must be used within an APIProvider');
  }
  return context;
};
