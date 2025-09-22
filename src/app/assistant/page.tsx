'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  Loader2,
  Sparkles,
  Check,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import type { AnalyzeNoteOutput } from '@/ai/flows/analyze-note';
import { analyzeNote } from './actions';
import { CodeBlock } from '@/components/ui/code-block';
import { ScrollArea } from '@/components/ui/scroll-area';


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
  
  // State for analysis modal
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeNoteOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editableNote, setEditableNote] = useState('');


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
  
  const handleCopyToClipboard = (textToCopy: string, successMessage: string) => {
    if (!textToCopy) {
         toast({
            variant: 'destructive',
            title: 'Rien à copier',
            description: 'La zone de texte est vide.',
        });
        return;
    }
    navigator.clipboard.writeText(textToCopy);
    toast({ title: 'Copié !', description: successMessage });
  }

  const handleMainCopy = () => {
    handleCopyToClipboard(transcription, 'La transcription a été copiée dans le presse-papiers.');
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  }

  const handleClearText = () => {
      setTranscription('');
      setInputText('');
      toast({ title: 'Effacé', description: 'Le contenu a été effacé.' });
  }
  
  const openAnalysisModal = () => {
    if (!transcription.trim()) {
      toast({
        variant: 'destructive',
        title: 'Aucun texte à analyser',
        description: 'Veuillez d\'abord transcrire ou taper du texte.',
      });
      return;
    }
    setEditableNote(transcription);
    setAnalysisResult(null);
    setIsAnalysisModalOpen(true);
  };
  
  const handleAnalyzeAction = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeNote(editableNote);
      setAnalysisResult(result);
      toast({ title: 'Analyse terminée !' });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erreur d\'analyse',
        description: error.message || 'Une erreur est survenue.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveNote = async () => {
    if (!transcription.trim()) {
      toast({
        variant: 'destructive',
        title: 'Rien à enregistrer',
        description: 'La zone de texte est vide.',
      });
      return;
    }
    setIsSaving(true);
    try {
      const existingNotesRaw = localStorage.getItem('saved_notes');
      const existingNotes = existingNotesRaw ? JSON.parse(existingNotesRaw) : [];
      const newNote = {
        id: `note-${Date.now()}`,
        content: transcription,
        createdAt: new Date().toISOString(),
        title: `Note du ${new Date().toLocaleDateString('fr-FR')}`
      };
      const updatedNotes = [...existingNotes, newNote];
      localStorage.setItem('saved_notes', JSON.stringify(updatedNotes));

      toast({
        title: 'Note enregistrée !',
        description: `La note a été sauvegardée localement.`,
      });
      handleClearText();
    } catch (error: any) {
       toast({
        variant: 'destructive',
        title: 'Erreur d\'enregistrement',
        description: error.message || 'Une erreur est survenue lors de la sauvegarde locale.',
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleManageNotes = () => {
    toast({
      title: 'Bientôt disponible !',
      description: 'La gestion des notes sera implémentée prochainement.',
    });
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
                  <Button variant="outline" onClick={openAnalysisModal} disabled={!transcription.trim()}><FileEdit className="mr-2 h-4 w-4" />Édition &amp; Analyse</Button>
                  <Button variant="outline" onClick={handleMainCopy} disabled={!transcription.trim()}>
                    <Copy className="mr-2 h-4 w-4" />
                    {hasCopied ? 'Copié !' : 'Copier le texte'}
                  </Button>
                  <Button variant="outline" onClick={handleManageNotes}><Book className="mr-2 h-4 w-4" />Gérer les notes</Button>
                  <Button variant="secondary" onClick={handleSaveNote} disabled={isSaving || !transcription.trim()}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Enregistrer
                  </Button>
                  <Button variant="destructive" onClick={handleClearText} disabled={!transcription.trim()}><Trash2 className="mr-2 h-4 w-4" />Effacer</Button>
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
      
      <Dialog open={isAnalysisModalOpen} onOpenChange={setIsAnalysisModalOpen}>
        <DialogContent className="max-w-4xl h-[90vh]">
          <DialogHeader>
            <DialogTitle>Édition et Analyse IA</DialogTitle>
            <DialogDescription>
              Modifiez votre note ci-dessous, puis cliquez sur "Analyser" pour obtenir un résumé, des actions et une version corrigée par l'IA.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 overflow-hidden">
            <div className="flex flex-col gap-4">
              <Label htmlFor="editable-note" className="font-semibold">Votre Note</Label>
              <Textarea
                id="editable-note"
                value={editableNote}
                onChange={(e) => setEditableNote(e.target.value)}
                className="flex-1 text-base"
                placeholder="Votre texte à analyser..."
              />
              <Button onClick={handleAnalyzeAction} disabled={isAnalyzing || !editableNote.trim()}>
                {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                Analyser avec l'IA
              </Button>
            </div>
            
            <ScrollArea className="h-full">
              <div className="space-y-6 pr-4">
                {isAnalyzing && !analysisResult && (
                  <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p>Analyse en cours...</p>
                    <p className="text-sm text-center">L'IA est en train de lire et de traiter votre note.</p>
                  </div>
                )}
                {analysisResult && (
                  <div className="space-y-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center justify-between">
                          Titre suggéré
                          <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult.title, 'Titre copié !')}>
                            <Copy className="h-4 w-4" />
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>{analysisResult.title}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                         <CardTitle className="text-lg flex items-center justify-between">
                          Résumé
                           <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult.summary, 'Résumé copié !')}>
                            <Copy className="h-4 w-4" />
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed">{analysisResult.summary}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                         <CardTitle className="text-lg flex items-center justify-between">
                          Actions à entreprendre
                           <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult.actionItems.join('\n'), 'Actions copiées !')}>
                            <Copy className="h-4 w-4" />
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {analysisResult.actionItems.length > 0 ? (
                          <ul className="space-y-2 list-disc pl-5 text-sm">
                            {analysisResult.actionItems.map((item, index) => <li key={index}>{item}</li>)}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">Aucune action claire n'a été identifiée.</p>
                        )}
                      </CardContent>
                    </Card>
                    <Card>
                       <CardHeader>
                         <CardTitle className="text-lg flex items-center justify-between">
                          Texte Corrigé
                           <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult.correctedText, 'Texte corrigé copié !')}>
                            <Copy className="h-4 w-4" />
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{analysisResult.correctedText}</p>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            </ScrollArea>

          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">Fermer</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
