import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PlatformSelector } from "@/components/common/platform-selector";
import { ApiEditor } from "@/components/common/api-editor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Server, Settings, Lock, Play, Save, Terminal } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface ImplementationModeProps {
  selectedPlatformId: string;
  onPlatformSelect: (platformId: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

export function ImplementationMode({ 
  selectedPlatformId, 
  onPlatformSelect, 
  onLoadingChange 
}: ImplementationModeProps) {
  const [selectedFeature, setSelectedFeature] = useState<string>('');
  const [credentials, setCredentials] = useState({
    tenantUrl: '',
    username: '',
    password: '',
    apiVersion: ''
  });
  const [apiPayload, setApiPayload] = useState<any>(null);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const { toast } = useToast();

  const { data: platform } = useQuery({
    queryKey: ['/api/platforms', selectedPlatformId],
    enabled: !!selectedPlatformId
  }) as { data: any };

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/credentials/test', {
        platformId: selectedPlatformId,
        ...credentials
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({ 
        title: data.success ? "Connection successful" : "Connection failed",
        description: data.message,
        variant: data.success ? "default" : "destructive"
      });
    },
    onError: (error) => {
      toast({ 
        title: "Connection test failed", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  const generateApiMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/generate/api-payloads', {
        platformId: selectedPlatformId,
        feature: selectedFeature,
        inputData: { scope: "Generate API payload for selected feature" },
        inputType: 'questionnaire'
      });
      return response.json();
    },
    onMutate: () => onLoadingChange(true),
    onSettled: () => onLoadingChange(false),
    onSuccess: (data) => {
      setApiPayload(data);
      toast({ title: "API payload generated" });
    },
    onError: (error) => {
      toast({ 
        title: "Generation failed", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  const executeApiMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/execute', {
        projectId: 'temp',
        platformId: selectedPlatformId,
        feature: selectedFeature,
        method: apiPayload.requests[0].method,
        endpoint: apiPayload.requests[0].endpoint,
        payload: apiPayload.requests[0].payload,
        credentials
      });
      return response.json();
    },
    onMutate: () => onLoadingChange(true),
    onSettled: () => onLoadingChange(false),
    onSuccess: (data) => {
      setExecutionResult(data);
      toast({ 
        title: data.result.success ? "API executed successfully" : "API execution failed",
        variant: data.result.success ? "default" : "destructive"
      });
    },
    onError: (error) => {
      toast({ 
        title: "Execution failed", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  return (
    <div className="space-y-6">
      <PlatformSelector 
        selectedPlatformId={selectedPlatformId}
        onPlatformSelect={onPlatformSelect}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Selection Display */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Server className="mr-2 h-5 w-5 text-primary" />
              Selected Platform: {platform?.displayName || 'None'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {platform ? (
              <div className="bg-background rounded-lg border border-border p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <i className={`${platform.iconClass} text-primary`}></i>
                  </div>
                  <div>
                    <h4 className="font-medium" data-testid="text-platform-name">{platform?.displayName}</h4>
                    <p className="text-sm text-muted-foreground" data-testid="text-platform-description">
                      {platform?.description}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">Please select a platform</p>
            )}
          </CardContent>
        </Card>

        {/* Feature Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="mr-2 h-5 w-5 text-primary" />
              Available Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            {platform?.features && (
              <div className="space-y-2">
                {(platform?.features as string[])?.map((feature, index) => (
                  <Button
                    key={index}
                    variant={selectedFeature === feature ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => setSelectedFeature(feature)}
                    data-testid={`button-feature-${feature.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {feature}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Credentials Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Lock className="mr-2 h-5 w-5 text-primary" />
            Platform Credentials
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="tenantUrl">Tenant URL</Label>
              <Input
                id="tenantUrl"
                type="url"
                placeholder="https://your-tenant.example.com"
                value={credentials.tenantUrl}
                onChange={(e) => setCredentials(prev => ({ ...prev, tenantUrl: e.target.value }))}
                data-testid="input-tenant-url"
              />
            </div>
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="admin@company.com"
                value={credentials.username}
                onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                data-testid="input-username"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={credentials.password}
                onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                data-testid="input-password"
              />
            </div>
            <div>
              <Label htmlFor="apiVersion">API Version</Label>
              <Select onValueChange={(value) => setCredentials(prev => ({ ...prev, apiVersion: value }))}>
                <SelectTrigger data-testid="select-api-version">
                  <SelectValue placeholder="Select version..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="v5">v5</SelectItem>
                  <SelectItem value="v23">v23</SelectItem>
                  <SelectItem value="v24">v24</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 flex space-x-2">
            <Button 
              onClick={() => testConnectionMutation.mutate()}
              disabled={testConnectionMutation.isPending}
              data-testid="button-test-connection"
            >
              Test Connection
            </Button>
            <Button variant="secondary" data-testid="button-save-credentials">
              Save Credentials
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Generate API Button */}
      {selectedFeature && (
        <Card>
          <CardContent className="pt-6">
            <Button 
              onClick={() => generateApiMutation.mutate()}
              disabled={generateApiMutation.isPending || !selectedPlatformId}
              className="w-full"
              data-testid="button-generate-api"
            >
              Generate API Request for {selectedFeature}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* API Editor */}
      {apiPayload && (
        <ApiEditor 
          payload={apiPayload}
          onPayloadChange={setApiPayload}
          onExecute={() => executeApiMutation.mutate()}
          isExecuting={executeApiMutation.isPending}
        />
      )}

      {/* Execution Results */}
      {executionResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Terminal className="mr-2 h-5 w-5 text-primary" />
              Execution Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-background rounded-lg border border-border overflow-hidden">
              <div className="bg-muted px-4 py-2 border-b border-border flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${executionResult.result.success ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-sm font-medium" data-testid="text-execution-status">
                    {executionResult.result.success ? 'Success' : 'Failed'} - {executionResult.result.status}
                  </span>
                  <span className="text-xs text-muted-foreground" data-testid="text-execution-time">
                    {new Date().toLocaleString()}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground" data-testid="text-response-time">
                  Response time: {executionResult.execution.executionTime}
                </span>
              </div>
              <div className="p-4">
                <pre className="text-sm overflow-x-auto" data-testid="text-api-response">
                  <code>{JSON.stringify(executionResult.result.data, null, 2)}</code>
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
