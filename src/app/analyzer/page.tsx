
'use client';

import { useState, useRef } from 'react';
import { analyzeText } from './actions';
import type { AnalyzeTextOutput } from '@/ai/flows/analyze-text-file';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, FileUp, FileText, PlusCircle, MinusCircle, ChevronDown, Copy, Check, Star, BrainCircuit } from 'lucide-react';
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


type Message = {
  id: number;
  speaker: 'Jean Marc' | 'Gemini' | 'Unknown';
  content: string;
  selected: boolean;
  favorited: boolean;
};

type TextFilter = {
    id: number;
    mode: 'contains' | 'not-contains';
    value: string;
}

export default function FileAnalyzerPage() {
  const [result, setResult] = useState<AnalyzeTextOutput | null>(null);
  const [pending, setPending] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [speakerFilter, setSpeakerFilter] = useState<'all' | 'Jean Marc' | 'Gemini'>('all');
  const [textFilters, setTextFilters] = useState<TextFilter[]>([{ id: 1, mode: 'contains', value: '' }]);
  const [isUploadCardOpen, setIsUploadCardOpen] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);
  const [minMessage, setMinMessage] = useState('');
  const [maxMessage, setMaxMessage] = useState('');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const separateMessages = (text: string) => {
    const lines = text.split('\n');
    let currentSpeaker: 'Jean Marc' | 'Gemini' | 'Unknown' = 'Unknown';
    const messageList: Message[] = [];
    let messageId = 0;

    const finalizeMessage = () => {
      if (messageContent.length > 0 && currentSpeaker !== 'Unknown') {
        messageList.push({
          id: messageId++,
          speaker: currentSpeaker,
          content: messageContent.join('\n').trim(),
          selected: false,
          favorited: false,
        });
        messageContent = [];
      }
    };

    let messageContent: string[] = [];
    for (const line of lines) {
      if (line.trim().toLowerCase().startsWith('jean marc')) {
        finalizeMessage();
        currentSpeaker = 'Jean Marc';
      } else if (line.trim().toLowerCase().startsWith('gemini')) {
        finalizeMessage();
        currentSpeaker = 'Gemini';
      } else if (currentSpeaker !== 'Unknown') {
        messageContent.push(line);
      }
    }
    finalizeMessage();

    setMessages(messageList);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/plain') {
        setError('Only .txt files are allowed');
        setFileName('');
        setMessages([]);
        return;
      }
      if (file.size === 0) {
        setError('File cannot be empty');
        setFileName(file.name);
        setMessages([]);
        return;
      }
      
      setError('');
      setFileName(file.name);
      setResult(null);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        separateMessages(text);
        setIsUploadCardOpen(false); // Auto-collapse the card
      };
      reader.onerror = () => {
        setError('Failed to read file');
        setMessages([]);
      }
      reader.readAsText(file);
    }
  };

  const handleSelectionChange = (id: number) => {
    setMessages(
      messages.map((msg) =>
        msg.id === id ? { ...msg, selected: !msg.selected } : msg
      )
    );
  };
  
  const handleFavoriteChange = (id: number) => {
    setMessages(
      messages.map((msg) =>
        msg.id === id ? { ...msg, favorited: !msg.favorited } : msg
      )
    );
  };

  const handleSelectAll = (checked: boolean) => {
    const filteredIds = new Set(filteredMessages.map(m => m.id));
    setMessages(messages.map((msg) => (filteredIds.has(msg.id) ? { ...msg, selected: checked } : msg)));
  };

  async function handleAnalysis() {
    const selectedMessages = messages.filter((msg) => msg.selected);
    if (selectedMessages.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Aucun message sélectionné',
        description: 'Veuillez sélectionner au moins un message à analyser.',
      });
      return;
    }
      
    const textContent = selectedMessages
      .map((msg) => `${msg.speaker}:\n${msg.content}`)
      .join('\n\n---\n\n');
      
    setPending(true);
    setResult(null);

    try {
      const analysisResult = await analyzeText(textContent);
      setResult(analysisResult);
      toast({
        title: "Analyse terminée",
        description: `L'analyse de ${selectedMessages.length} message(s) est terminée.`,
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
    const selectedMessages = messages.filter((msg) => msg.selected);
    if (selectedMessages.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Aucun message sélectionné',
        description: 'Veuillez sélectionner au moins un message à copier.',
      });
      return;
    }
    const textToCopy = selectedMessages
      .map((msg) => `${msg.speaker}:\n${msg.content}`)
      .join('\n\n---\n\n');
    
    navigator.clipboard.writeText(textToCopy);
    toast({
      title: 'Copié !',
      description: `${selectedMessages.length} message(s) copié(s) dans le presse-papiers.`,
    });
  }

  const handleCopyIndividual = (message: Message) => {
    navigator.clipboard.writeText(message.content);
    setCopiedMessageId(message.id);
    setTimeout(() => setCopiedMessageId(null), 2000);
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

  const filteredMessages = messages.filter(message => {
    if (showOnlyFavorites && !message.favorited) return false;
    
    const speakerMatch = speakerFilter === 'all' || message.speaker === speakerFilter;
    if (!speakerMatch) return false;

    const min = minMessage ? parseInt(minMessage, 10) : -Infinity;
    const max = maxMessage ? parseInt(maxMessage, 10) : Infinity;
    const messageNumber = message.id + 1;
    const numberMatch = messageNumber >= min && messageNumber <= max;
    if(!numberMatch) return false;

    return textFilters.every(filter => {
        if (filter.value.trim() === '') return true;
        const hasText = message.content.toLowerCase().includes(filter.value.toLowerCase());
        return filter.mode === 'contains' ? hasText : !hasText;
    });
  });
  
  const isAllSelected = filteredMessages.length > 0 && filteredMessages.every(m => m.selected);
  const isSomeSelected = messages.some(m => m.selected);

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Outils</h1>
        <Button asChild variant="outline">
          <Link href="/assistant">
            <BrainCircuit className="mr-2 h-4 w-4" />
            Assistant IA
          </Link>
        </Button>
      </div>
      <Collapsible open={isUploadCardOpen} onOpenChange={setIsUploadCardOpen}>
        <Card className="shadow-lg">
          <CardHeader>
            <CollapsibleTrigger className="flex w-full items-center justify-between">
              <CardTitle className="text-2xl">Analyser un fichier de conversation</CardTitle>
              <ChevronDown className={cn("h-6 w-6 transition-transform", isUploadCardOpen && "rotate-180")} />
            </CollapsibleTrigger>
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
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full justify-start text-left font-normal"
                  >
                    <FileUp className="mr-2 h-4 w-4" />
                    {fileName || 'Sélectionner un fichier .txt'}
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
                        <Button onClick={handleCopySelection} disabled={!isSomeSelected} variant="secondary">
                           <Copy className="mr-2 h-4 w-4" /> Copier la sélection
                        </Button>
                        <Button onClick={handleAnalysis} disabled={pending || !isSomeSelected} size="lg">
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
                        checked={isAllSelected}
                        onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                        aria-label="Select all rows"
                        className="mr-4"
                    />
                    <div className="w-[50px] shrink-0">N°</div>
                    <div className="w-[150px] shrink-0">Auteur</div>
                    <div className="flex-1">Message</div>
                    <div className="w-[120px] text-right shrink-0">Actions</div>
                </div>
                <div className="space-y-2 py-2">
                  {filteredMessages.map((message) => (
                    <div 
                        key={message.id} 
                        data-state={message.selected ? 'selected' : 'unselected'} 
                        className={cn(
                            "flex items-start gap-4 px-4 py-3 rounded-lg",
                            message.speaker === 'Jean Marc' && 'bg-blue-300/50',
                            message.speaker === 'Gemini' && 'bg-purple-300/50',
                            "data-[state=selected]:bg-primary/30"
                        )}
                    >
                      <Checkbox
                          checked={message.selected}
                          onCheckedChange={() => handleSelectionChange(message.id)}
                          aria-label="Select row"
                          className="mt-1"
                      />
                      <div className="w-[50px] shrink-0 font-mono text-xs text-muted-foreground pt-1.5">{message.id + 1}</div>
                      <div className="w-[150px] shrink-0 font-medium">{message.speaker}</div>
                      <div className="flex-1 whitespace-pre-wrap">{message.content}</div>
                      <div className="w-[120px] text-right shrink-0 flex items-center justify-end">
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

      {result && (
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-6 w-6" />
              <h3 className="text-xl font-semibold">Résultat de l'analyse</h3>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-foreground/90 leading-relaxed text-base whitespace-pre-line">
            {result.analysis}
          </CardContent>
        </Card>
      )}
    </div>
  );

    
}

    

    