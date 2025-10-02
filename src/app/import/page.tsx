'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, FileUp, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Message } from '@/app/analyzer/page';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function ImportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [pending, setPending] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const parseMessagesFromText = useCallback((text: string): Omit<Message, 'id'>[] => {
    const lines = text.split('\n');
    let currentSpeaker: 'Jean Marc' | 'Gemini' | 'Unknown' = 'Unknown';
    const messageList: Omit<Message, 'id'>[] = [];
    let order = 1;
    let messageContent: string[] = [];

    const finalizeMessage = () => {
      if (messageContent.length > 0 && currentSpeaker !== 'Unknown') {
        messageList.push({
          speaker: currentSpeaker,
          content: messageContent.join('\n').trim(),
          order: order++,
          favorited: false,
        });
        messageContent = [];
      }
    };

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.toLowerCase().startsWith('jean marc')) {
        finalizeMessage();
        currentSpeaker = 'Jean Marc';
      } else if (trimmedLine.toLowerCase().startsWith('gemini')) {
        finalizeMessage();
        currentSpeaker = 'Gemini';
      } else if (currentSpeaker !== 'Unknown') {
        messageContent.push(line);
      }
    }
    finalizeMessage();
    return messageList;
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/plain') {
        setError('Seuls les fichiers .txt sont autorisés');
        setFileName('');
        return;
      }
      if (file.size === 0) {
        setError('Le fichier ne peut pas être vide');
        setFileName(file.name);
        return;
      }
      
      setError('');
      setFileName(file.name);
      
      try {
        setPending(true);
        const text = await file.text();
        if (!text) {
            throw new Error('Le fichier est vide');
        }

        const parsedMessages = parseMessagesFromText(text);
        
        if (parsedMessages.length === 0) {
            throw new Error('Aucun message n\'a pu être analysé depuis le fichier.');
        }

        const storedMessagesRaw = localStorage.getItem('conversation_messages');
        const messages = storedMessagesRaw ? JSON.parse(storedMessagesRaw) : [];

        let maxOrder = 0;
        if (messages.length > 0) {
          maxOrder = Math.max(...messages.map((m: Message) => m.order));
        }
        
        const newMessages: Message[] = parsedMessages.map((msg, index) => ({
            ...msg,
            id: `msg-${Date.now()}-${index}`,
            order: maxOrder + msg.order,
        }));

        const updatedMessages = [...messages, ...newMessages];
        localStorage.setItem('conversation_messages', JSON.stringify(updatedMessages));
        
        toast({
          title: 'Importation réussie',
          description: `${newMessages.length} messages ont été ajoutés à la conversation.`,
        });

        router.push('/analyzer');

      } catch (e: any) {
         setError(e.message || "Erreur lors de l'importation du fichier.");
         toast({
          variant: 'destructive',
          title: "Erreur d'importation",
          description: e.message || "Une erreur est survenue lors de l'importation.",
        });
      } finally {
        setPending(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    }
  };

  const handleClearConversation = () => {
      localStorage.removeItem('conversation_messages');
      localStorage.removeItem('analyzer_filters');
      sessionStorage.removeItem('analyzer_last_selected_id');
      toast({
        title: 'Conversation vidée',
        description: 'Tous les messages ont été supprimés.',
      });
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
       <div className="flex items-center gap-4 mb-4">
        <SidebarTrigger className="md:hidden"/>
        <h1 className="text-xl font-semibold sm:text-2xl">Importer une Conversation</h1>
      </div>
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Importer une conversation</CardTitle>
          <CardDescription>
            Sélectionnez un fichier .txt pour l'analyser. Les nouveaux messages seront ajoutés à la suite de la conversation existante.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="file-upload">Fichier texte (.txt)</Label>
            <div className="relative">
              <Input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".txt"
                className="hidden"
                id="file-upload"
                disabled={pending}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full justify-start text-left font-normal"
                disabled={pending}
              >
                {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" /> }
                {fileName || 'Sélectionner un fichier'}
              </Button>
            </div>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          </div>
          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
            <p className="font-semibold">Comment ça marche ?</p>
            <p>L'application identifie les messages en se basant sur les lignes qui commencent par "Jean Marc" ou "Gemini". Tout le texte qui suit est attribué à cet auteur, jusqu'au prochain marqueur.</p>
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-lg border-destructive/50">
        <CardHeader>
            <CardTitle>Zone de danger</CardTitle>
            <CardDescription>
                Cette action est irréversible et supprimera toute la conversation de votre navigateur.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={pending}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Vider la conversation
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Cette action est irréversible. Tous les messages et filtres seront définitivement supprimés de votre navigateur.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearConversation}>Continuer</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
