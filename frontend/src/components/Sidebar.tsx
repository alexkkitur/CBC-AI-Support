import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Upload, MessageSquare, BarChart3, BookOpen, X, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onClose: () => void;
  history: Array<{id: string; type: string; question?: string; title?: string; timestamp?: Date; createdAt?: Date}>;
  onSelectHistory: (item: {id: string; type: string; question?: string; title?: string; timestamp?: Date; createdAt?: Date}) => void;
  onDeleteHistory: (id: string, type: string) => void;
  onNewChat: () => void;
  activeChatId: string | null;
}

const Sidebar = ({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  history,
  onSelectHistory,
  onDeleteHistory,
  onNewChat,
  activeChatId
}: SidebarProps) => {
  const tabs = [
    { id: "upload", label: "Upload", icon: Upload },
    { id: "chat", label: "Chat", icon: MessageSquare },
    { id: "practice", label: "Practice", icon: BookOpen },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 h-screen w-72 sm:w-80 bg-card border-r border-border/40 z-50 transition-transform duration-300",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-3 sm:p-4 border-b border-border/40 flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-semibold">Navigation</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="lg:hidden h-8 w-8 sm:h-10 sm:w-10"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
          </div>

          {/* Tabs */}
          <div className="p-3 sm:p-4 space-y-1.5 sm:space-y-2">
            {tabs.map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? "default" : "ghost"}
                className={cn(
                  "w-full justify-start gap-2 sm:gap-3 h-9 sm:h-10 text-sm sm:text-base",
                  activeTab === tab.id && "gradient-primary text-white"
                )}
                onClick={() => {
                  onTabChange(tab.id);
                  if (window.innerWidth < 1024) onClose();
                }}
              >
                <tab.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                {tab.label}
              </Button>
            ))}
          </div>

          {/* History Section */}
          {(activeTab === "chat" || activeTab === "practice") && (
            <>
              <div className="px-3 sm:px-4 py-2 border-t border-border/40">
                <Button
                  variant="outline"
                  className="w-full gap-2 h-9 sm:h-10 text-sm sm:text-base"
                  onClick={onNewChat}
                >
                  <Plus className="w-4 h-4" />
                  New Chat
                </Button>
              </div>

              <ScrollArea className="flex-1 px-3 sm:px-4">
                <div className="space-y-1.5 sm:space-y-2 py-3 sm:py-4">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium px-2">
                    {activeTab === "chat" ? "Recent Chats" : "Practice History"}
                  </p>
                  {history.length === 0 ? (
                    <p className="text-xs sm:text-sm text-muted-foreground px-2 py-6 sm:py-8 text-center">
                      {activeTab === "chat" ? "No chat history yet" : "No practice sessions yet"}
                    </p>
                  ) : (
                    history
                      .filter(item => activeTab === "chat" ? item.type === "chat" : item.type === "practice")
                      .map((item) => (
                      <div key={item.id} className="relative">
                        <Card
                          className={cn(
                            "p-2.5 sm:p-3 hover:bg-accent/50 transition-colors",
                            activeChatId === item.id && "bg-accent border-primary"
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <div className="flex-1 min-w-0" onClick={() => {
                              onSelectHistory(item);
                              if (window.innerWidth < 1024) onClose();
                            }}>
                              <p className="text-xs sm:text-sm font-medium truncate">
                                {item.question || item.title || "Untitled"}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                                {new Date(item.timestamp || item.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <button
                              className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 flex-shrink-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm('Delete this chat?')) {
                                  onDeleteHistory(item.id, item.type);
                                }
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </Card>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
