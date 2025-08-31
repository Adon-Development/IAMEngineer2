import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Server } from "lucide-react";

interface PlatformSelectorProps {
  selectedPlatformId: string;
  onPlatformSelect: (platformId: string) => void;
}

export function PlatformSelector({ selectedPlatformId, onPlatformSelect }: PlatformSelectorProps) {
  const { data: platforms = [] } = useQuery({
    queryKey: ['/api/platforms']
  }) as { data: any[] };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Server className="mr-2 h-5 w-5 text-primary" />
          Select IAM Platform
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-5 gap-4">
          {platforms.map((platform: any) => (
            <Button
              key={platform.id}
              variant={selectedPlatformId === platform.id ? "default" : "outline"}
              className="h-auto p-4 flex flex-col items-center space-y-2 hover:border-primary transition-all"
              onClick={() => onPlatformSelect(platform.id)}
              data-testid={`button-platform-${platform.name}`}
            >
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                selectedPlatformId === platform.id ? 'bg-primary/10' : 'bg-muted'
              }`}>
                <i className={`${platform.iconClass} text-primary text-lg`}></i>
              </div>
              <div className="text-center">
                <h4 className="font-medium text-sm" data-testid={`text-platform-name-${platform.name}`}>
                  {platform.displayName}
                </h4>
                <p className="text-xs text-muted-foreground" data-testid={`text-platform-desc-${platform.name}`}>
                  {platform.description}
                </p>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
