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

const originalProjectPrompt = `
Titre du Projet : Assistant de Transcription et d'Analyse IA

Résumé du Projet :
Créez une application web complète qui permet aux utilisateurs de transcrire des mémos vocaux en direct, d'éditer le texte transcrit, puis d'utiliser des fonctionnalités d'IA pour analyser, corriger, résumer et décrire le contenu. L'application doit également permettre de sauvegarder, de gérer et de rechercher les notes créées.

Fonctionnalités Clés :
- Transcription vocale en direct avec possibilité de couper/coller/effacer.
- Assistant IA pour corriger, titrer, résumer et détailler le texte.
- Sauvegarde des notes avec des titres (générés par IA ou manuels).
- Page de gestion des notes (recherche, filtre par date, suppression, édition).
- Analyse complète d'une conversation importée pour générer un prompt de projet.

Audience Cible :
Professionnels, étudiants, créateurs de contenu, et toute personne souhaitant transformer des idées vocales en texte structuré et analysé.

Stack Technique :
- Next.js (App Router)
- React
- ShadCN UI pour les composants
- Tailwind CSS pour le style
- Genkit pour les fonctionnalités d'IA (modèles Gemini)

Étapes d'Implémentation :
1.  **Page Assistant (/assistant) :**
    *   Mettre en place la transcription vocale via l'API Web Speech.
    *   Créer une zone de texte pour l'édition du contenu.
    *   Ajouter des boutons pour copier, couper, effacer, et sauvegarder la note.
    *   Intégrer un modal d'analyse IA avec des onglets (Corriger, Titrer, Résumer, Détailler) qui appellent les flux Genkit correspondants.
    *   Permettre le remplacement du texte principal par le contenu d'un onglet d'analyse.
2.  **Gestion des Notes (localStorage) :**
    *   Lors de la sauvegarde, stocker les notes (id, titre, contenu, date) dans le localStorage.
    *   Si l'option est activée, appeler l'IA pour générer un titre avant de sauvegarder.
3.  **Page Mes Notes (/notes) :**
    *   Afficher les notes sauvegardées depuis le localStorage.
    *   Implémenter une barre de recherche (filtre par titre/contenu).
    *   Ajouter un filtre par plage de dates.
    *   Permettre la suppression et l'édition (qui redirige vers la page /assistant avec la note chargée).
4.  **Importation et Analyse (/import, /analyzer) :**
    *   Créer une page pour importer un fichier .txt.
    *   Permettre la configuration des noms d'interlocuteurs.
    *   Analyser le fichier pour extraire les messages et les sauvegarder.
    *   Sur la page d'analyse, afficher les messages, permettre de les filtrer, de les sélectionner et de lancer une analyse IA sur la sélection.
`;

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
            <h1 className="text-xl font-semibold sm:text-2xl">Prompts de Projet</h1>
            <p className="text-muted-foreground">Générez un prompt dynamique ou consultez le prompt de référence.</p>
        </div>
      </div>
       <Card>
        <CardHeader>
          <CardTitle>Générateur de Prompt Dynamique</CardTitle>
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
      
      <Card>
        <CardHeader>
          <CardTitle>Prompt de Projet (Référence)</CardTitle>
          <CardDescription>
            Voici le prompt de référence qui a servi de base à la création de cette application.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CodeBlock code={originalProjectPrompt} />
        </CardContent>
      </Card>
    </div>
  );
}
