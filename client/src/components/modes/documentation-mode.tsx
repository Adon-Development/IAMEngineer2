import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PlatformSelector } from "@/components/common/platform-selector";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileText, Download, FileDown } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface DocumentationModeProps {
  selectedPlatformId: string;
  onPlatformSelect: (platformId: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

export function DocumentationMode({ 
  selectedPlatformId, 
  onPlatformSelect, 
  onLoadingChange 
}: DocumentationModeProps) {
  const [inputType, setInputType] = useState<'questionnaire' | 'transcript'>('questionnaire');
  const [questionnaire, setQuestionnaire] = useState({
    scope: "",
    stakeholders: "",
    timeline: ""
  });
  const [generatedDoc, setGeneratedDoc] = useState<any>(null);
  const { toast } = useToast();

  const generateDocMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/generate/documentation', data);
      return response.json();
    },
    onMutate: () => onLoadingChange(true),
    onSettled: () => onLoadingChange(false),
    onSuccess: (data) => {
      setGeneratedDoc(data);
      toast({ title: "Documentation generated successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Generation failed", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  const exportMutation = useMutation({
    mutationFn: async ({ format }: { format: 'pdf' | 'docx' }) => {
      const response = await apiRequest('POST', `/api/export/${format}`, {
        content: generatedDoc,
        filename: `iam-architecture-${Date.now()}`
      });
      return response.blob();
    },
    onSuccess: (blob, { format }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iam-architecture-${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: `Document exported as ${format.toUpperCase()}` });
    }
  });

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    
    try {
      onLoadingChange(true);
      const response = await fetch(`/api/projects/temp/upload`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      const uploadedFile = await response.json();
      setInputType('transcript');
      
      // Generate documentation from uploaded file
      generateDocMutation.mutate({
        platformId: selectedPlatformId,
        inputData: { content: uploadedFile.content },
        inputType: 'transcript'
      });
    } catch (error: any) {
      toast({ 
        title: "Upload failed", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      onLoadingChange(false);
    }
  };

  const handleQuestionnaireSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatformId) {
      toast({ 
        title: "Please select a platform", 
        variant: "destructive" 
      });
      return;
    }

    generateDocMutation.mutate({
      platformId: selectedPlatformId,
      inputData: questionnaire,
      inputType: 'questionnaire'
    });
  };

  return (
    <div className="space-y-6">
      <PlatformSelector 
        selectedPlatformId={selectedPlatformId}
        onPlatformSelect={onPlatformSelect}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Upload className="mr-2 h-5 w-5 text-primary" />
              Upload Meeting Transcript
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-muted rounded-lg flex items-center justify-center">
                <FileText className="text-primary text-lg h-6 w-6" />
              </div>
              <p className="text-muted-foreground mb-2">Drop your transcript file here or click to browse</p>
              <p className="text-xs text-muted-foreground">Supports TXT, JSON, PDF files up to 10MB</p>
              <input 
                type="file" 
                className="hidden" 
                accept=".txt,.json,.pdf"
                onChange={handleFileUpload}
                id="file-upload"
                data-testid="input-file-upload"
              />
              <Button 
                className="mt-4" 
                onClick={() => document.getElementById('file-upload')?.click()}
                data-testid="button-choose-file"
              >
                Choose File
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Questionnaire */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5 text-primary" />
              Quick Questionnaire
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuestionnaireSubmit} className="space-y-4">
              <div>
                <Label htmlFor="scope">Project Scope</Label>
                <Textarea
                  id="scope"
                  placeholder="Describe the IAM implementation requirements..."
                  value={questionnaire.scope}
                  onChange={(e) => setQuestionnaire(prev => ({ ...prev, scope: e.target.value }))}
                  rows={3}
                  data-testid="textarea-project-scope"
                />
              </div>
              <div>
                <Label htmlFor="stakeholders">Key Stakeholders</Label>
                <Input
                  id="stakeholders"
                  placeholder="IT Security, HR, Compliance..."
                  value={questionnaire.stakeholders}
                  onChange={(e) => setQuestionnaire(prev => ({ ...prev, stakeholders: e.target.value }))}
                  data-testid="input-stakeholders"
                />
              </div>
              <div>
                <Label htmlFor="timeline">Timeline</Label>
                <Select onValueChange={(value) => setQuestionnaire(prev => ({ ...prev, timeline: value }))}>
                  <SelectTrigger data-testid="select-timeline">
                    <SelectValue placeholder="Select timeline..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3-6-months">3-6 months</SelectItem>
                    <SelectItem value="6-12-months">6-12 months</SelectItem>
                    <SelectItem value="12+-months">12+ months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                className="w-full"
                disabled={generateDocMutation.isPending || !selectedPlatformId}
                data-testid="button-generate-documentation"
              >
                Generate Documentation
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Generated Document Preview */}
      {generatedDoc && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5 text-primary" />
                Architecture Design Document
              </CardTitle>
              <div className="flex space-x-2">
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => exportMutation.mutate({ format: 'pdf' })}
                  disabled={exportMutation.isPending}
                  data-testid="button-export-pdf"
                >
                  <Download className="mr-2 h-4 w-4" />
                  PDF
                </Button>
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => exportMutation.mutate({ format: 'docx' })}
                  disabled={exportMutation.isPending}
                  data-testid="button-export-docx"
                >
                  <FileDown className="mr-2 h-4 w-4" />
                  DOCX
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-background rounded-lg border border-border p-6 max-h-96 overflow-y-auto">
              <div className="prose prose-sm max-w-none">
                <h1 className="text-xl font-bold mb-4" data-testid="text-document-title">
                  {generatedDoc.title}
                </h1>
                
                {generatedDoc.executiveSummary && (
                  <>
                    <h2 className="text-lg font-semibold mt-6 mb-3">Executive Summary</h2>
                    <p className="text-muted-foreground mb-4" data-testid="text-executive-summary">
                      {generatedDoc.executiveSummary}
                    </p>
                  </>
                )}
                
                {generatedDoc.technicalArchitecture && (
                  <>
                    <h2 className="text-lg font-semibold mt-6 mb-3">Technical Architecture</h2>
                    <p className="text-muted-foreground mb-2">{generatedDoc.technicalArchitecture.overview}</p>
                    {generatedDoc.technicalArchitecture.components && (
                      <ul className="text-muted-foreground space-y-1">
                        {generatedDoc.technicalArchitecture.components.map((component: string, index: number) => (
                          <li key={index}>• {component}</li>
                        ))}
                      </ul>
                    )}
                  </>
                )}

                {generatedDoc.implementationPlan && (
                  <>
                    <h2 className="text-lg font-semibold mt-6 mb-3">Implementation Timeline</h2>
                    {generatedDoc.implementationPlan.phases?.map((phase: any, index: number) => (
                      <div key={index} className="mb-2">
                        <p className="text-muted-foreground font-medium">{phase.name}: {phase.duration}</p>
                        {phase.activities && (
                          <ul className="text-muted-foreground text-sm ml-4">
                            {phase.activities.map((activity: string, actIndex: number) => (
                              <li key={actIndex}>• {activity}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
