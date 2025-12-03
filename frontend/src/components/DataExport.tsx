import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Download, FileText, MessageSquare, BarChart3, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DataExportProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (dataTypes: string[], format: string) => Promise<void>;
}

const DataExport = ({ isOpen, onClose, onExport }: DataExportProps) => {
  const [selectedData, setSelectedData] = useState<string[]>([]);
  const [format, setFormat] = useState("json");
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const dataTypes = [
    { id: "profile", label: "Profile Information", icon: User },
    { id: "conversations", label: "Chat Conversations", icon: MessageSquare },
    { id: "assignments", label: "Assignments & Submissions", icon: FileText },
    { id: "analytics", label: "Learning Analytics", icon: BarChart3 },
  ];

  const formats = [
    { id: "json", label: "JSON", description: "Machine-readable format" },
    { id: "csv", label: "CSV", description: "Spreadsheet format" },
    { id: "pdf", label: "PDF", description: "Human-readable format" },
  ];

  const handleDataTypeChange = (dataType: string, checked: boolean) => {
    setSelectedData(prev => 
      checked 
        ? [...prev, dataType]
        : prev.filter(type => type !== dataType)
    );
  };

  const handleExport = async () => {
    if (selectedData.length === 0) {
      toast({
        title: "No data selected",
        description: "Please select at least one data type to export.",
        variant: "destructive",
      });
      return;
    }

    setIsExporting(true);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      await onExport(selectedData, format);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      toast({
        title: "Export completed",
        description: "Your data has been exported successfully.",
      });
      
      setTimeout(() => {
        onClose();
        setProgress(0);
        setSelectedData([]);
      }, 1000);
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error.message || "Failed to export data.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Your Data
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Alert>
            <AlertDescription>
              Export your personal data in compliance with privacy regulations. 
              This may take a few minutes depending on the amount of data.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <h4 className="font-medium">Select data to export:</h4>
            {dataTypes.map((dataType) => {
              const Icon = dataType.icon;
              return (
                <div key={dataType.id} className="flex items-center space-x-3">
                  <Checkbox
                    id={dataType.id}
                    checked={selectedData.includes(dataType.id)}
                    onCheckedChange={(checked) => 
                      handleDataTypeChange(dataType.id, checked as boolean)
                    }
                    disabled={isExporting}
                  />
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <label htmlFor={dataType.id} className="text-sm cursor-pointer">
                      {dataType.label}
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">Export format:</h4>
            <div className="grid grid-cols-1 gap-2">
              {formats.map((formatOption) => (
                <div key={formatOption.id} className="flex items-center space-x-3">
                  <input
                    type="radio"
                    id={formatOption.id}
                    name="format"
                    value={formatOption.id}
                    checked={format === formatOption.id}
                    onChange={(e) => setFormat(e.target.value)}
                    disabled={isExporting}
                    className="w-4 h-4"
                  />
                  <div>
                    <label htmlFor={formatOption.id} className="text-sm font-medium cursor-pointer">
                      {formatOption.label}
                    </label>
                    <p className="text-xs text-muted-foreground">{formatOption.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isExporting && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Exporting data...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleExport}
              disabled={isExporting || selectedData.length === 0}
              className="flex-1"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export Data
                </>
              )}
            </Button>
            <Button variant="outline" onClick={onClose} disabled={isExporting}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DataExport;