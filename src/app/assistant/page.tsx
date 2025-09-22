
'use client';

import { useState } from 'react';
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
  Send,
  ArrowLeft,
} from 'lucide-react';

export default function AssistantPage() {
  const [transcription, setTranscription] = useState('');
  const [inputText, setInputText] = useState('');
  const [isLiveTranscription, setIsLiveTranscription] = useState(false);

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
                  />
                  <Label htmlFor="live-transcription">Transc. directe</Label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline"><FileEdit className="mr-2 h-4 w-4" />Édition & Analyse</Button>
                  <Button variant="outline"><Copy className="mr-2 h-4 w-4" />Copier le texte</Button>
                  <Button variant="outline"><Book className="mr-2 h-4 w-4" />Gérer les notes</Button>
                  <Button variant="secondary"><Save className="mr-2 h-4 w-4" />Enregistrer</Button>
                  <Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" />Effacer</Button>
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
                />
                <div className="absolute bottom-2 right-2 flex gap-2">
                  <Button size="icon" variant="default">
                    <Mic className="h-5 w-5" />
                  </Button>
                  <Button size="icon" variant="default">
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

    

    