import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Settings, Brain, Save, Key, Eye, EyeOff } from 'lucide-react';

const GenAIConfig: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfigurations();
  }, []);

  const loadConfigurations = async () => {
    try {
      setLoading(true);
      
      // Load prompt configuration
      const { data: promptData, error: promptError } = await supabase
        .from('ai_config')
        .select('config_value')
        .eq('config_key', 'label_analysis_prompt')
        .maybeSingle();

      if (promptError) {
        console.error('Error loading AI config:', promptError);
      } else if (promptData) {
        setPrompt(promptData.config_value);
      }

      // Check if API key exists in secrets
      const { data: keyStatus, error: keyError } = await supabase.functions.invoke('manage-openai-key', {
        method: 'GET'
      });

      if (keyError) {
        console.error('Error checking API key status:', keyError);
      } else if (keyStatus) {
        setHasApiKey(keyStatus.hasApiKey);
        if (keyStatus.hasApiKey) {
          setApiKey('*'.repeat(Math.max(keyStatus.keyLength - 4, 8)) + '...key');
        }
      }
    } catch (error) {
      console.error('Error loading configurations:', error);
    } finally {
      setLoading(false);
    }
  };

  const savePromptConfig = async () => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('ai_config')
        .update({ config_value: prompt })
        .eq('config_key', 'label_analysis_prompt');

      if (error) {
        console.error('Error saving AI config:', error);
        toast({
          title: "Error",
          description: "Failed to save AI configuration",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Success",
        description: "AI prompt configuration saved successfully",
      });
    } catch (error) {
      console.error('Error saving AI config:', error);
      toast({
        title: "Error",
        description: "Failed to save AI configuration",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveApiKeyConfig = async () => {
    try {
      setSaving(true);
      
      if (!apiKey.trim() || apiKey.includes('*')) {
        throw new Error('Please enter a valid API key');
      }

      // Validate API key with the backend
      const { data: result, error } = await supabase.functions.invoke('manage-openai-key', {
        body: { apiKey: apiKey.trim() }
      });

      if (error) {
        throw new Error(error.message || 'Failed to validate API key');
      }

      if (!result?.success) {
        throw new Error(result?.message || 'API key validation failed');
      }

      toast({
        title: "API Key Validated",
        description: result.message || "API key validated successfully! Please update it in your Supabase dashboard.",
        variant: "default",
      });
      
      setHasApiKey(true);
      setApiKey('*'.repeat(Math.max(apiKey.length - 4, 8)) + '...key');
    } catch (error) {
      console.error('Error with API key validation:', error);
      toast({
        title: "Validation Error",
        description: error.message || 'Failed to validate API key',
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefault = () => {
    const defaultPrompt = `Analyze this product label image and provide a detailed compliance report. Consider the following aspects:

1. **Label Legibility**: Assess if all text is clearly readable and properly sized
2. **Required Information**: Check if mandatory product information is present (ingredients, nutritional facts, warnings, etc.)
3. **Regulatory Compliance**: Evaluate compliance with food/product labeling regulations
4. **Claims Verification**: Review any health, nutritional, or marketing claims for accuracy
5. **Safety Warnings**: Ensure appropriate allergen warnings and safety information are included
6. **Branding Elements**: Check if branding elements are appropriate and not misleading

Please provide:
- An overall compliance score (1-10)
- Specific areas of concern or non-compliance
- Recommendations for improvement
- Summary of findings

Be thorough and specific in your analysis.`;
    
    setPrompt(defaultPrompt);
  };

  return (
    <DashboardLayout userName={user?.name} title="Gen AI Configuration">
      <div className="w-full h-full flex flex-col overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
            <Brain className="h-6 w-6" />
            AI Configuration
          </h1>
          <p className="text-muted-foreground">
            Configure the AI prompts and settings for automated label analysis and report generation.
          </p>
        </div>

        <Tabs defaultValue="prompts" className="max-w-4xl">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="prompts" className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              AI Prompts
            </TabsTrigger>
            <TabsTrigger value="api-keys" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              API Keys
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prompts" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Label Analysis Prompt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <p className="text-muted-foreground">Loading configuration...</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="prompt">
                        AI Analysis Prompt
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        This prompt will be sent to the AI along with the product label image to generate automated compliance reports.
                      </p>
                      <Textarea
                        id="prompt"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Enter the AI prompt for label analysis..."
                        className="min-h-[300px] font-mono text-sm"
                      />
                    </div>

                    <div className="bg-muted p-4 rounded-lg">
                      <h4 className="font-medium mb-2">Prompt Guidelines:</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Be specific about what aspects of the label to analyze</li>
                        <li>• Include compliance criteria relevant to your industry</li>
                        <li>• Ask for specific output format (scores, recommendations, etc.)</li>
                        <li>• Keep the prompt clear and actionable</li>
                      </ul>
                    </div>

                    <div className="flex gap-3">
                      <Button 
                        onClick={savePromptConfig}
                        disabled={saving}
                        className="flex items-center gap-2"
                      >
                        <Save className="h-4 w-4" />
                        {saving ? 'Saving...' : 'Save Configuration'}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={resetToDefault}
                        disabled={saving}
                      >
                        Reset to Default
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="api-keys" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Key className="h-5 w-5" />
                  OpenAI API Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <p className="text-muted-foreground">Loading configuration...</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="apiKey">
                        OpenAI API Key
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Enter your OpenAI API key to enable AI-powered label analysis. Your key will be stored securely.
                      </p>
                      <div className="relative">
                        <Input
                          id="apiKey"
                          type={showApiKey ? "text" : "password"}
                          value={apiKey}
                          onChange={(e) => setApiKey(e.target.value)}
                          placeholder="sk-..."
                          className="pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowApiKey(!showApiKey)}
                        >
                          {showApiKey ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="bg-muted p-4 rounded-lg">
                      <h4 className="font-medium mb-2">API Key Setup:</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary underline">OpenAI Platform</a></li>
                        <li>• Must have access to GPT-4o Vision model</li>
                        <li>• Key format: sk-...</li>
                        <li>• After validation, update the secret in your <a href="https://supabase.com/dashboard/project/zknrfruvznvzissdkvvg/settings/functions" target="_blank" rel="noopener noreferrer" className="text-primary underline">Supabase dashboard</a></li>
                      </ul>
                    </div>

                    {!hasApiKey && (
                      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                        <div className="flex items-start gap-2">
                          <div className="flex-shrink-0 w-5 h-5 rounded-full bg-yellow-500 flex items-center justify-center mt-0.5">
                            <span className="text-white text-xs font-bold">!</span>
                          </div>
                          <div className="text-sm">
                            <p className="font-medium text-yellow-800 dark:text-yellow-200 mb-1">API Key Required</p>
                            <p className="text-yellow-700 dark:text-yellow-300">No OpenAI API key is currently configured. AI report generation will not work until you set up a valid API key.</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <Button 
                        onClick={saveApiKeyConfig}
                        disabled={saving || !apiKey.trim()}
                        className="flex items-center gap-2"
                      >
                        <Save className="h-4 w-4" />
                        {saving ? 'Saving...' : 'Save API Key'}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setApiKey('')}
                        disabled={saving}
                      >
                        Clear
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default GenAIConfig;