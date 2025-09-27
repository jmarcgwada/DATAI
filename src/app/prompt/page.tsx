'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateMasterPrompt } from './actions';
import { CodeBlock } from '@/components/ui/code-block';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Wand2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function PromptPage() {
  const [projectPrompt, setProjectPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const handleGeneratePrompt = useCallback(async () => {
    setIsLoading(true);
    setProjectPrompt('');
    try {
      const result = await generateMasterPrompt();
      setProjectPrompt(result.prompt);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erreur de génération',
        description: error.message || 'Une erreur est survenue lors de la génération du prompt.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    handleGeneratePrompt();
  }, [handleGeneratePrompt]);

  return (
    <div className="w-full space-y-8">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-3xl">Prompt de Génération du Projet</CardTitle>
              <CardDescription>
                Voici le prompt complet qui décrit l'intégralité de l'application. Vous pouvez le régénérer pour refléter les derniers changements.
              </CardDescription>
            </div>
            <Button onClick={handleGeneratePrompt} disabled={isLoading} size="lg">
              {isLoading ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <Wand2 className="mr-2 h-5 w-5" />
              )}
              Régénérer le prompt
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-lg bg-muted/50 p-8 min-h-[50vh]">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-muted-foreground">Génération du prompt en cours...</p>
              <p className="text-sm text-muted-foreground/80">Cette opération peut prendre un certain temps.</p>
            </div>
          ) : projectPrompt ? (
            <CodeBlock code={projectPrompt} />
          ) : (
             <Alert variant="destructive">
                <Wand2 className="h-4 w-4" />
                <AlertTitle>La génération a échoué</AlertTitle>
                <AlertDescription>
                   Impossible de générer le prompt. Veuillez réessayer.
                </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
