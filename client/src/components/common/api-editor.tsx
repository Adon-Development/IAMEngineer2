import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Code, Play, Save, Copy, Edit } from "lucide-react";

interface ApiEditorProps {
  payload: any;
  onPayloadChange: (payload: any) => void;
  onExecute: () => void;
  isExecuting: boolean;
}

export function ApiEditor({ payload, onPayloadChange, onExecute, isExecuting }: ApiEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedJson, setEditedJson] = useState('');

  if (!payload?.requests?.[0]) return null;

  const request = payload.requests[0];

  const handleEdit = () => {
    setEditedJson(JSON.stringify(request.payload, null, 2));
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    try {
      const parsedPayload = JSON.parse(editedJson);
      const updatedPayload = {
        ...payload,
        requests: [{ ...request, payload: parsedPayload }]
      };
      onPayloadChange(updatedPayload);
      setIsEditing(false);
    } catch (error) {
      // Invalid JSON, don't save
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(request.payload, null, 2));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Code className="mr-2 h-5 w-5 text-primary" />
            Generated API Request
          </CardTitle>
          <div className="flex space-x-2">
            <Badge variant="secondary" className="text-xs">
              AI Generated
            </Badge>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleEdit}
              data-testid="button-edit-api"
            >
              <Edit className="mr-1 h-3 w-3" />
              Edit
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="bg-background rounded-lg border border-border overflow-hidden">
          <div className="bg-muted px-4 py-2 border-b border-border flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Badge 
                variant={request.method === 'POST' ? 'default' : 'secondary'}
                className="text-xs"
                data-testid="badge-http-method"
              >
                {request.method}
              </Badge>
              <span className="text-sm font-mono" data-testid="text-api-endpoint">
                {request.endpoint}
              </span>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleCopy}
              data-testid="button-copy-api"
            >
              <Copy className="mr-1 h-3 w-3" />
              Copy
            </Button>
          </div>
          <div className="p-4">
            {isEditing ? (
              <div className="space-y-2">
                <Textarea
                  value={editedJson}
                  onChange={(e) => setEditedJson(e.target.value)}
                  className="font-mono text-sm min-h-48"
                  data-testid="textarea-api-editor"
                />
                <div className="flex space-x-2">
                  <Button size="sm" onClick={handleSaveEdit} data-testid="button-save-edit">
                    Save
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => setIsEditing(false)}
                    data-testid="button-cancel-edit"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <pre className="text-sm overflow-x-auto" data-testid="text-api-payload">
                <code>{JSON.stringify(request.payload, null, 2)}</code>
              </pre>
            )}
          </div>
        </div>
        
        <div className="mt-4 flex space-x-2">
          <Button 
            onClick={onExecute}
            disabled={isExecuting}
            data-testid="button-execute-api"
          >
            <Play className="mr-2 h-4 w-4" />
            Execute API
          </Button>
          <Button variant="secondary" data-testid="button-save-template">
            <Save className="mr-2 h-4 w-4" />
            Save Template
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
