'use client';

import { CodeBlock } from '@/components/ui/code-block';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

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
*   \`/analyzer\` : L'interface principale pour importer, visualiser, filtrer et analyser des conversations.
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
*   **Input Schema (\`AnalyzeNoteInputSchema\`**) : \`{ noteContent: string, tasks: string[], baseText?: string, doCorrect?: boolean, ... }\`.
*   **Output Schema (\`AnalyzeNoteOutputSchema\`**) : \`{ title?: string, conciseSummary?: string, detailedDescription?: string, correctedText?: string }\`.
*   **Logique du Prompt** : Utilise des conditions **Handlebars** (\`{{#if ...}}\`) pour exécuter sélectivement les tâches demandées. Toutes les sorties texte (titre, résumé, description) doivent être en français, tandis que le texte corrigé doit rester dans la langue d'origine.

---

### **Pages Détaillées**

#### **Page : \`/analyzer\` (\`src/app/analyzer/page.tsx\`)**

*   **Rôle** : Interface principale de l'application. Permet d'importer des conversations depuis des fichiers \`.txt\`, de les afficher sous forme de liste de messages, de les filtrer et de lancer une analyse IA sur une sélection.
*   **État (State)** :
    *   \`messages\`: La liste complète des messages de la conversation, persistée dans le \`localStorage\`.
    *   \`filteredMessages\`: La liste des messages affichés après application des filtres.
    *   \`pending\`, \`isLoading\`: États pour gérer les chargements (importation, analyse).
    *   \`speakerFilter\`, \`textFilters\`, \`minMessage\`, \`maxMessage\`, \`showOnlyFavorites\`: États pour les différents filtres, persistés dans le \`localStorage\`.
    *   \`selectedMessageId\`: ID du message sélectionné par l'utilisateur, persisté dans le \`sessionStorage\` pour retrouver la sélection après un rechargement.
    *   \`result\`, \`generatedPrompt\`: Pour stocker les résultats des analyses IA.
*   **Fonctionnalités Clés** :
    *   **Import de Fichier** : Bouton pour charger un fichier \`.txt\`. Une fonction \`parseMessagesFromText\` découpe le texte en messages basés sur les mots-clés "Jean Marc" et "Gemini" en début de ligne. Les nouveaux messages sont ajoutés à la suite de ceux existants.
    *   **Affichage des Messages** : Chaque message est une ligne cliquable. La sélection est mémorisée et le message est mis en surbrillance.
    *   **Système de Filtres Composites** :
        *   Filtrage par auteur ("Jean Marc", "Gemini", "Tous").
        *   Filtrage par numéro de message (intervalle min/max).
        *   Filtrage textuel avancé avec plusieurs conditions "contient" / "ne contient pas".
        *   Bascule pour n'afficher que les messages marqués comme favoris.
    *   **Actions sur la Sélection** :
        *   Les messages peuvent être cochés individuellement ou tous à la fois (via une case à cocher globale).
        *   Bouton "Analyser la sélection" : envoie le contenu des messages cochés au flux \`analyzeText\`. Le résultat s'affiche dans une modale.
        *   Bouton "Copier la sélection" : copie le texte des messages cochés dans le presse-papiers.
    *   **Actions par Message** :
        *   **Générer un titre** : Appelle le flux \`analyzeNote\` pour générer un titre pour le message.
        *   **Éditer dans l'assistant** : Ouvre la page \`/assistant\` en passant le contenu du message en paramètre d'URL.
        *   **Favoris** : Marquer/démarquer un message comme favori (icône étoile).
        *   **Copier** : Copier le contenu d'un seul message.
    *   **Gestion de la Conversation** : Un bouton permet de vider complètement la conversation (suppression des messages et des filtres du \`localStorage\`).

#### **Page : \`/assistant\` (\`src/app/assistant/page.tsx\`)**

*   **Rôle** : Un "bloc-notes" intelligent pour la rédaction et la manipulation de texte, avec des capacités de transcription vocale et d'analyse.
*   **État (State)** :
    *   \`transcription\`: Le contenu texte principal dans la grande zone de texte.
    *   \`inputText\`: Le texte dans le champ de saisie inférieur, utilisé pour la dictée ou la saisie manuelle.
    *   \`isRecording\`: Indique si la transcription vocale est active.
    *   \`analysisResult\`: Stocke les résultats des analyses (texte corrigé, titre, etc.).
    *   \`currentNoteId\`: Garde en mémoire l'ID de la note en cours d'édition pour distinguer une création d'une mise à jour.
*   **Fonctionnalités Clés** :
    *   **Chargement de Contenu** : Peut charger du texte depuis les paramètres d'URL (venant de la page analyzer ou de la page des notes).
    *   **Transcription Vocale** : Utilise l'API \`SpeechRecognition\` du navigateur. Un bouton micro permet de démarrer/arrêter l'enregistrement. Le texte transcrit est inséré intelligemment au curseur dans la zone de texte principale via la fonction \`insertTextAtCursor\`.
    *   **Insertion de Texte** : La fonction \`insertTextAtCursor\` gère l'ajout de texte avec une logique de gestion d'espaces (ajout/suppression automatique) et de remplacement de la sélection.
    *   **Analyse IA** :
        *   Un bouton "Analyse IA" ouvre une modale.
        *   À l'ouverture, le texte est d'abord automatiquement corrigé (tâche 'correct').
        *   La modale a des onglets pour générer à la demande un titre, un résumé et une description détaillée en utilisant le flux \`analyzeNote\`. Chaque analyse est déclenchée au clic sur l'onglet si les données ne sont pas déjà présentes.
        *   Un bouton "Valider et remplacer" permet de remplacer le contenu de la zone de texte principale par le résultat de l'analyse de l'onglet actif.
    *   **Sauvegarde de Notes** :
        *   Un bouton "Enregistrer" / "Mettre à jour".
        *   Si la note est nouvelle, il appelle le flux d'IA pour générer un titre, puis sauvegarde la note (ID, titre, contenu, date) dans le \`localStorage\`.
        *   Si la note existe (un \`currentNoteId\` est présent), il met simplement à jour le contenu, le titre et la date de modification.
    *   **Gestion de Texte** : Boutons pour "Copier", "Couper", et "Effacer" le contenu de la zone de texte (avec une logique pour effacer la sélection ou tout le contenu).

#### **Page : \`/notes\` (\`src/app/notes/page.tsx\`)**

*   **Rôle** : Affiche toutes les notes sauvegardées dans le \`localStorage\`.
*   **État (State)** :
    *   \`notes\`: La liste des notes chargées depuis le \`localStorage\`, triées par date de création (la plus récente en premier).
    *   \`viewMode\`: "grille" ou "liste", persisté dans le \`localStorage\`.
    *   \`searchTerm\`: Le texte pour la recherche.
*   **Fonctionnalités Clés** :
    *   **Affichage** : Les notes peuvent être affichées en mode grille (cartes) ou en mode liste (plus compact). Le choix est mémorisé.
    *   **Recherche** : Un champ de recherche filtre les notes en temps réel sur le titre et le contenu.
    *   **Actions par Note** :
        *   **Éditer** : Redirige vers la page \`/assistant\` en passant l'ID de la note pour la charger dans l'éditeur.
        *   **Supprimer** : Supprime la note du \`localStorage\` après une confirmation dans une modale.
    *   **Création** : Un bouton "Créer une nouvelle note" redirige simplement vers la page \`/assistant\` vierge.
`;

  return (
    <div className="w-full space-y-8">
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
