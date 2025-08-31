import { Button } from "@/components/ui/button";
import { FileText, Code } from "lucide-react";
import type { Mode } from "@/pages/dashboard";

interface HeaderProps {
  currentMode: Mode;
  onModeChange: (mode: Mode) => void;
}

export function Header({ currentMode, onModeChange }: HeaderProps) {
  return (
    <header className="bg-card border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">IAM Platform Integration</h2>
          <p className="text-muted-foreground">Automate documentation and implementation across IAM platforms</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex bg-muted rounded-lg p-1">
            <Button
              variant={currentMode === 'documentation' ? "default" : "ghost"}
              size="sm"
              onClick={() => onModeChange('documentation')}
              className="rounded-md"
              data-testid="button-documentation-mode"
            >
              <FileText className="mr-2 h-4 w-4" />
              Documentation
            </Button>
            <Button
              variant={currentMode === 'implementation' ? "default" : "ghost"}
              size="sm"
              onClick={() => onModeChange('implementation')}
              className="rounded-md"
              data-testid="button-implementation-mode"
            >
              <Code className="mr-2 h-4 w-4" />
              Implementation
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm text-muted-foreground">Connected</span>
          </div>
        </div>
      </div>
    </header>
  );
}
