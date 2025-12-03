import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SimpleDataExportProps {
  isOpen: boolean;
  onClose: () => void;
}

const SimpleDataExport = ({ isOpen, onClose }: SimpleDataExportProps) => {
  const [selectedData, setSelectedData] = useState<string[]>(['profile']);
  const [format, setFormat] = useState("json");
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const dataTypes = [
    { id: "profile", label: "Profile Information" },
    { id: "conversations", label: "Chat Conversations" },
    { id: "assignments", label: "Assignments" },
    { id: "analytics", label: "Analytics" },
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
    try {
      const API_BASE_URL = 'http://localhost:5000';
      const response = await fetch(`${API_BASE_URL}/api/security/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ dataTypes: selectedData, format }),
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user_data_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export completed",
        description: "Your data has been exported successfully.",
      });
      
      onClose();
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
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Export Your Data</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h4 className="font-medium mb-3">Select data to export:</h4>
            {dataTypes.map((dataType) => (
              <div key={dataType.id} className="flex items-center space-x-3 mb-2">
                <Checkbox
                  id={dataType.id}
                  checked={selectedData.includes(dataType.id)}
                  onCheckedChange={(checked) => 
                    handleDataTypeChange(dataType.id, checked as boolean)
                  }
                  disabled={isExporting}
                />
                <label htmlFor={dataType.id} className="text-sm cursor-pointer">
                  {dataType.label}
                </label>
              </div>
            ))}
          </div>

          <div>
            <h4 className="font-medium mb-3">Format:</h4>
            <div className="space-y-2">
              {['json', 'csv', 'pdf'].map((formatOption) => (
                <div key={formatOption} className="flex items-center space-x-3">
                  <input
                    type="radio"
                    id={formatOption}
                    name="format"
                    value={formatOption}
                    checked={format === formatOption}
                    onChange={(e) => setFormat(e.target.value)}
                    disabled={isExporting}
                  />
                  <label htmlFor={formatOption} className="text-sm cursor-pointer">
                    {formatOption.toUpperCase()}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleExport}
              disabled={isExporting || selectedData.length === 0}
              className="flex-1"
            >
              <Download className="w-4 h-4 mr-2" />
              {isExporting ? "Exporting..." : "Export Data"}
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

export default SimpleDataExport;