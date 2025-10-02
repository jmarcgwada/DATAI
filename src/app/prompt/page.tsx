'use client';

import { useState } from 'react';
import { CodeBlock } from '@/components/ui/code-block';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Loader2, Wand2, AlertCircle } from 'lucide-react';
import { analyzeText, generateProjectPrompt } from '@/app/analyzer/actions';
import { useToast } from '@/hooks/use-toast';
import type { Message } from '@/app/analyzer/page';

export default function PromptPage() {
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGeneratedPrompt(null);
    setError(null);

    try {
      const storedMessagesRaw = localStorage.getItem('conversation_messages');
      if (!storedMessagesRaw) {
        throw new Error("Aucune conversation n'est chargée. Veuillez d'abord importer un fichier.");
      }

      const messages: Message[] = JSON.parse(storedMessagesRaw);
      if (messages.length === 0) {
        throw new Error("La conversation est vide.");
      }

      const textContent = messages
        .map((msg) => `${msg.speaker}:\n${msg.content}`)
        .join('\n\n---\n\n');

      // 1. Analyser le texte
      const analysisResult = await analyzeText(textContent);
      if (!analysisResult?.analysis) {
        throw new Error("L'analyse du texte a échoué ou n'a produit aucun résultat.");
      }

      // 2. Générer le prompt à partir de l'analyse
      const promptResult = await generateProjectPrompt(analysisResult.analysis);
      setGeneratedPrompt(promptResult.prompt);

    } catch (err: any) {
      setError(err.message || "Une erreur inattendue est survenue.");
      toast({
        variant: 'destructive',
        title: 'Erreur de génération',
        description: err.message,
      });
    } finally {
      setIsGenerating(false);
    }
  };


  return (
    <div className="w-full space-y-8">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="md:hidden"/>
        <div>
            <h1 className="text-xl font-semibold sm:text-2xl">Génération de Prompt</h1>
            <p className="text-muted-foreground">Créez un prompt de projet détaillé à partir de votre conversation.</p>
        </div>
      </div>
       <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Générateur de Prompt de Projet</CardTitle>
          <CardDescription>
            Cliquez sur le bouton pour analyser l'intégralité de la conversation chargée et générer un prompt structuré pour la mise en œuvre du projet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="mr-2 h-4 w-4" />
            )}
            {isGenerating ? 'Génération en cours...' : 'Générer le prompt du projet'}
          </Button>

          {error && (
             <div className="flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
            </div>
          )}

          {generatedPrompt && (
            <div>
                <h3 className="mb-2 text-lg font-semibold">Prompt généré :</h3>
                <CodeBlock code={generatedPrompt} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
