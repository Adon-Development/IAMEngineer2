import { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { DocumentationMode } from "@/components/modes/documentation-mode";
import { ImplementationMode } from "@/components/modes/implementation-mode";
import { LoadingOverlay } from "@/components/common/loading-overlay";

export type Mode = 'documentation' | 'implementation';

export default function Dashboard() {
  const [currentMode, setCurrentMode] = useState<Mode>('documentation');
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar currentMode={currentMode} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          currentMode={currentMode} 
          onModeChange={setCurrentMode}
        />
        
        <main className="flex-1 overflow-auto p-6">
          {currentMode === 'documentation' ? (
            <DocumentationMode 
              selectedPlatformId={selectedPlatformId}
              onPlatformSelect={setSelectedPlatformId}
              onLoadingChange={setIsLoading}
            />
          ) : (
            <ImplementationMode 
              selectedPlatformId={selectedPlatformId}
              onPlatformSelect={setSelectedPlatformId}
              onLoadingChange={setIsLoading}
            />
          )}
        </main>
      </div>

      <LoadingOverlay isVisible={isLoading} />
    </div>
  );
}
