import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Menu, LogOut, User, Bot, Star, Sun, Moon } from "lucide-react";
import { useState, useEffect } from "react";

interface HeaderProps {
  user: any;
  backendStatus: string;
  onToggleSidebar: () => void;
  onShowProfileModal: () => void;
  onLogout: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  // Security features
  twoFactorEnabled?: boolean;
  onEnable2FA?: (code: string) => Promise<void>;
  onDisable2FA?: (code: string) => Promise<void>;
  qrCode?: string;
  backupCodes?: string[];
  onExportData?: (dataTypes: string[], format: string) => Promise<void>;
  privacySettings?: any;
  onUpdatePrivacySettings?: (settings: any) => Promise<void>;
  onDeleteAccount?: () => Promise<void>;
  sessions?: any[];
  onTerminateSession?: (sessionId: string) => Promise<void>;
  onTerminateAllSessions?: () => Promise<void>;
}

const Header = ({ 
  user, 
  backendStatus, 
  onToggleSidebar, 
  onShowProfileModal, 
  onLogout,
  theme: propTheme,
  onToggleTheme,
  twoFactorEnabled,
  onEnable2FA,
  onDisable2FA,
  qrCode,
  backupCodes,
  onExportData,
  privacySettings,
  onUpdatePrivacySettings,
  onDeleteAccount,
  sessions,
  onTerminateSession,
  onTerminateAllSessions
}: HeaderProps) => {
  const [internalTheme, setInternalTheme] = useState<'light' | 'dark'>('dark');
  const theme = propTheme || internalTheme;
  
  const handleToggleTheme = () => {
    if (onToggleTheme) {
      onToggleTheme();
    } else {
      const newTheme = theme === 'dark' ? 'light' : 'dark';
      setInternalTheme(newTheme);
      document.documentElement.classList.toggle('dark', newTheme === 'dark');
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const getStatusColor = (status: string) => {
    const colors = {
      healthy: "bg-green-500",
      offline: "bg-red-500",
      checking: "bg-yellow-500"
    };
    return colors[status as keyof typeof colors] || "bg-gray-500";
  };

  const getStatusIcon = (status: string) => {
    const icons = {
      healthy: "✓",
      offline: "✕",
      checking: "◷"
    };
    return icons[status as keyof typeof icons] || "•";
  };

  return (
    <header className={`sticky top-0 z-[60] border-b border-border/40 backdrop-blur-xl shadow-lg ${
      theme === 'dark' ? 'bg-slate-900/95' : 'bg-white/95'
    }`}>
      <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleSidebar}
              className="lg:hidden h-8 w-8 sm:h-10 sm:w-10"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
            
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-primary flex items-center justify-center">
                <Bot className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
              <span className="text-lg sm:text-xl font-bold bg-gradient-primary bg-clip-text text-transparent hidden xs:block">
                CBC AI
              </span>
              <span className="text-lg sm:text-xl font-bold bg-gradient-primary bg-clip-text text-transparent hidden sm:block">
                Support
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <Badge variant="outline" className="gap-1 sm:gap-1.5 bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs sm:text-sm px-1.5 sm:px-2">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              <span className="hidden xs:inline">{user?.xp || 0}</span>
              <span className="xs:hidden">{user?.xp || 0}</span>
            </Badge>
            
            <Badge variant="outline" className={`gap-1 sm:gap-1.5 ${getStatusColor(backendStatus)} text-white text-xs sm:text-sm px-1.5 sm:px-2 hidden xs:flex`}>
              <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-white animate-pulse" />
              <span className="hidden sm:inline">{backendStatus}</span>
            </Badge>

            <Button
              variant="outline"
              size="icon"
              onClick={handleToggleTheme}
              className="h-8 w-8 sm:h-10 sm:w-10"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() => onShowProfileModal && onShowProfileModal()}
              className="rounded-full bg-blue-50 border-blue-200 hover:bg-blue-100 h-8 w-8 sm:h-10 sm:w-10"
            >
              <Avatar className="w-6 h-6 sm:w-8 sm:h-8">
                <AvatarFallback className="bg-blue-600 text-white text-xs sm:text-sm">
                  {user?.fullName?.charAt(0).toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={onLogout}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 h-8 w-8 sm:h-10 sm:w-10 hidden xs:flex"
            >
              <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
