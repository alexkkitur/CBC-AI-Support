import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RetryButton } from "@/components/ui/retry-button";
import { Upload, FileText, Image as ImageIcon, X, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UploadCardProps {
  uploadedFile: File | null;
  setUploadedFile: (file: File | null) => void;
  isLoading: boolean;
  onUploadAndExtract: () => void;
  uploadError?: string | null;
  onRetry?: () => void;
}

const UploadCard = ({
  uploadedFile,
  setUploadedFile,
  isLoading,
  onUploadAndExtract,
  uploadError,
  onRetry
}: UploadCardProps) => {
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const validateAndSetFile = (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    const maxSize = 2 * 1024 * 1024; // 2MB

    if (!validTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image (JPG, PNG) or PDF file.",
        variant: "destructive"
      });
      return;
    }

    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 2MB.",
        variant: "destructive"
      });
      return;
    }

    setUploadedFile(file);
  };

  // create preview URL for images
  useEffect(() => {
    if (uploadedFile && uploadedFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(uploadedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
  }, [uploadedFile]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const getFileIcon = () => {
    if (!uploadedFile) return null;
    return uploadedFile.type.includes('pdf') ? FileText : ImageIcon;
  };

  const FileIcon = getFileIcon();

  return (
    <div className="max-w-3xl mx-auto animate-slide-up">
      <Card className="glass-card p-4 sm:p-6 lg:p-8">
        <div className="space-y-4 sm:space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold mb-2">Upload Your Assignment</h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Upload an image or PDF of your homework to get started
            </p>
          </div>

          {/* Upload Area */}
          <div
            className={`relative border-2 border-dashed rounded-xl transition-colors ${
              dragActive
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Label
              htmlFor="file-upload"
              className="flex flex-col items-center justify-center py-8 sm:py-12 cursor-pointer"
            >
              {uploadedFile ? (
                <div className="text-center space-y-3">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto rounded-lg sm:rounded-xl bg-gradient-primary flex items-center justify-center">
                    {FileIcon && <FileIcon className="w-6 h-6 sm:w-8 sm:h-8 text-white" />}
                  </div>
                  <div>
                    <p className="font-medium text-sm sm:text-base truncate max-w-[200px] sm:max-w-none">{uploadedFile.name}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                      {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  {previewUrl && (
                    <div className="mt-3">
                      <img src={previewUrl} alt="preview" className="mx-auto max-h-32 sm:max-h-48 rounded-md" />
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      setUploadedFile(null);
                    }}
                    className="gap-2"
                  >
                    <X className="w-4 h-4" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="text-center space-y-3">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto rounded-lg sm:rounded-xl bg-gradient-primary flex items-center justify-center">
                    <Upload className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-sm sm:text-base">Click to upload or drag and drop</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                      PNG, JPG or PDF (max. 2MB)
                    </p>
                  </div>
                </div>
              )}
            </Label>
            <Input
              id="file-upload"
              type="file"
              className="hidden"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              disabled={isLoading}
            />
              {/** Show upload error and retry */}
              {uploadError && (
                <div className="p-4 mt-4 border rounded-lg bg-destructive/10 border-destructive/20 text-destructive">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium mb-1">Upload Failed</p>
                      <p className="text-sm opacity-90">{uploadError}</p>
                      <div className="mt-3">
                        <RetryButton 
                          onRetry={onRetry || onUploadAndExtract}
                          loading={isLoading}
                          text="Try Again"
                          className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
          </div>

          {/* Submit Button */}
          <Button
            className="w-full gap-2 gradient-primary text-white hover:opacity-90 h-10 sm:h-12 text-sm sm:text-base"
            disabled={!uploadedFile || isLoading}
            onClick={onUploadAndExtract}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Extract Questions
              </>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default UploadCard;
