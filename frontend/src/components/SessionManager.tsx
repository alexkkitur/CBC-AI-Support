import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Monitor, Smartphone, Tablet, MapPin, Clock, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Session {
  id: string;
  deviceType: "desktop" | "mobile" | "tablet";
  browser: string;
  location: string;
  ipAddress: string;
  lastActive: string;
  isCurrent: boolean;
}

interface SessionManagerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: Session[];
  onTerminateSession: (sessionId: string) => Promise<void>;
  onTerminateAllSessions: () => Promise<void>;
}

const SessionManager = ({
  isOpen,
  onClose,
  sessions,
  onTerminateSession,
  onTerminateAllSessions
}: SessionManagerProps) => {
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case "mobile":
        return Smartphone;
      case "tablet":
        return Tablet;
      default:
        return Monitor;
    }
  };

  const formatLastActive = (lastActive: string) => {
    const date = new Date(lastActive);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const handleTerminateSession = async (sessionId: string) => {
    setIsLoading(sessionId);
    try {
      await onTerminateSession(sessionId);
      toast({
        title: "Session terminated",
        description: "The session has been terminated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Termination failed",
        description: error.message || "Failed to terminate session.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(null);
    }
  };

  const handleTerminateAllSessions = async () => {
    setIsLoading("all");
    try {
      await onTerminateAllSessions();
      toast({
        title: "All sessions terminated",
        description: "All other sessions have been terminated.",
      });
      onClose();
    } catch (error: any) {
      toast({
        title: "Termination failed",
        description: error.message || "Failed to terminate sessions.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(null);
    }
  };

  const activeSessions = sessions.filter(s => !s.isCurrent);
  const currentSession = sessions.find(s => s.isCurrent);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Monitor className="w-5 h-5" />
            Active Sessions
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Alert>
            <AlertDescription>
              Manage your active sessions across different devices. Terminate suspicious sessions immediately.
            </AlertDescription>
          </Alert>

          {/* Current Session */}
          {currentSession && (
            <div className="space-y-4">
              <h4 className="font-medium">Current Session</h4>
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    {(() => {
                      const Icon = getDeviceIcon(currentSession.deviceType);
                      return <Icon className="w-5 h-5 mt-0.5" />;
                    })()}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{currentSession.browser}</span>
                        <Badge variant="secondary">Current</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {currentSession.location}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatLastActive(currentSession.lastActive)}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        IP: {currentSession.ipAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Other Sessions */}
          {activeSessions.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Other Sessions ({activeSessions.length})</h4>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleTerminateAllSessions}
                    disabled={isLoading !== null}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Terminate All
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {activeSessions.map((session) => {
                    const Icon = getDeviceIcon(session.deviceType);
                    return (
                      <div key={session.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3">
                            <Icon className="w-5 h-5 mt-0.5" />
                            <div className="space-y-2">
                              <div className="font-medium">{session.browser}</div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {session.location}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatLastActive(session.lastActive)}
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                IP: {session.ipAddress}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleTerminateSession(session.id)}
                            disabled={isLoading === session.id}
                          >
                            <LogOut className="w-4 h-4 mr-2" />
                            Terminate
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeSessions.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Monitor className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No other active sessions found.</p>
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SessionManager;