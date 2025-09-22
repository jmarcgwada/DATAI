
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileEdit,
  Copy,
  Book,
  Save,
  Trash2,
  Mic,
  MicOff,
  Send,
  ArrowLeft,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Déclaration pour l'API SpeechRecognition qui peut ne pas être dans les types standard
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function AssistantPage() {
  const [transcription, setTranscription] = useState('');
  const [inputText, setInputText] = useState('');
  const [isLiveTranscription, setIsLiveTranscription] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isApiAvailable, setIsApiAvailable] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognitionAPI) {
        setIsApiAvailable(true);
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'fr-FR';

        recognition.onstart = () => {
          setIsRecording(true);
          toast({ title: 'La transcription a commencé.' });
        };

        recognition.onend = () => {
          setIsRecording(false);
          if (recognition.continuous && isLiveTranscription) {
            // Ne pas notifier si c'est juste une pause
          } else {
             toast({ title: 'Transcription terminée.' });
          }
        };

        recognition.onerror = (event: any) => {
          setIsRecording(false);
          toast({
            variant: 'destructive',
            title: 'Erreur de transcription',
            description: event.error === 'not-allowed' ? 'Accès au microphone refusé.' : `Erreur: ${event.error}`,
          });
        };

        recognition.onresult = (event: any) => {
          let finalTranscript = '';
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          setInputText(interimTranscript);
          if (finalTranscript) {
             setTranscription(prev => prev ? `${prev}\n${finalTranscript.trim()}` : finalTranscript.trim());
             setInputText('');
          }
        };

        recognitionRef.current = recognition;
      } else {
        setIsApiAvailable(false);
        toast({
            variant: 'destructive',
            title: 'API non supportée',
            description: 'La reconnaissance vocale n\'est pas supportée par votre navigateur.',
        });
      }
    }
  }, [isLiveTranscription, toast]);

  const handleMicClick = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (isRecording) {
      recognition.stop();
    } else {
      recognition.continuous = isLiveTranscription;
      recognition.start();
    }
  };

  const handleSendText = () => {
    if(inputText.trim()) {
        setTranscription(prev => prev ? `${prev}\n${inputText.trim()}` : inputText.trim());
        setInputText('');
    }
  };
  
  const handleCopyToClipboard = () => {
    if (!transcription) {
         toast({
            variant: 'destructive',
            title: 'Rien à copier',
            description: 'La zone de transcription est vide.',
        });
        return;
    }
    navigator.clipboard.writeText(transcription);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
    toast({ title: 'Copié !', description: 'Le texte a été copié dans le presse-papiers.' });
  }

  const handleClearText = () => {
      setTranscription('');
      setInputText('');
      toast({ title: 'Effacé', description: 'Le contenu a été effacé.' });
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" asChild>
            <Link href="/analyzer">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour à l'analyseur
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground">Outils / Assistant</p>
          <h1 className="text-3xl font-bold">Assistant AI</h1>
        </div>
      </div>
      
      <Tabs defaultValue="transcription">
        <TabsList className="grid w-full grid-cols-2 sm:w-[400px]">
          <TabsTrigger value="transcription">Transcription</TabsTrigger>
          <TabsTrigger value="assistant">Assistant Connecté</TabsTrigger>
        </TabsList>
        <TabsContent value="transcription">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="live-transcription"
                    checked={isLiveTranscription}
                    onCheckedChange={setIsLiveTranscription}
                    disabled={!isApiAvailable}
                  />
                  <Label htmlFor="live-transcription">Transc. directe</Label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline"><FileEdit className="mr-2 h-4 w-4" />Édition & Analyse</Button>
                  <Button variant="outline" onClick={handleCopyToClipboard}>
                    <Copy className="mr-2 h-4 w-4" />
                    {hasCopied ? 'Copié !' : 'Copier le texte'}
                  </Button>
                  <Button variant="outline"><Book className="mr-2 h-4 w-4" />Gérer les notes</Button>
                  <Button variant="secondary"><Save className="mr-2 h-4 w-4" />Enregistrer</Button>
                  <Button variant="destructive" onClick={handleClearText}><Trash2 className="mr-2 h-4 w-4" />Effacer</Button>
                </div>
              </div>
              <Textarea
                value={transcription}
                onChange={(e) => setTranscription(e.target.value)}
                placeholder="La transcription de votre mémo vocal ou votre texte apparaîtra ici..."
                className="min-h-[300px] text-base"
              />
              <div className="relative">
                <Textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Utilisez le micro pour transcrire en direct ou tapez votre texte..."
                  className="pr-24"
                  onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendText();
                      }
                  }}
                />
                <div className="absolute bottom-2 right-2 flex gap-2">
                  <Button size="icon" variant={isRecording ? 'destructive' : 'default'} onClick={handleMicClick} disabled={!isApiAvailable}>
                    {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </Button>
                  <Button size="icon" variant="default" onClick={handleSendText}>
                    <Send className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="assistant">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">L'interface de l'assistant connecté sera disponible ici.</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
