'use client';

import { CodeBlock } from '@/components/ui/code-block';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const projectPrompt = `
Vous êtes un expert en développement d'applications web avec Next.js, React, TypeScript, Tailwind CSS, ShadCN et Genkit. Votre mission est de construire une application complète d'analyse et d'assistance à la prise de notes en suivant scrupuleusement les spécifications ci-dessous.

L'application doit être entièrement en français (textes de l'interface, messages, etc.).

## Spécifications Générales

- **Stack Technique** : Next.js (App Router), React, TypeScript, ShadCN pour les composants UI, Tailwind CSS pour le style, Lucide React pour les icônes, et Genkit pour les fonctionnalités d'IA.
- **Persistance des données** : Les données utilisateur (messages, notes, filtres) doivent être sauvegardées dans le \`localStorage\` du navigateur.
- **Qualité du code** : Le code doit être propre, bien organisé, et utiliser les hooks de React (useState, useEffect, useRef, useCallback). Les composants doivent être fonctionnels.
- **Gestion des erreurs** : Utilisez des blocs try/catch pour les appels asynchrones (API, IA) et des composants d'alerte pour informer l'utilisateur.
- **Notifications (Toasts)** : Les notifications doivent être complètement désactivées. Le système de toast ne doit produire aucun affichage visible.

## Structure de l'Application

L'application se compose de 4 pages principales :
1.  \`/analyzer\` : Un outil pour importer, visualiser, filtrer et analyser des conversations.
2.  \`/assistant\` : Un assistant de prise de notes avec transcription vocale et analyse IA.
3.  \`/notes\` : Un gestionnaire pour visualiser et gérer les notes sauvegardées.
4.  \`/restaurant\` : Une page de gestion de plan de tables pour un restaurant utilisant Firestore (cette page est distincte du reste de l'application).

L'application redirige par défaut de la racine \`/\` vers \`/analyzer\`.

### Fichiers d'IA (Genkit Flows)

Créez les flows Genkit suivants dans le répertoire \`src/ai/flows/\`. Tous les outputs textuels de l'IA (titres, résumés, descriptions) doivent être en **français**.

1.  **\`analyze-text-file.ts\`** :
    -   Exporte une fonction \`analyzeText\` qui prend un \`textContent: string\`.
    -   Le flow analyse le texte en se basant sur plusieurs aspects (objectif du projet, résumé, erreurs, suggestions) et retourne une analyse complète sous forme de chaîne de caractères formatée en Markdown.
    -   L'output doit être en français.

2.  **\`generate-project-prompt.ts\`** :
    -   Exporte une fonction \`generateProjectPrompt\` qui prend un \`analysisText: string\`.
    -   Le flow génère un prompt de projet structuré (titre, résumé, fonctionnalités, stack, étapes) en français, basé sur le texte d'analyse fourni.

3.  **\`analyze-note.ts\`** :
    -   Exporte une fonction \`analyzeNote\`.
    -   Input : \`noteContent\`, \`tasks\` (tableau de 'title', 'correct', 'summarize', 'describe'), \`baseText\`.
    -   Output : Un objet avec les champs optionnels \`title\`, \`conciseSummary\`, \`detailedDescription\`, \`correctedText\`.
    -   Le prompt utilise des conditions Handlebars (\`{{#if ...}}\`) pour exécuter uniquement les tâches demandées.
    -   La correction grammaticale se fait dans la langue d'origine, mais tous les autres outputs (titre, résumé, description) sont en français.

### Page 1 : Analyseur de Conversation (\`/analyzer\`)

Cette page est le cœur de l'outil d'analyse.

-   **Importation** :
    -   Un champ d'upload permet d'importer un fichier \`.txt\`.
    -   Le fichier texte est parsé : les lignes commençant par "Jean Marc" ou "Gemini" démarrent un nouveau message.
    -   Les messages importés sont ajoutés à la liste existante, en conservant les messages précédents. L'ordre est maintenu.
-   **Affichage des Messages** :
    -   Les messages sont affichés dans une liste. Chaque ligne montre :
        -   Une case à cocher.
        -   Le numéro d'ordre.
        -   L'auteur ('Jean Marc' ou 'Gemini').
        -   Le contenu du message (et un titre optionnel).
        -   Un ensemble d'actions.
    -   Les lignes sont cliquables pour être "sélectionnées" visuellement (changement de couleur de fond).
    -   Les messages de 'Jean Marc' ont un fond légèrement bleu, ceux de 'Gemini' un fond légèrement violet.
-   **Filtrage** :
    -   **Auteur** : Filtrer par 'Tous', 'Jean Marc', ou 'Gemini'.
    -   **Favoris** : Une bascule pour n'afficher que les messages marqués comme favoris.
    -   **Numéro de message** : Deux champs pour filtrer par une plage de numéros (min et max).
    -   **Contenu texte** : Un ou plusieurs filtres dynamiques (Contient / Ne contient pas) pour rechercher du texte dans le contenu des messages.
-   **Actions sur les Messages** :
    -   **Actions de groupe (sur les messages cochés)** :
        -   Une case à cocher "tout sélectionner" dans l'en-tête pour (dé)cocher tous les messages actuellement filtrés.
        -   Bouton "Analyser la sélection" : Concatène le contenu des messages cochés et appelle le flow \`analyzeText\`. Le résultat s'affiche dans une modale.
        -   Depuis la modale d'analyse, un bouton "Générer un prompt" appelle le flow \`generateProjectPrompt\` et affiche le résultat dans une nouvelle modale.
        -   Bouton "Copier la sélection" : Copie le contenu des messages cochés dans le presse-papiers.
    -   **Actions individuelles (par ligne de message)** :
        -   **Générer un titre** : Appelle le flow \`analyzeNote\` avec la tâche 'title' et met à jour le message avec le titre retourné.
        -   **Éditer dans l'assistant** : Redirige vers la page \`/assistant\` en passant le contenu du message dans l'URL.
        -   **Favori** : Une icône étoile pour marquer/démarquer un message comme favori.
        -   **Copier** : Copie le contenu du message individuel.
-   **Gestion de la page** :
    -   Bouton "Vider la conversation" : Supprime tous les messages du \`localStorage\` après confirmation.
    -   Un bouton flottant "Retour en haut" apparaît après avoir fait défiler la page vers le bas.

### Page 2 : Assistant IA (\`/assistant\`)

Cette page est un outil de prise de notes avancé.

-   **Zone de texte principale** :
    -   Une grande \`Textarea\` pour l'édition de texte.
    -   Elle peut être pré-remplie si l'utilisateur vient de la page \`/analyzer\` avec un contenu de message.
-   **Transcription Vocale** :
    -   Utilise l'API \`SpeechRecognition\` du navigateur.
    -   Un bouton micro pour démarrer/arrêter l'enregistrement.
    -   **Transcription directe (Switch)** : Si activé, la transcription est continue. Si désactivé, elle s'arrête après une pause.
    -   Le texte transcrit est inséré à la position du curseur dans la zone de texte principale.
        -   La logique d'insertion gère correctement les espaces avant et après le mot inséré.
        -   Si du texte est sélectionné, il est remplacé. Si la sélection se terminait par un espace, un espace est ajouté après l'insertion.
    -   Une zone de texte intermédiaire affiche la transcription en cours (\`interimTranscript\`) et permet de l'envoyer manuellement.
-   **Fonctionnalités IA** :
    -   Bouton "Analyse IA" : Ouvre une modale avec plusieurs onglets.
    -   À l'ouverture, le flow \`analyzeNote\` est appelé avec la tâche 'correct'. Le résultat s'affiche dans l'onglet "Texte Corrigé".
    -   Les autres onglets ("Titre", "Résumé", "Détails") sont initialement vides. Cliquer sur un onglet déclenche l'appel au flow \`analyzeNote\` avec la tâche correspondante si les données ne sont pas déjà chargées.
    -   Chaque onglet de la modale a un bouton pour copier son contenu.
    -   Un bouton "Valider et remplacer" dans la modale remplace le contenu de la zone de texte principale par le contenu de l'onglet actif.
-   **Gestion des Notes** :
    -   Bouton "Enregistrer" / "Mettre à jour" :
        -   Si la note est nouvelle, il appelle le flow \`analyzeNote\` pour générer un titre, puis sauvegarde la note (ID, titre, contenu, date) dans le \`localStorage\` sous la clé \`saved_notes\`.
        -   Si c'est une note existante, il met à jour le contenu et le titre dans le \`localStorage\`.
    -   **Copie automatique (Switch)** : Si activé, le contenu entier de la zone de texte est copié dans le presse-papiers à chaque modification. Cette opération ne doit se faire que si la page est active (\`document.hasFocus()\`).
-   **Actions sur le texte** :
    -   Boutons pour "Copier" (la sélection ou tout le texte), "Couper", et "Effacer".

### Page 3 : Mes Notes (\`/notes\`)

Cette page permet de gérer les notes créées depuis l'assistant.

-   **Affichage** :
    -   Les notes sont récupérées depuis le \`localStorage\` (\`saved_notes\`) et affichées.
    -   Deux modes de vue sont disponibles (et mémorisés) : grille et liste.
    -   Chaque note est affichée dans une carte avec son titre, un extrait du contenu, et la date de création.
-   **Fonctionnalités** :
    -   **Recherche** : Un champ de recherche pour filtrer les notes par titre ou contenu.
    -   **Actions par note** :
        -   Bouton "Éditer" : Redirige vers la page \`/assistant\` en chargeant la note sélectionnée.
        -   Bouton "Supprimer" : Supprime la note du \`localStorage\` après une confirmation.
    -   Bouton "Créer une nouvelle note" qui redirige vers la page \`/assistant\`.

### Page 4 : Gestion Restaurant (\`/restaurant\`)

Cette page est une application distincte utilisant **Firebase Firestore**.

-   **Configuration Firebase** : Assurez-vous qu'un fichier de configuration Firebase est présent et utilisé pour initialiser Firestore.
-   **Modèle de données (Firestore)** :
    -   Collection : \`companies/{companyId}/tables\`
    -   Document de table : \`{ id, name, seats, status, lockedBy, lockedUntil, createdAt }\`
    -   \`status\` peut être 'available', 'occupied', ou 'locked'.
-   **Fonctionnalités** :
    -   **Affichage en temps réel** : La page écoute les changements dans la collection de tables sur Firestore en utilisant \`onSnapshot\` et met à jour l'interface en temps réel.
    -   Les tables sont affichées sous forme de cartes dans une grille. La couleur des cartes change en fonction du statut : vert pour 'available', rouge pour 'occupied', jaune pour 'locked'.
    -   **Ajout de table** : Un bouton ouvre une modale pour ajouter une nouvelle table avec un nom et un nombre de places.
    -   **Actions sur une table** :
        -   **Verrouillage** : Une icône de cadenas sur chaque carte permet à un utilisateur de verrouiller/déverrouiller une table. Le verrouillage définit le statut à 'locked', stocke le nom de l'utilisateur (\`lockedBy\`) et une date d'expiration (\`lockedUntil\`). Seul l'utilisateur qui a verrouillé la table peut la déverrouiller. Une table verrouillée par un autre utilisateur est visuellement bloquée et non cliquable.
        -   **Suppression** : Une icône poubelle permet de supprimer une table de Firestore.
    -   Cliquer sur une table non verrouillée par un autre utilisateur est possible (dans une future version, cela mènerait à la prise de commande). La distinction entre 'occupée' et 'verrouillée' est importante : 'occupée' reste cliquable, 'verrouillée' par un autre ne l'est pas.

Vous devez maintenant implémenter ce projet en créant tous les fichiers, composants et logiques décrits ci-dessus.
`;

export default function PromptPage() {
  return (
    <div className="w-full space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Prompt de Génération du Projet</CardTitle>
          <CardDescription>
            Voici le prompt complet qui décrit l'intégralité de l'application. Vous pouvez le copier et
            l'utiliser dans un autre environnement Firebase Studio pour recréer ce projet à l'identique.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CodeBlock code={projectPrompt} />
        </CardContent>
      </Card>
    </div>
  );
}
