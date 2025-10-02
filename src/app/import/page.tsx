'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, FileUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Message } from '@/app/analyzer/page';

// Helper to parse messages from a text file
const parseMessagesFromText = (text: string): Omit<Message, 'id'>[] => {
    const lines = text.split('\n');
    let currentSpeaker: 'Jean Marc' | 'Gemini' | 'Unknown' = 'Unknown';
    const messageList: Omit<Message, 'id'>[] = [];
    let order = 1;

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

    let messageContent: string[] = [];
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
};

export default function ImportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [pending, setPending] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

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
          maxOrder = Math.max(...messages.map(m => m.order));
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

  return (
    <div className="w-full max-w-xl mx-auto">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Importer une conversation</CardTitle>
          <CardDescription>
            Importez un fichier .txt pour ajouter des messages à la conversation existante.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-0">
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
                {fileName || 'Sélectionner un fichier .txt à importer'}
              </Button>
            </div>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
