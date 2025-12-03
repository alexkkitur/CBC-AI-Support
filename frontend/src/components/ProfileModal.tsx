import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, User as UserIcon, Lock, Check, X, Shield, Download, Monitor, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Simple2FA from "./Simple2FA";
import SimpleDataExport from "./SimpleDataExport";
import PrivacyControls from "./PrivacyControls";
import SessionManager from "./SessionManager";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onUpdateProfile: (fullName: string) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const ProfileModal = ({
  isOpen,
  onClose,
  user,
  onUpdateProfile,
  onChangePassword,
}: ProfileModalProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [show2FA, setShow2FA] = useState(false);
  const [showDataExport, setShowDataExport] = useState(false);
  const [showPrivacyControls, setShowPrivacyControls] = useState(false);
  const [showSessionManager, setShowSessionManager] = useState(false);

  const validatePassword = (password: string) => {
    return {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
  };

  const newPasswordValidation = validatePassword(passwordData.newPassword);
  const isNewPasswordValid = Object.values(newPasswordValidation).every(Boolean);
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      setProfileData({ fullName: user.fullName || "" });
    }
  }, [user]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onUpdateProfile(profileData.fullName);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
      onClose();
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update profile.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isNewPasswordValid) {
      toast({
        title: "Password requirements not met",
        description: "Please ensure your new password meets all requirements.",
        variant: "destructive",
      });
      return;
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure your passwords match.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await onChangePassword(passwordData.currentPassword, passwordData.newPassword);
      toast({
        title: "Password changed",
        description: "Your password has been changed successfully.",
      });
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      onClose();
    } catch (error: any) {
      toast({
        title: "Password change failed",
        description: error.message || "Failed to change password.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Profile Settings</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-4 py-4 border-b border-border">
          <Avatar className="w-16 h-16">
            <AvatarFallback className="bg-gradient-primary text-white text-xl">
              {user?.fullName?.charAt(0).toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-lg">{user?.fullName || "User"}</h3>
            <p className="text-sm text-muted-foreground">{user?.email || ""}</p>
          </div>
        </div>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="password">Password</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-6">
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={profileData.fullName}
                  onChange={(e) =>
                    setProfileData({ ...profileData, fullName: e.target.value })
                  }
                  placeholder="Your full name"
                  required
                  disabled={isLoading}
                />
              </div>
              <Button
                type="submit"
                className="w-full gap-2 gradient-primary text-white hover:opacity-90"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <UserIcon className="w-4 h-4" />
                    Update Profile
                  </>
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="password" className="mt-6 max-h-[400px] overflow-y-auto">
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, currentPassword: e.target.value })
                  }
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, newPassword: e.target.value })
                  }
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                  className={passwordData.newPassword ? (isNewPasswordValid ? 'border-green-500' : 'border-red-500') : ''}
                />
                {passwordData.newPassword && (
                  <div className="space-y-1 text-sm">
                    <div className={`flex items-center gap-2 ${newPasswordValidation.length ? 'text-green-600' : 'text-red-600'}`}>
                      {newPasswordValidation.length ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      At least 8 characters
                    </div>
                    <div className={`flex items-center gap-2 ${newPasswordValidation.uppercase ? 'text-green-600' : 'text-red-600'}`}>
                      {newPasswordValidation.uppercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      One uppercase letter
                    </div>
                    <div className={`flex items-center gap-2 ${newPasswordValidation.lowercase ? 'text-green-600' : 'text-red-600'}`}>
                      {newPasswordValidation.lowercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      One lowercase letter
                    </div>
                    <div className={`flex items-center gap-2 ${newPasswordValidation.number ? 'text-green-600' : 'text-red-600'}`}>
                      {newPasswordValidation.number ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      One number
                    </div>
                    <div className={`flex items-center gap-2 ${newPasswordValidation.special ? 'text-green-600' : 'text-red-600'}`}>
                      {newPasswordValidation.special ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      One special character
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                  }
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                />
              </div>
              <Button
                type="submit"
                className="w-full gap-2 gradient-primary text-white hover:opacity-90"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Changing...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    Change Password
                  </>
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <Button
                  variant="outline"
                  onClick={() => setShow2FA(true)}
                  className="flex items-center justify-between p-4 h-auto"
                >
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5" />
                    <div className="text-left">
                      <div className="font-medium">Two-Factor Authentication</div>
                      <div className="text-sm text-muted-foreground">
                        Add extra security to your account
                      </div>
                    </div>
                  </div>
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setShowDataExport(true)}
                  className="flex items-center justify-between p-4 h-auto"
                >
                  <div className="flex items-center gap-3">
                    <Download className="w-5 h-5" />
                    <div className="text-left">
                      <div className="font-medium">Export Data</div>
                      <div className="text-sm text-muted-foreground">
                        Download your personal data
                      </div>
                    </div>
                  </div>
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setShowPrivacyControls(true)}
                  className="flex items-center justify-between p-4 h-auto"
                >
                  <div className="flex items-center gap-3">
                    <Eye className="w-5 h-5" />
                    <div className="text-left">
                      <div className="font-medium">Privacy Controls</div>
                      <div className="text-sm text-muted-foreground">
                        Manage your privacy settings
                      </div>
                    </div>
                  </div>
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setShowSessionManager(true)}
                  className="flex items-center justify-between p-4 h-auto"
                >
                  <div className="flex items-center gap-3">
                    <Monitor className="w-5 h-5" />
                    <div className="text-left">
                      <div className="font-medium">Active Sessions</div>
                      <div className="text-sm text-muted-foreground">
                        Manage your active sessions
                      </div>
                    </div>
                  </div>
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Security Modals */}
        <Simple2FA
          isOpen={show2FA}
          onClose={() => setShow2FA(false)}
          user={user}
        />

        <SimpleDataExport
          isOpen={showDataExport}
          onClose={() => setShowDataExport(false)}
        />


      </DialogContent>
    </Dialog>
  );
};

export default ProfileModal;
