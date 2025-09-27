'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { analyzeText, generateProjectPrompt } from './actions';
import { analyzeNote } from '@/app/assistant/actions';
import type { AnalyzeTextOutput } from '@/ai/flows/analyze-text-file';
import type { GenerateProjectPromptOutput } from '@/ai/flows/generate-project-prompt';
import { CodeBlock } from '@/components/ui/code-block';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, FileUp, FileText, PlusCircle, MinusCircle, ChevronDown, Copy, Check, Star, BrainCircuit, Trash2, FileEdit, ArrowUp, CaseUpper, Wand2, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import Link from 'next/link';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';


type TextFilter = {
    id: number;
    mode: 'contains' | 'not-contains';
    value: string;
}

export type Message = {
  id: string;
  speaker: 'Jean Marc' | 'Gemini' | 'Unknown';
  title?: string;
  content: string;
  order: number;
  favorited: boolean;
  checked?: boolean; // For checkbox state
};

// Check for API key availability
const isApiKeyMissing = !process.env.NEXT_PUBLIC_GEMINI_API_KEY;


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


export default function FileAnalyzerPage() {
  const [result, setResult] = useState<AnalyzeTextOutput | null>(null);
  const [pending, setPending] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [speakerFilter, setSpeakerFilter] = useState<'all' | 'Jean Marc' | 'Gemini'>('all');
  const [textFilters, setTextFilters] = useState<TextFilter[]>([{ id: 1, mode: 'contains', value: '' }]);
  const [isUploadCardOpen, setIsUploadCardOpen] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [minMessage, setMinMessage] = useState('');
  const [maxMessage, setMaxMessage] = useState('');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [hasCopiedResult, setHasCopiedResult] = useState(false);
  const [generatingTitleId, setGeneratingTitleId] = useState<string | null>(null);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);



  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Restore selected message and scroll to it
  useEffect(() => {
    const lastSelectedId = sessionStorage.getItem('analyzer_last_selected_id');
    if (lastSelectedId) {
        setSelectedMessageId(lastSelectedId);
        setTimeout(() => {
            const element = document.getElementById(`message-${lastSelectedId}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }
  }, [isLoading]); // Run only after initial loading is complete

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Load state from localStorage on initial render
  useEffect(() => {
    setIsLoading(true);
    try {
      // Load messages
      const storedMessages = localStorage.getItem('conversation_messages');
      if (storedMessages) {
        const parsedMessages = JSON.parse(storedMessages);
        setMessages(parsedMessages);
        if (parsedMessages.length > 0) {
          setIsUploadCardOpen(false);
        }
      }
      
      // Load filters
      const storedFilters = localStorage.getItem('analyzer_filters');
      if (storedFilters) {
        const { speaker, text, min, max, favorites } = JSON.parse(storedFilters);
        if (speaker) setSpeakerFilter(speaker);
        if (text) setTextFilters(text);
        if (min) setMinMessage(min);
        if (max) setMaxMessage(max);
        if (favorites) setShowOnlyFavorites(favorites);
      }

    } catch (error) {
       toast({
          variant: 'destructive',
          title: 'Erreur de chargement local',
          description: "Impossible de charger l'état depuis le localStorage.",
        });
    } finally {
        setIsLoading(false);
    }
  }, [toast]);

  // Persist messages to localStorage whenever they change
  useEffect(() => {
    try {
        if (!isLoading) { // Don't save during initial load
            localStorage.setItem('conversation_messages', JSON.stringify(messages));
        }
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Erreur de sauvegarde locale',
            description: "Impossible de sauvegarder les messages dans le localStorage.",
        });
    }
  }, [messages, isLoading, toast]);

  // Persist filters to localStorage
  const saveFilters = useCallback(() => {
    const filtersToSave = {
        speaker: speakerFilter,
        text: textFilters,
        min: minMessage,
        max: maxMessage,
        favorites: showOnlyFavorites
    };
    localStorage.setItem('analyzer_filters', JSON.stringify(filtersToSave));
  }, [speakerFilter, textFilters, minMessage, maxMessage, showOnlyFavorites]);

  useEffect(() => {
      if (!isLoading) {
        saveFilters();
      }
  }, [saveFilters, isLoading]);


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
      setResult(null);
      
      try {
        setPending(true);
        const text = await file.text();
        if (!text) {
            throw new Error('File is empty');
        }

        const parsedMessages = parseMessagesFromText(text);
        
        if (parsedMessages.length === 0) {
            throw new Error('No messages could be parsed from the file.');
        }

        let maxOrder = 0;
        if (messages.length > 0) {
          maxOrder = Math.max(...messages.map(m => m.order));
        }
        
        const newMessages: Message[] = parsedMessages.map((msg, index) => ({
            ...msg,
            id: `msg-${Date.now()}-${index}`,
            order: maxOrder + msg.order,
        }));

        setMessages(prev => [...prev, ...newMessages]);
        setIsUploadCardOpen(false); 
        toast({
          title: 'Importation réussie',
          description: `${newMessages.length} messages ont été ajoutés à la conversation.`,
        });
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

  const handleRowClick = (id: string) => {
    setSelectedMessageId(id);
    sessionStorage.setItem('analyzer_last_selected_id', id);
  };
  
  const handleCheckChange = (id: string) => {
    setMessages(
      messages.map((msg) =>
        msg.id === id ? { ...msg, checked: !msg.checked } : msg
      )
    );
  };
  
  const handleFavoriteChange = async (id: string) => {
    setMessages(
      messages.map((msg) =>
        msg.id === id ? { ...msg, favorited: !msg.favorited } : msg
      )
    );
  };
  
  const handleGenerateTitle = async (messageId: string, content: string) => {
    setGeneratingTitleId(messageId);
    try {
      const result = await analyzeNote({
        noteContent: content,
        tasks: ['title'],
        baseText: content,
      });

      if (result.title) {
        setMessages(prev =>
          prev.map(msg =>
            msg.id === messageId ? { ...msg, title: result.title } : msg
          )
        );
        toast({
          title: 'Titre généré !',
          description: `Le titre a été ajouté au message.`,
        });
      } else {
        throw new Error('Le titre généré est vide.');
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erreur de génération',
        description: error.message || "Impossible de générer le titre pour ce message.",
      });
    } finally {
      setGeneratingTitleId(null);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    const filteredIds = new Set(filteredMessages.map(m => m.id));
    setMessages(messages.map((msg) => (filteredIds.has(msg.id) ? { ...msg, checked: checked } : msg)));
  };

  async function handleAnalysis() {
    const checkedMessages = messages.filter((msg) => msg.checked);
    if (checkedMessages.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Aucun message coché',
        description: 'Veuillez cocher au moins un message à analyser.',
      });
      return;
    }
      
    const textContent = checkedMessages
      .map((msg) => `${msg.speaker}:\n${msg.content}`)
      .join('\n\n---\n\n');
      
    setPending(true);
    setResult(null);

    try {
      const analysisResult = await analyzeText(textContent);
      setResult(analysisResult);
      setIsResultModalOpen(true);
      toast({
        title: "Analyse terminée",
        description: `L'analyse de ${checkedMessages.length} message(s) est terminée.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: error.message || 'Something went wrong during analysis.',
      });
    } finally {
      setPending(false);
    }
  }

  const handleCopySelection = () => {
    const checkedMessages = messages.filter((msg) => msg.checked);
    if (checkedMessages.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Aucun message coché',
        description: 'Veuillez cocher au moins un message à copier.',
      });
      return;
    }
    const textToCopy = checkedMessages
      .map((msg) => `${msg.speaker}:\n${msg.content}`)
      .join('\n\n---\n\n');
    
    navigator.clipboard.writeText(textToCopy);
    toast({
      title: 'Copié !',
      description: `${checkedMessages.length} message(s) copié(s) dans le presse-papiers.`,
    });
  }

  const handleCopyIndividual = (message: Message) => {
    navigator.clipboard.writeText(message.content);
    setCopiedMessageId(message.id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  }

  const handleCopyResult = () => {
    if (result?.analysis) {
        navigator.clipboard.writeText(result.analysis);
        setHasCopiedResult(true);
        setTimeout(() => setHasCopiedResult(false), 2000);
    }
  }

  const addTextFilter = () => {
    setTextFilters([...textFilters, { id: Date.now(), mode: 'contains', value: '' }]);
  }

  const removeTextFilter = (id: number) => {
    setTextFilters(textFilters.filter(f => f.id !== id));
  }

  const updateTextFilter = (id: number, newFilter: Partial<TextFilter>) => {
    setTextFilters(textFilters.map(f => f.id === id ? { ...f, ...newFilter } : f));
  }
  
  const handleClearConversation = async () => {
      setMessages([]);
      localStorage.removeItem('analyzer_filters'); // Also clear filters
      sessionStorage.removeItem('analyzer_last_selected_id'); // Also clear selection
      setSpeakerFilter('all');
      setTextFilters([{ id: 1, mode: 'contains', value: '' }]);
      setMinMessage('');
      setMaxMessage('');
      setShowOnlyFavorites(false);
      setSelectedMessageId(null);
      toast({
        title: 'Conversation vidée',
        description: 'Tous les messages ont été supprimés.',
      });
      setIsUploadCardOpen(true);
  }

  const handleGeneratePrompt = async () => {
    if (!result?.analysis) return;
    setIsGeneratingPrompt(true);
    setGeneratedPrompt(null);
    try {
      const promptResult = await generateProjectPrompt(result.analysis);
      setGeneratedPrompt(promptResult.prompt);
      setIsResultModalOpen(false); // Close analysis modal
      setIsPromptModalOpen(true); // Open prompt modal
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erreur de génération du prompt',
        description: error.message || 'Une erreur est survenue.',
      });
    } finally {
      setIsGeneratingPrompt(false);
    }
  };


  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const filteredMessages = messages.filter(message => {
    if (showOnlyFavorites && !message.favorited) return false;
    
    const speakerMatch = speakerFilter === 'all' || message.speaker === speakerFilter;
    if (!speakerMatch) return false;

    const min = minMessage ? parseInt(minMessage, 10) : -Infinity;
    const max = maxMessage ? parseInt(maxMessage, 10) : Infinity;
    const messageNumber = message.order;
    const numberMatch = !isNaN(messageNumber) && messageNumber >= min && messageNumber <= max;
    if(!numberMatch) return false;

    return textFilters.every((filter, index) => {
        const value = filter.value.trim();
        // For the first filter, only apply if length is >= 3
        if (index === 0 && value.length > 0 && value.length < 3) {
            return true; 
        }
        if (value === '') return true;
        
        const hasText = message.content.toLowerCase().includes(value.toLowerCase());
        return filter.mode === 'contains' ? hasText : !hasText;
    });
  });
  
  const isAllFilteredChecked = filteredMessages.length > 0 && filteredMessages.every(m => m.checked);
  const isSomeChecked = messages.some(m => m.checked);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-8">
      {isApiKeyMissing && (
        <Alert variant="destructive">
          <Info className="h-4 w-4" />
          <AlertTitle>Clé API manquante</AlertTitle>
          <AlertDescription>
            Les fonctionnalités d'IA sont désactivées. Veuillez fournir une clé API Gemini pour les activer.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex justify-between items-center">
        <p className="text-muted-foreground">Importez, filtrez et analysez vos conversations.</p>
        <div className="flex items-center gap-2">
           <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={messages.length === 0 || pending}>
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
          <Button asChild variant="outline">
            <Link href="/assistant">
              <BrainCircuit className="mr-2 h-4 w-4" />
              Assistant IA
            </Link>
          </Button>
        </div>
      </div>
      <Collapsible open={isUploadCardOpen} onOpenChange={setIsUploadCardOpen}>
        <Card className="shadow-lg">
          <CardHeader>
            <CollapsibleTrigger className="flex w-full items-center justify-between">
              <CardTitle className="text-2xl">Importer une conversation</CardTitle>
              <ChevronDown className={cn("h-6 w-6 transition-transform", isUploadCardOpen && "rotate-180")} />
            </CollapsibleTrigger>
            <CardDescription>
              Importez un fichier .txt pour ajouter des messages à la conversation existante.
            </CardDescription>
          </CardHeader>
          <CollapsibleContent>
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
          </CollapsibleContent>
        </Card>
      </Collapsible>


      {messages.length > 0 && (
        <Card>
            <CardHeader className="sticky top-0 z-10 flex flex-col gap-4 border-b bg-background/95 backdrop-blur">
                <div className="flex flex-row items-center justify-between gap-4 flex-wrap">
                    <CardTitle>Détail de la conversation ({filteredMessages.length} / {messages.length})</CardTitle>
                    <div className="flex gap-2 ml-auto">
                        <Button onClick={handleCopySelection} disabled={!isSomeChecked} variant="secondary">
                           <Copy className="mr-2 h-4 w-4" /> Copier la sélection
                        </Button>
                        <Button onClick={handleAnalysis} disabled={pending || !isSomeChecked || isApiKeyMissing} size="lg">
                            {pending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "Analyser la sélection"}
                        </Button>
                    </div>
                </div>
                <div className="grid grid-cols-3 items-end gap-4">
                    <div className="flex flex-col items-start gap-2">
                         <Label className="font-semibold">Filtrer par :</Label>
                         <div className="flex items-center gap-2">
                            <Select value={speakerFilter} onValueChange={(value) => setSpeakerFilter(value as any)}>
                                <SelectTrigger className="w-full sm:w-[150px]">
                                    <SelectValue placeholder="Auteur" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tous</SelectItem>
                                    <SelectItem value="Jean Marc">Jean Marc</SelectItem>
                                    <SelectItem value="Gemini">Gemini</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button variant={showOnlyFavorites ? "secondary" : "ghost"} onClick={() => setShowOnlyFavorites(!showOnlyFavorites)} className="shrink-0">
                                <Star className={cn("mr-2 h-4 w-4", showOnlyFavorites && "fill-yellow-400 text-yellow-500")} />
                                Favoris
                            </Button>
                        </div>
                    </div>
                     <div className="flex items-center justify-center gap-2">
                        <Label htmlFor="min-msg" className="font-semibold">N° de</Label>
                        <Input id="min-msg" type="number" placeholder="Début" value={minMessage} onChange={(e) => setMinMessage(e.target.value)} className="w-[100px]" />
                        <Label htmlFor="max-msg" className="font-semibold">à</Label>
                        <Input id="max-msg" type="number" placeholder="Fin" value={maxMessage} onChange={(e) => setMaxMessage(e.target.value)} className="w-[100px]" />
                    </div>
                    <div className="flex flex-col gap-2 items-end">
                         <div className="flex flex-col gap-2">
                            {textFilters.map((filter, index) => (
                                 <div key={filter.id} className="flex items-center gap-2">
                                    <Select 
                                        value={filter.mode} 
                                        onValueChange={(value) => updateTextFilter(filter.id, { mode: value as any })}
                                    >
                                        <SelectTrigger className="w-full sm:w-[150px]">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="contains">Contient</SelectItem>
                                            <SelectItem value="not-contains">Ne contient pas</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        placeholder="Mot-clé..."
                                        value={filter.value}
                                        onChange={(e) => updateTextFilter(filter.id, { value: e.target.value })}
                                        className="w-full sm:w-[200px]"
                                    />
                                    <Button variant="ghost" size="icon" onClick={() => removeTextFilter(filter.id)} disabled={textFilters.length === 1 && filter.value.trim() === ''}>
                                        <MinusCircle className="h-4 w-4 text-destructive" />
                                    </Button>
                                     {index === textFilters.length - 1 && (
                                        <Button variant="ghost" size="icon" onClick={addTextFilter}>
                                            <PlusCircle className="h-4 w-4 text-primary" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
              <TooltipProvider>
                <div className="flex items-center px-4 py-2 border-b font-medium text-muted-foreground text-sm">
                    <Checkbox
                        checked={isAllFilteredChecked}
                        onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                        aria-label="Select all rows"
                        className="mr-4"
                    />
                    <div className="w-[50px] shrink-0">N°</div>
                    <div className="w-[150px] shrink-0">Auteur</div>
                    <div className="flex-1">Message</div>
                    <div className="w-[160px] text-right shrink-0">Actions</div>
                </div>
                <div className="space-y-2 py-2">
                  {filteredMessages.map((message) => (
                    <div 
                        id={`message-${message.id}`}
                        key={message.id}
                        onClick={() => handleRowClick(message.id)}
                        data-state={selectedMessageId === message.id ? 'selected' : 'unselected'} 
                        className={cn(
                            "flex items-start gap-4 px-4 py-3 rounded-lg cursor-pointer border-2 border-transparent transition-all",
                            message.speaker === 'Jean Marc' && 'bg-blue-300/10',
                            message.speaker === 'Gemini' && 'bg-purple-300/10',
                            "data-[state=selected]:bg-primary/20 data-[state=selected]:border-primary"
                        )}
                    >
                      <div className="flex items-start pt-1" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                            checked={!!message.checked}
                            onCheckedChange={() => handleCheckChange(message.id)}
                            aria-label="Select row"
                            
                        />
                      </div>
                      <div className="w-[50px] shrink-0 font-mono text-xs text-muted-foreground pt-1.5">{message.order}</div>
                      <div className="w-[150px] shrink-0 font-medium pt-1">{message.speaker}</div>
                      <div className="flex-1 pt-1">
                        {message.title && <h4 className="font-semibold text-lg mb-2">{message.title}</h4>}
                        <div className="whitespace-pre-wrap">{message.content}</div>
                      </div>
                      <div className="w-[160px] text-right shrink-0 flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleGenerateTitle(message.id, message.content)}
                                  disabled={generatingTitleId === message.id || isApiKeyMissing}
                                >
                                  {generatingTitleId === message.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <CaseUpper className="h-4 w-4" />
                                  )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Générer un titre</p>
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" asChild>
                                    <Link href={`/assistant?message_id=${message.id}&note_content=${encodeURIComponent(message.content)}`}>
                                        <FileEdit className="h-4 w-4" />
                                    </Link>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Éditer dans l'assistant</p>
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                             <Button variant="ghost" size="icon" onClick={() => handleFavoriteChange(message.id)}>
                                <Star className={cn("h-4 w-4", message.favorited && "fill-yellow-400 text-yellow-500")} />
                              </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                              <p>{message.favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}</p>
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleCopyIndividual(message)}>
                                  {copiedMessageId === message.id ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                              </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                              <p>{copiedMessageId === message.id ? 'Copié !' : 'Copier le message'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                  ))}
                </div>
              </TooltipProvider>
            </CardContent>
        </Card>
      )}

      <Dialog open={isResultModalOpen} onOpenChange={setIsResultModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
                <div className="flex items-center gap-2">
                    <FileText className="h-6 w-6" />
                    Résultat de l'analyse
                </div>
            </DialogTitle>
            <DialogDescription>
              Voici l'analyse générée par l'intelligence artificielle pour la sélection.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ScrollArea className="h-[50vh] pr-4">
                 <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result?.analysis?.replace(/\n/g, '<br />') ?? ""}} />
            </ScrollArea>
          </div>
          <DialogFooter className="sm:justify-between">
            <Button onClick={handleGeneratePrompt} disabled={isGeneratingPrompt || isApiKeyMissing}>
              {isGeneratingPrompt ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
              Générer un prompt
            </Button>
            <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setIsResultModalOpen(false)}>Fermer</Button>
                <Button onClick={handleCopyResult}>
                    {hasCopiedResult ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                    {hasCopiedResult ? 'Copié !' : 'Copier le texte'}
                </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isPromptModalOpen} onOpenChange={setIsPromptModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
                <div className="flex items-center gap-2">
                    <Wand2 className="h-6 w-6" />
                    Prompt de Projet Généré
                </div>
            </DialogTitle>
            <DialogDescription>
              Voici un prompt structuré que vous pouvez utiliser pour la mise en œuvre de votre projet.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ScrollArea className="h-[60vh] pr-4">
                {generatedPrompt ? (
                    <CodeBlock code={generatedPrompt} />
                ) : (
                    <p>Aucun prompt n'a été généré.</p>
                )}
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setIsPromptModalOpen(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {showScrollTop && (
        <Button
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 z-50 h-12 w-12 rounded-full shadow-lg"
          size="icon"
        >
          <ArrowUp className="h-6 w-6" />
          <span className="sr-only">Retour en haut</span>
        </Button>
      )}
    </div>
  );
}
