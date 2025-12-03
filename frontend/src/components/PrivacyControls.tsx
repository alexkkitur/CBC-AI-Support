import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Shield, Eye, BarChart3, Mail, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PrivacySettings {
  dataCollection: boolean;
  analytics: boolean;
  emailNotifications: boolean;
  profileVisibility: boolean;
  conversationHistory: boolean;
}

interface PrivacyControlsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: PrivacySettings;
  onUpdateSettings: (settings: PrivacySettings) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

const PrivacyControls = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onDeleteAccount
}: PrivacyControlsProps) => {
  const [localSettings, setLocalSettings] = useState<PrivacySettings>(settings);
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSettingChange = (key: keyof PrivacySettings, value: boolean) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await onUpdateSettings(localSettings);
      toast({
        title: "Privacy settings updated",
        description: "Your privacy preferences have been saved.",
      });
      onClose();
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update privacy settings.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await onDeleteAccount();
      toast({
        title: "Account deleted",
        description: "Your account has been permanently deleted.",
      });
    } catch (error: any) {
      toast({
        title: "Deletion failed",
        description: error.message || "Failed to delete account.",
        variant: "destructive",
      });
    }
  };

  const privacyOptions = [
    {
      key: "dataCollection" as keyof PrivacySettings,
      title: "Data Collection",
      description: "Allow collection of usage data to improve the service",
      icon: BarChart3,
    },
    {
      key: "analytics" as keyof PrivacySettings,
      title: "Analytics Tracking",
      description: "Enable analytics to track your learning progress",
      icon: Eye,
    },
    {
      key: "emailNotifications" as keyof PrivacySettings,
      title: "Email Notifications",
      description: "Receive email notifications about your account",
      icon: Mail,
    },
    {
      key: "profileVisibility" as keyof PrivacySettings,
      title: "Profile Visibility",
      description: "Make your profile visible to other users",
      icon: Shield,
    },
    {
      key: "conversationHistory" as keyof PrivacySettings,
      title: "Conversation History",
      description: "Save your chat conversations for future reference",
      icon: Eye,
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Privacy Controls
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Alert>
            <AlertDescription>
              Control how your data is used and stored. Changes take effect immediately.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            {privacyOptions.map((option) => {
              const Icon = option.icon;
              return (
                <div key={option.key} className="flex items-start justify-between space-x-4 p-4 border rounded-lg">
                  <div className="flex items-start space-x-3 flex-1">
                    <Icon className="w-5 h-5 mt-0.5 text-muted-foreground" />
                    <div className="space-y-1">
                      <h4 className="font-medium">{option.title}</h4>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={localSettings[option.key]}
                    onCheckedChange={(checked) => handleSettingChange(option.key, checked)}
                    disabled={isLoading}
                  />
                </div>
              );
            })}
          </div>

          <Separator />

          <div className="space-y-4">
            <h4 className="font-medium text-destructive">Danger Zone</h4>
            <div className="p-4 border border-destructive/20 rounded-lg bg-destructive/5">
              <div className="flex items-start justify-between space-x-4">
                <div className="space-y-1">
                  <h4 className="font-medium">Delete Account</h4>
                  <p className="text-sm text-muted-foreground">
                    Permanently delete your account and all associated data. This action cannot be undone.
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isLoading}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isLoading} className="flex-1">
              Save Changes
            </Button>
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Account</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  This action is permanent and cannot be undone. All your data will be deleted.
                </AlertDescription>
              </Alert>
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  className="flex-1"
                >
                  Yes, Delete My Account
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
};

export default PrivacyControls;