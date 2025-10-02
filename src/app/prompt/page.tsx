'use client';

import { CodeBlock } from '@/components/ui/code-block';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function PromptPage() {
  const projectPrompt = `
Vous êtes un expert en développement d'applications avec Next.js, React, ShadCN, et Genkit pour Firebase Studio.
Votre mission est de construire une application complète en suivant rigoureusement les spécifications ci-dessous.

---

### **Spécifications Générales**

1.  **Stack Technique** : Next.js (App Router), React, TypeScript, ShadCN pour les composants UI, Tailwind CSS pour le style, et Genkit pour les fonctionnalités d'IA.
2.  **Qualité du Code** : Le code doit être propre, robuste, et suivre les meilleures pratiques React (composants fonctionnels, hooks). Pas de commentaires dans le code final.
3.  **Persistance des Données** : L'application utilisera exclusivement le \`localStorage\` du navigateur pour sauvegarder l'état (messages de conversation, notes, filtres, préférences utilisateur comme le mode d'affichage des notes). Le \`sessionStorage\` sera utilisé pour mémoriser des états temporaires (comme le dernier message sélectionné).
4.  **Notifications Globales** : Le système de notifications (Toasts) doit être complètement désactivé. La fonction \`toast\` du hook \`useToast\` doit être modifiée pour ne rien exécuter, empêchant ainsi toute notification d'apparaître à l'utilisateur.

---

### **Structure de l'Application**

L'application comportera 3 pages fonctionnelles principales et une page de redirection :
*   \`/\` : Redirige automatiquement vers \`/analyzer\`.
*   \`/analyzer\` : L'interface principale pour visualiser, filtrer et analyser des conversations.
*   \`/import\` : Une page dédiée à l'importation de nouvelles conversations.
*   \`/assistant\` : Un éditeur de texte enrichi pour la prise de notes, avec des fonctionnalités de transcription et d'analyse IA.
*   \`/notes\` : Une page pour visualiser, gérer et supprimer toutes les notes sauvegardées.

---

### **Fichiers d'IA (Genkit Flows)**

#### **1. \`src/ai/flows/analyze-text-file.ts\`**

*   **Objectif** : Analyser un lot de messages texte pour en extraire une synthèse complète.
*   **Fonction exportée** : \`analyzeText(input: AnalyzeTextInput): Promise<AnalyzeTextOutput>\`.
*   **Input Schema (\`AnalyzeTextInputSchema\`**) : \`{ textContent: string }\`.
*   **Output Schema (\`AnalyzeTextOutputSchema\`**) : \`{ analysis: string }\`.
*   **Logique du Prompt** : Le prompt demande une analyse structurée en français sur plusieurs points : but du projet, résumé des messages, erreurs potentielles, suggestions d'amélioration, et l'issue probable. La sortie doit être formatée en Markdown.

#### **2. \`src/ai/flows/analyze-note.ts\`**

*   **Objectif** : Effectuer diverses tâches d'analyse sur une note : correction, génération de titre, résumé, description détaillée.
*   **Fonction exportée** : \`analyzeNote(input: AnalyzeNoteInput): Promise<Partial<AnalyzeNoteOutput>>\`.
*   **Input Schema (\`AnalyzeNoteInputSchema\`**) : \`{ noteContent: string, tasks: string[], baseText?: string }\`.
*   **Output Schema (\`AnalyzeNoteOutputSchema\`**) : \`{ title?: string, conciseSummary?: string, detailedDescription?: string, correctedText?: string }\`.
*   **Logique** : Utilise des prompts distincts pour chaque tâche ('correct', 'title', 'summarize', 'describe') pour une meilleure fiabilité. Le flux principal orchestre les appels à ces prompts en fonction des tâches demandées. Toutes les sorties texte (titre, résumé, description) doivent être en français, tandis que le texte corrigé doit rester dans la langue d'origine.

---

### **Pages Détaillées**

#### **Page : \`/import\` (\`src/app/import/page.tsx\`)**

*   **Rôle** : Page unique pour l'importation de fichiers de conversation.
*   **Fonctionnalités Clés** :
    *   **Import de Fichier** : Bouton pour charger un fichier \`.txt\`. Une fonction \`parseMessagesFromText\` découpe le texte en messages basés sur les mots-clés "Jean Marc" et "Gemini" en début de ligne.
    *   **Ajout des messages** : Les nouveaux messages sont ajoutés à la suite de ceux existants dans le \`localStorage\`.
    *   **Redirection** : Après l'importation réussie, l'utilisateur est automatiquement redirigé vers la page \`/analyzer\` pour voir la conversation mise à jour.

#### **Page : \`/analyzer\` (\`src/app/analyzer/page.tsx\`)**

*   **Rôle** : Interface principale pour la gestion des conversations.
*   **État (State)** :
    *   \`messages\`: La liste complète des messages de la conversation, chargée depuis le \`localStorage\`.
    *   \`filteredMessages\`: La liste des messages affichés après application des filtres.
    *   \`pending\`, \`isLoading\`: États pour gérer les chargements.
    *   \`speakerFilter\`, \`textFilters\`, \`minMessage\`, \`maxMessage\`, \`showOnlyFavorites\`: États pour les différents filtres, persistés dans le \`localStorage\`.
    *   \`selectedMessageId\`: ID du message sélectionné par l'utilisateur, persisté dans le \`sessionStorage\`.
    *   \`result\`, \`generatedPrompt\`: Pour stocker les résultats des analyses IA.
*   **Fonctionnalités Clés** :
    *   **Affichage des Messages** : Chaque message est une ligne cliquable. La sélection est mémorisée et le message est mis en surbrillance.
    *   **Système de Filtres Composites** :
        *   Filtrage par auteur ("Jean Marc", "Gemini", "Tous").
        *   Filtrage par numéro de message (intervalle min/max).
        *   Filtrage textuel avancé avec plusieurs conditions "contient" / "ne contient pas".
        *   Bascule pour n'afficher que les messages marqués comme favoris.
    *   **Actions sur la Sélection** :
        *   Les messages peuvent être cochés individuellement ou tous à la fois.
        *   Bouton "Analyser la sélection" : envoie le contenu des messages cochés au flux \`analyzeText\`. Le résultat s'affiche dans une modale.
        *   Bouton "Copier la sélection" : copie le texte des messages cochés.
    *   **Actions par Message** : Générer un titre, éditer dans l'assistant, marquer comme favori, copier le message individuel.
    *   **Gestion de la Conversation** : Un bouton permet de vider complètement la conversation.

#### **Page : \`/assistant\` (\`src/app/assistant/page.tsx\`)**

*   **Rôle** : Un "bloc-notes" intelligent pour la rédaction et la manipulation de texte.
*   **État (State)** :
    *   \`transcription\`: Le contenu texte principal.
    *   \`isRecording\`: État de la transcription vocale.
    *   \`analysisResult\`: Stocke les résultats des analyses.
    *   \`currentNoteId\`: ID de la note en cours d'édition.
*   **Fonctionnalités Clés** :
    *   **Chargement de Contenu** : Peut charger du texte depuis les paramètres d'URL.
    *   **Transcription Vocale** : Utilise l'API \`SpeechRecognition\`. Le texte transcrit est inséré au curseur.
    *   **Analyse IA** : Ouvre une fenêtre d'analyse (non-modale) pour corriger, générer un titre, un résumé, ou une description.
    *   **Sauvegarde de Notes** : Un bouton "Enregistrer" / "Mettre à jour". Un interrupteur permet de choisir si l'IA est utilisée pour générer un titre. Si désactivé, un titre par défaut est utilisé.
    *   **Gestion de Texte** : Boutons pour "Copier", "Couper", et "Effacer".

#### **Page : \`/notes\` (\`src/app/notes/page.tsx\`)**

*   **Rôle** : Affiche toutes les notes sauvegardées dans le \`localStorage\`.
*   **État (State)** :
    *   \`notes\`: La liste des notes, triées par date.
    *   \`viewMode\`: "grille" ou "liste", persisté.
    *   \`searchTerm\`: Pour la recherche.
*   **Fonctionnalités Clés** :
    *   **Affichage** : Grille ou liste.
    *   **Recherche** : Filtre les notes en temps réel.
    *   **Actions par Note** : Éditer (redirige vers \`/assistant\`) et Supprimer.
`;

  return (
    <div className="w-full space-y-8">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="md:hidden"/>
        <h1 className="text-xl font-semibold sm:text-2xl">Prompt de Génération</h1>
      </div>
       <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Prompt de Génération du Projet</CardTitle>
          <CardDescription>
            Voici le prompt complet et détaillé qui décrit l'intégralité de l'application, servant de document de conception final.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CodeBlock code={projectPrompt} />
        </CardContent>
      </Card>
    </div>
  );
}
