
'use client';

import { useState, useEffect, useRef, Suspense, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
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
  Loader2,
  Sparkles,
  ArrowLeft,
  Check,
  CheckCircle,
  Scissors,
  X
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import type { AnalyzeNoteOutput, AnalyzeNoteTask } from '@/ai/flows/analyze-note';
import { analyzeNote } from './actions';
import { continueChat } from './chat-actions';
import { ScrollArea } from '@/components/ui/scroll-area';
import { NotesManager } from './notes-manager';
import type { ChatMessage } from './chat-types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';


// Déclaration pour l'API SpeechRecognition qui peut ne pas être dans les types standard
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

function AssistantChat() {
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [userPrompt, setUserPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();

    // Speech Recognition states
    const [isRecording, setIsRecording] = useState(false);
    const [isApiAvailable, setIsApiAvailable] = useState(false);
    const recognitionRef = useRef<any>(null);

    // Setup Speech Recognition
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognitionAPI) {
                setIsApiAvailable(true);
                const recognition = new SpeechRecognitionAPI();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'fr-FR';

                recognition.onstart = () => setIsRecording(true);
                recognition.onend = () => setIsRecording(false);
                recognition.onerror = (event: any) => {
                    if (event.error === 'aborted') {
                        // This is a normal event when the user stops the recording, so we don't log it as an error.
                        return;
                    }
                    console.error('Speech recognition error', event.error);
                    setIsRecording(false);
                };

                recognition.onresult = (event: any) => {
                    let interimTranscript = '';
                    let finalTranscript = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscript += event.results[i][0].transcript;
                        } else {
                            interimTranscript += event.results[i][0].transcript;
                        }
                    }
                     setUserPrompt(prev => (finalTranscript ? prev + finalTranscript : interimTranscript));
                };

                recognitionRef.current = recognition;
            } else {
                setIsApiAvailable(false);
            }
        }
    }, []);

    const handleMicClick = () => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isRecording) {
            recognition.stop();
        } else {
            recognition.start();
        }
    };


    // Load history from localStorage
    useEffect(() => {
        try {
            const storedHistory = localStorage.getItem('assistant_chat_history');
            if (storedHistory) {
                setChatHistory(JSON.parse(storedHistory));
            }
        } catch (error) {
            // This is a non-critical error, so we don't show a toast.
            console.error("Failed to load chat history from localStorage", error);
        }
    }, []);

    // Scroll to bottom when new messages are added
    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight });
        }
        // Save history to localStorage
        try {
            localStorage.setItem('assistant_chat_history', JSON.stringify(chatHistory));
        } catch (error) {
            // Non-critical
            console.error("Failed to save chat history to localStorage", error);
        }
    }, [chatHistory]);

    const handleSendMessage = async () => {
        if (!userPrompt.trim()) return;

        const newUserMessage: ChatMessage = { role: 'user', content: userPrompt };
        const currentChatHistory = [...chatHistory, newUserMessage];
        
        setChatHistory(currentChatHistory);
        const currentPrompt = userPrompt;
        setUserPrompt('');
        setIsLoading(true);

        try {
            const response = await continueChat({
                history: chatHistory, 
                prompt: currentPrompt,
            });

            const modelMessage: ChatMessage = { role: 'model', content: response.content };
            setChatHistory(prev => [...prev, modelMessage]);

        } catch (error: any) {
            const errorMessage = "Une erreur est survenue. L'IA n'a pas pu répondre.";
            setChatHistory(prev => [...prev, { role: 'model', content: errorMessage }]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleClearChat = () => {
        setChatHistory([]);
        localStorage.removeItem('assistant_chat_history');
    };

    return (
        <Card>
            <CardContent className="pt-6">
                <div className="flex h-[60vh] flex-col">
                    <ScrollArea className="flex-1 pr-4" ref={scrollAreaRef}>
                        <div className="space-y-6">
                             {chatHistory.length === 0 && (
                                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground pt-16">
                                    <Sparkles className="h-10 w-10 mb-4" />
                                    <h3 className="text-lg font-semibold">Commencez la conversation</h3>
                                    <p>Posez une question à l'assistant pour démarrer.</p>
                                </div>
                            )}
                            {chatHistory.map((message, index) => (
                                <div key={index} className={cn("flex items-start gap-4", message.role === 'user' && "justify-end")}>
                                     {message.role === 'model' && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>IA</AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div className={cn(
                                        "max-w-[75%] rounded-lg p-3 text-sm",
                                        message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                                    )}>
                                        <p className="whitespace-pre-wrap">{message.content}</p>
                                    </div>
                                    {message.role === 'user' && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>VOUS</AvatarFallback>
                                        </Avatar>
                                    )}
                                </div>
                            ))}
                             {isLoading && (
                                <div className="flex items-start gap-4">
                                     <Avatar className="h-8 w-8">
                                        <AvatarFallback>IA</AvatarFallback>
                                    </Avatar>
                                    <div className="bg-muted rounded-lg p-3">
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                    <div className="mt-4 flex items-center gap-2">
                         <Button size="icon" variant={isRecording ? 'destructive' : 'outline'} onClick={handleMicClick} disabled={!isApiAvailable}>
                            {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                            <span className="sr-only">Enregistrer un message</span>
                        </Button>
                        <Textarea
                            value={userPrompt}
                            onChange={(e) => setUserPrompt(e.target.value)}
                            placeholder={isRecording ? "En écoute..." : "Écrivez votre message ici..."}
                            className="min-h-0 flex-1 resize-none"
                            rows={1}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendMessage();
                                }
                            }}
                            disabled={isLoading}
                        />
                        <Button onClick={handleSendMessage} disabled={isLoading || !userPrompt.trim()}>
                            <Send className="mr-2 h-4 w-4" />
                            Envoyer
                        </Button>
                        <Button onClick={handleClearChat} variant="outline" size="icon" disabled={chatHistory.length === 0 || isLoading}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Vider la conversation</span>
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}


function AssistantPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const noteId = searchParams.get('id');
  const messageId = searchParams.get('message_id');
  const noteContentFromQuery = searchParams.get('note_content');
  
  const [transcription, setTranscription] = useState('');
  const [inputText, setInputText] = useState('');
  const [isLiveTranscription, setIsLiveTranscription] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isApiAvailable, setIsApiAvailable] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const [autoCopyEnabled, setAutoCopyEnabled] = useState(false);
  
  // State for analysis modal
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<Partial<AnalyzeNoteOutput>>({});
  const [activeAnalysisTab, setActiveAnalysisTab] = useState('corrected');
  const [analyzingTasks, setAnalyzingTasks] = useState<AnalyzeNoteTask[]>([]);
  const [copiedStates, setCopiedStates] = useState({ title: false, corrected: false, summary: false, details: false });

  const [isNotesManagerOpen, setIsNotesManagerOpen] = useState(false);
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null);


  const recognitionRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

   useEffect(() => {
    if (noteId) {
       setCurrentNoteId(noteId);
       const storedNotesRaw = localStorage.getItem('saved_notes');
       if (storedNotesRaw) {
           const notes = JSON.parse(storedNotesRaw);
           const noteToLoad = notes.find((n: any) => n.id === noteId);
           if (noteToLoad) {
               setTranscription(noteToLoad.content);
           }
       }
    } else if (messageId) {
       const storedMessagesRaw = localStorage.getItem('conversation_messages');
       if (storedMessagesRaw) {
           const messages = JSON.parse(storedMessagesRaw);
           const messageToLoad = messages.find((m: any) => m.id === messageId);
           if (messageToLoad) {
               setTranscription(messageToLoad.content);
           }
       }
    } else if (noteContentFromQuery) {
        setTranscription(decodeURIComponent(noteContentFromQuery));
    }
  }, [noteId, messageId, noteContentFromQuery, router, toast]);
  
  // Load and save preferences from localStorage
  useEffect(() => {
    const savedLivePref = localStorage.getItem('assistant_live_transcription_enabled');
    if (savedLivePref !== null) {
      setIsLiveTranscription(JSON.parse(savedLivePref));
    }
    const savedAutoCopyPref = localStorage.getItem('assistant_auto_copy_enabled');
    if (savedAutoCopyPref !== null) {
        setAutoCopyEnabled(JSON.parse(savedAutoCopyPref));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('assistant_live_transcription_enabled', JSON.stringify(isLiveTranscription));
  }, [isLiveTranscription]);
  
  useEffect(() => {
    localStorage.setItem('assistant_auto_copy_enabled', JSON.stringify(autoCopyEnabled));
  }, [autoCopyEnabled]);
  

  const insertTextAtCursor = useCallback((textToInsert: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    
    setTranscription(currentText => {
        let newText;
        // Rule 1: If text is selected, replace it.
        if (start !== end) {
            const selectedText = currentText.substring(start, end);
            let textWithSuffix = textToInsert;

            // If the original selection ended with a space, preserve it.
            if (selectedText.endsWith(' ')) {
                textWithSuffix += ' ';
            }

            newText = currentText.substring(0, start) + textWithSuffix + currentText.substring(end);
            
            // Schedule cursor update
            setTimeout(() => {
                if (textareaRef.current) {
                    const newCursorPosition = start + textWithSuffix.length;
                    textareaRef.current.selectionStart = newCursorPosition;
                    textareaRef.current.selectionEnd = newCursorPosition;
                }
            }, 0);
        } else {
            // Rule 2: If no text is selected, insert at cursor with conditional spacing.
            let textWithSpaces = textToInsert;
            const prevChar = currentText[start - 1];
            const nextChar = currentText[start];
            
            // Add space before if needed
            if (prevChar && !/\s/.test(prevChar)) {
                textWithSpaces = ' ' + textWithSpaces;
            }
            
            // Add space after if needed
            if (nextChar && !/\s/.test(nextChar)) {
                textWithSpaces = textWithSpaces + ' ';
            }

            newText = currentText.substring(0, start) + textWithSpaces + currentText.substring(start);
            
            // Schedule cursor update after state has been set
            setTimeout(() => {
                if(textareaRef.current) {
                    const newCursorPosition = start + textWithSpaces.length;
                    textareaRef.current.selectionStart = newCursorPosition;
                    textareaRef.current.selectionEnd = newCursorPosition;
                }
            }, 0);
        }

        if (autoCopyEnabled) {
          if (document.hasFocus()) {
            navigator.clipboard.writeText(newText);
            // Use setTimeout to avoid state update during render
            setTimeout(() => {
              // toast({ title: "Copié dans le presse-papiers" });
            }, 0);
          }
        }

        return newText;
    });
  }, [autoCopyEnabled]);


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
          // toast({ title: 'La transcription a commencé.' });
        };

        recognition.onend = () => {
          setIsRecording(false);
          if (recognition.continuous && isLiveTranscription) {
            // Ne pas notifier si c'est juste une pause
          } else {
             // toast({ title: 'Transcription terminée.' });
          }
        };

        recognition.onerror = (event: any) => {
          if (event.error === 'aborted') {
            return;
          }
          setIsRecording(false);
          // toast({
          //   variant: 'destructive',
          //   title: 'Erreur de transcription',
          //   description: event.error === 'not-allowed' ? 'Accès au microphone refusé.' : `Erreur: ${event.error}`,
          // });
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
          
          const correctedFinalTranscript = finalTranscript.replace(/\bcommode\b/gi, 'commande');
          const correctedInterimTranscript = interimTranscript.replace(/\bcommode\b/gi, 'commande');

          setInputText(correctedInterimTranscript);
          if (correctedFinalTranscript) {
             insertTextAtCursor(correctedFinalTranscript.trim());
             setInputText('');
          }
        };

        recognitionRef.current = recognition;
      } else {
        setIsApiAvailable(false);
        // toast({
        //     variant: 'destructive',
        //     title: 'API non supportée',
        //     description: 'La reconnaissance vocale n\'est pas supportée par votre navigateur.',
        // });
      }
    }
  }, [isLiveTranscription, insertTextAtCursor]);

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
        insertTextAtCursor(inputText.trim());
        setInputText('');
    }
  };
  
  const handleCopyToClipboard = (textToCopy: string | undefined, type: 'title' | 'corrected' | 'summary' | 'details') => {
    if (!textToCopy) {
        //  toast({
        //     variant: 'destructive',
        //     title: 'Rien à copier',
        //     description: 'Le contenu est vide.',
        // });
        return;
    }
    navigator.clipboard.writeText(textToCopy);
    setCopiedStates(prev => ({ ...prev, [type]: true }));
    setTimeout(() => setCopiedStates(prev => ({ ...prev, [type]: false })), 2000);
  }

  const handleMainCopy = () => {
    const textarea = textareaRef.current;
    if (!textarea || !transcription) {
      // toast({ variant: 'destructive', title: 'Rien à copier' });
      return;
    }

    const textToCopy =
      textarea.value.substring(textarea.selectionStart, textarea.selectionEnd) || transcription;

    if (!textToCopy) {
      // toast({ variant: 'destructive', title: 'Rien à copier' });
      return;
    }

    navigator.clipboard.writeText(textToCopy);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handleCutText = () => {
    const textarea = textareaRef.current;
    if (!textarea || !transcription) {
      // toast({ variant: 'destructive', title: 'Rien à couper' });
      return;
    }

    const { selectionStart, selectionEnd } = textarea;
    const hasSelection = selectionStart !== selectionEnd;
    const textToCopy = hasSelection
      ? textarea.value.substring(selectionStart, selectionEnd)
      : transcription;
    
    navigator.clipboard.writeText(textToCopy);

    if (hasSelection) {
      setTranscription(
        transcription.substring(0, selectionStart) + transcription.substring(selectionEnd)
      );
    } else {
      setTranscription('');
    }
    
    // toast({ title: 'Coupé !', description: 'Le texte a été copié et effacé.' });
  };

  const handleClearText = () => {
    const textarea = textareaRef.current;
     if (!textarea || !transcription) {
      // toast({ variant: 'destructive', title: 'Rien à effacer' });
      return;
    }

    const { selectionStart, selectionEnd } = textarea;
    const hasSelection = selectionStart !== selectionEnd;

    if (hasSelection) {
        setTranscription(
            transcription.substring(0, selectionStart) + transcription.substring(selectionEnd)
        );
        // toast({ title: 'Sélection effacée', description: 'Le texte sélectionné a été effacé.' });
    } else {
        setTranscription('');
        setInputText('');
        router.replace('/assistant', { scroll: false });
        setCurrentNoteId(null);
        setAnalysisResult({});
        // toast({ title: 'Effacé', description: 'Le contenu a été effacé.' });
    }
  }

  const runAnalysis = useCallback(async (tasksToRun: AnalyzeNoteTask[]) => {
    if (tasksToRun.length === 0 || !transcription.trim()) return;

    setAnalyzingTasks(prev => [...new Set([...prev, ...tasksToRun])]);
    try {
      const baseTextForAnalysis = analysisResult?.correctedText || transcription;

      const result = await analyzeNote({
        noteContent: transcription,
        tasks: tasksToRun,
        baseText: baseTextForAnalysis,
      });

      if (result) {
        setAnalysisResult(prev => ({ ...prev, ...result }));
      }

    } catch (error: any) {
        // toast({
        //     variant: 'destructive',
        //     title: 'Erreur d\'analyse',
        //     description: error.message || 'Une erreur est survenue.',
        // });
    } finally {
        setAnalyzingTasks(prev => prev.filter(t => !tasksToRun.includes(t)));
    }
  }, [transcription, analysisResult.correctedText]);

  const openAnalysisModal = async () => {
    if (!transcription.trim()) {
    //   toast({
    //     variant: 'destructive',
    //     title: 'Aucun texte à analyser',
    //     description: 'Veuillez d\'abord transcrire ou taper du texte.',
    //   });
      return;
    }
    // Reset results and set the initial state for the modal
    setAnalysisResult({});
    setAnalyzingTasks([]);
    setCopiedStates({ title: false, corrected: false, summary: false, details: false });
    setActiveAnalysisTab('corrected');
    setIsAnalysisModalOpen(true);

    // Only run the 'correct' task on open
    runAnalysis(['correct']);
  };

  const handleTabChange = (tab: string) => {
    setActiveAnalysisTab(tab);
    // If the data for the tab isn't there and isn't already being fetched, fetch it.
    if (tab === 'title' && !analysisResult.title && !analyzingTasks.includes('title')) {
        runAnalysis(['title']);
    } else if (tab === 'summary' && !analysisResult.conciseSummary && !analyzingTasks.includes('summarize')) {
        runAnalysis(['summarize']);
    } else if (tab === 'details' && !analysisResult.detailedDescription && !analyzingTasks.includes('describe')) {
        runAnalysis(['describe']);
    }
  };
  
  const handleSaveNote = async () => {
    if (!transcription.trim()) {
    //   toast({
    //     variant: 'destructive',
    //     title: 'Rien à enregistrer',
    //     description: 'La zone de texte est vide.',
    //   });
      return;
    }
    
    setAnalyzingTasks(prev => [...prev, 'save']);
    try {
        let title = analysisResult.title;
        if (!title) {
            const titleResult = await analyzeNote({
                noteContent: transcription,
                tasks: ['title'],
                baseText: transcription,
            });
            title = titleResult.title || `Note du ${new Date().toLocaleDateString('fr-FR')}`;
            setAnalysisResult(prev => ({...prev, title}));
        }
        
        const existingNotesRaw = localStorage.getItem('saved_notes');
        let existingNotes = existingNotesRaw ? JSON.parse(existingNotesRaw) : [];
        
        if (currentNoteId) {
            // Update existing note
            existingNotes = existingNotes.map((note: any) => 
                note.id === currentNoteId ? { ...note, title, content: transcription, createdAt: new Date().toISOString() } : note
            );
            // toast({
            //   title: 'Note mise à jour !',
            //   description: `La note "${title}" a été mise à jour.`,
            // });
        } else {
            // Create new note
            const newNote = {
              id: `note-${Date.now()}`,
              content: transcription,
              createdAt: new Date().toISOString(),
              title: title,
            };
            existingNotes = [...existingNotes, newNote];
            setCurrentNoteId(newNote.id);
            router.replace(`/assistant?id=${newNote.id}`, { scroll: false });
            // toast({
            //   title: 'Note enregistrée !',
            //   description: `La note "${title}" a été sauvegardée localement.`,
            // });
        }
        
        localStorage.setItem('saved_notes', JSON.stringify(existingNotes));

    } catch (error: any) {
    //    toast({
    //     variant: 'destructive',
    //     title: 'Erreur d\'enregistrement',
    //     description: error.message || 'Une erreur est survenue lors de la sauvegarde de la note.',
    //   });
    } finally {
      setAnalyzingTasks(prev => prev.filter(t => t !== 'save'));
    }
  };
  
   const handleValidateAndReplace = () => {
    let contentToReplace: string | undefined = '';
    // let toastMessage = '';

    switch (activeAnalysisTab) {
      case 'title':
        contentToReplace = analysisResult?.title;
        // toastMessage = 'Transcription remplacée par le titre.';
        break;
      case 'corrected':
        contentToReplace = analysisResult?.correctedText;
        // toastMessage = 'Transcription remplacée par le texte corrigé.';
        break;
      case 'summary':
        contentToReplace = analysisResult?.conciseSummary;
        // toastMessage = 'Transcription remplacée par le résumé.';
        break;
      case 'details':
        contentToReplace = analysisResult?.detailedDescription;
        // toastMessage = 'Transcription remplacée par le descriptif détaillé.';
        break;
    }

    if (contentToReplace) {
      setTranscription(contentToReplace);
      setIsAnalysisModalOpen(false);
    //   toast({
    //     title: 'Validation réussie',
    //     description: toastMessage,
    //   });
    } else {
        // toast({
        //     variant: 'destructive',
        //     title: 'Aucun contenu à valider',
        //     description: "Le contenu de cet onglet est vide ou en cours de génération."
        // })
    }
  };
  
  const handleLoadNoteContent = (note: any) => {
    setTranscription(note.content);
    setCurrentNoteId(note.id);
    router.replace(`/assistant?id=${note.id}`, { scroll: false });
    setAnalysisResult({}); // Clear previous analysis results
    setIsNotesManagerOpen(false);
    // toast({
    //   title: 'Note chargée',
    //   description: 'Le contenu de la note a été chargé dans la zone de transcription.',
    // });
  };

  
  const isAnalyzing = (task: AnalyzeNoteTask) => analyzingTasks.includes(task);

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Assistant IA</h1>
         <Button asChild variant="outline">
            <Link href="/analyzer">
                <ArrowLeft className="mr-2 h-4 w-4" /> Retour à l'analyseur
            </Link>
        </Button>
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
                 <div className="flex items-center space-x-2">
                    <Switch
                        id="auto-copy"
                        checked={autoCopyEnabled}
                        onCheckedChange={setAutoCopyEnabled}
                    />
                    <Label htmlFor="auto-copy">Copie auto.</Label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={openAnalysisModal} disabled={!transcription.trim() || analyzingTasks.length > 0}><Sparkles className="mr-2 h-4 w-4" />Analyse IA</Button>
                  <Button variant="outline" onClick={handleMainCopy} disabled={!transcription.trim()}>
                    <Copy className="mr-2 h-4 w-4" />
                    {hasCopied ? 'Copié !' : 'Copier'}
                  </Button>
                   <Button variant="outline" onClick={handleCutText} disabled={!transcription.trim()}>
                    <Scissors className="mr-2 h-4 w-4" />
                    Couper
                  </Button>
                  <Button variant="outline" asChild><Link href="/notes"><Book className="mr-2 h-4 w-4" />Gérer les notes</Link></Button>
                  <Button variant="secondary" onClick={handleSaveNote} disabled={isAnalyzing('save') || !transcription.trim()}>
                    {isAnalyzing('save') ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {currentNoteId ? 'Mettre à jour' : 'Enregistrer'}
                  </Button>
                  <Button variant="destructive" onClick={handleClearText} disabled={!transcription.trim()}><Trash2 className="mr-2 h-4 w-4" />Effacer</Button>
                </div>
              </div>
               <div className="relative">
                <Textarea
                    ref={textareaRef}
                    value={transcription}
                    onChange={(e) => setTranscription(e.target.value)}
                    placeholder="La transcription de votre mémo vocal ou votre texte apparaîtra ici..."
                    className="min-h-[300px] text-base"
                />
              </div>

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
          <AssistantChat />
        </TabsContent>
      </Tabs>
      
      {isAnalysisModalOpen && (
          <Card className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-3xl shadow-2xl border bg-background">
              <CardHeader>
                  <div className="flex items-center justify-between">
                      <CardTitle>Analyse par l'IA</CardTitle>
                      <Button variant="ghost" size="icon" onClick={() => setIsAnalysisModalOpen(false)}>
                          <X className="h-4 w-4" />
                      </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    L'IA corrige votre texte puis, à votre demande, peut en générer un titre, un résumé ou une description détaillée.
                  </p>
              </CardHeader>
              <CardContent>
                  <Tabs value={activeAnalysisTab} onValueChange={handleTabChange} className="w-full">
                      <TabsList className="grid w-full grid-cols-4">
                          <TabsTrigger value="corrected">Texte Corrigé</TabsTrigger>
                          <TabsTrigger value="title">Titre</TabsTrigger>
                          <TabsTrigger value="summary">Résumé</TabsTrigger>
                          <TabsTrigger value="details">Détails</TabsTrigger>
                      </TabsList>
                      <TabsContent value="corrected">
                          <Card>
                              <CardHeader>
                                  <CardTitle className="text-lg flex items-center justify-between">
                                      Texte Corrigé
                                      <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult?.correctedText, 'corrected')} disabled={!analysisResult?.correctedText || copiedStates.corrected}>
                                          {copiedStates.corrected ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                      </Button>
                                  </CardTitle>
                              </CardHeader>
                              <CardContent>
                                  <ScrollArea className="h-48">
                                      {isAnalyzing('correct') ? (
                                          <div className="flex items-center justify-center h-full text-muted-foreground"> <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Correction en cours...</div>
                                      ) : analysisResult?.correctedText ? (
                                          <p className="text-sm leading-relaxed whitespace-pre-wrap pr-4">{analysisResult.correctedText}</p>
                                      ) : (
                                          <div className="flex items-center justify-center h-full text-muted-foreground">Aucune correction disponible.</div>
                                      )}
                                  </ScrollArea>
                              </CardContent>
                          </Card>
                      </TabsContent>
                      <TabsContent value="title">
                          <Card>
                              <CardHeader>
                                  <CardTitle className="text-lg flex items-center justify-between">
                                      Titre
                                      <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult?.title, 'title')} disabled={!analysisResult?.title || copiedStates.title}>
                                          {copiedStates.title ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                      </Button>
                                  </CardTitle>
                              </CardHeader>
                              <CardContent>
                                  <div className="h-48">
                                      {isAnalyzing('title') ? (
                                          <div className="flex items-center justify-center h-full text-muted-foreground"> <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Génération du titre...</div>
                                      ) : analysisResult?.title ? (
                                          <p className="font-semibold text-base">{analysisResult.title}</p>
                                      ) : (
                                          <div className="flex items-center justify-center h-full text-muted-foreground">Cliquez sur l'onglet pour générer le titre.</div>
                                      )}
                                  </div>
                              </CardContent>
                          </Card>
                      </TabsContent>
                      <TabsContent value="summary">
                          <Card>
                              <CardHeader>
                                  <CardTitle className="text-lg flex items-center justify-between">
                                      Résumé Concis
                                      <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult?.conciseSummary, 'summary')} disabled={!analysisResult?.conciseSummary || copiedStates.summary}>
                                          {copiedStates.summary ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                      </Button>
                                  </CardTitle>
                              </CardHeader>
                              <CardContent>
                                  <ScrollArea className="h-48">
                                      {isAnalyzing('summarize') ? (
                                          <div className="flex items-center justify-center h-full text-muted-foreground"> <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Génération du résumé...</div>
                                      ) : analysisResult?.conciseSummary ? (
                                          <p className="text-sm leading-relaxed whitespace-pre-wrap pr_4">{analysisResult.conciseSummary}</p>
                                      ) : (
                                          <div className="flex items-center justify-center h-full text-muted-foreground">Cliquez sur l'onglet pour générer le résumé.</div>
                                      )}
                                  </ScrollArea>
                              </CardContent>
                          </Card>
                      </TabsContent>
                      <TabsContent value="details">
                          <Card>
                              <CardHeader>
                                  <CardTitle className="text-lg flex items-center justify-between">
                                      Descriptif Détaillé
                                      <Button size="icon" variant="ghost" onClick={() => handleCopyToClipboard(analysisResult?.detailedDescription, 'details')} disabled={!analysisResult?.detailedDescription || copiedStates.details}>
                                          {copiedStates.details ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                      </Button>
                                  </CardTitle>
                              </CardHeader>
                              <CardContent>
                                  <ScrollArea className="h-48">
                                      {isAnalyzing('describe') ? (
                                          <div className="flex items-center justify-center h-full text-muted-foreground"> <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Génération de la description...</div>
                                      ) : analysisResult?.detailedDescription ? (
                                          <div className="text-sm leading-relaxed whitespace-pre-wrap pr-4" dangerouslySetInnerHTML={{ __html: analysisResult.detailedDescription.replace(/\n/g, '<br />') }} />
                                      ) : (
                                          <div className="flex items-center justify-center h-full text-muted-foreground">Cliquez sur l'onglet pour générer le descriptif.</div>
                                      )}
                                  </ScrollArea>
                              </CardContent>
                          </Card>
                      </TabsContent>
                  </Tabs>
              </CardContent>
              <CardFooter className="gap-2 sm:justify-end">
                  <Button type="button" variant="secondary" onClick={() => setIsAnalysisModalOpen(false)}>Fermer</Button>
                  <Button type="button" onClick={handleValidateAndReplace}>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Valider et remplacer
                  </Button>
              </CardFooter>
          </Card>
      )}
    </div>
  );
}

export default function AssistantPage() {
    return (
        <Suspense fallback={<div className="flex justify-center items-center min-h-[50vh]"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>}>
            <AssistantPageContent />
        </Suspense>
    );
}

