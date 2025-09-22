
'use client';

import { useState, useRef } from 'react';
import { analyzeText } from './actions';
import type { AnalyzeTextOutput } from '@/ai/flows/analyze-text-file';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, FileUp, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function FileAnalyzerPage() {
  const [result, setResult] = useState<AnalyzeTextOutput | null>(null);
  const [pending, setPending] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [userMessages, setUserMessages] = useState('');
  const [aiMessages, setAiMessages] = useState('');
  const [fileProcessed, setFileProcessed] = useState(false);
  const [analyzingSource, setAnalyzingSource] = useState<'user' | 'ai' | null>(null);

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const separateMessages = (text: string) => {
    const lines = text.split('\n');
    let currentUser = '';
    const userLines: string[] = [];
    const aiLines: string[] = [];

    for (const line of lines) {
        const lowerLine = line.toLowerCase();
        if (lowerLine.startsWith('jean marc:') || lowerLine.startsWith('jean marc ')) {
            currentUser = 'user';
            const content = line.substring(line.toLowerCase().indexOf('jean marc') + 'jean marc'.length).replace(/^:/, '').trim();
            if (content) userLines.push(content);
        } else if (lowerLine.startsWith('gemini:') || lowerLine.startsWith('gemini ')) {
            currentUser = 'ai';
            const content = line.substring(line.toLowerCase().indexOf('gemini') + 'gemini'.length).replace(/^:/, '').trim();
            if (content) aiLines.push(content);
        }
        else {
            if (currentUser === 'user') {
                userLines.push(line);
            } else if (currentUser === 'ai') {
                aiLines.push(line);
            }
        }
    }
    setUserMessages(userLines.join('\n'));
    setAiMessages(aiLines.join('\n'));
    setFileProcessed(true);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/plain') {
        setError('Only .txt files are allowed');
        setFileName('');
        setFileProcessed(false);
        return;
      }
      if (file.size === 0) {
        setError('File cannot be empty');
        setFileName(file.name);
        setFileProcessed(false);
        return;
      }
      
      setError('');
      setFileName(file.name);
      setResult(null);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        separateMessages(text);
      };
      reader.onerror = () => {
        setError('Failed to read file');
        setFileProcessed(false);
      }
      reader.readAsText(file);
    }
  };

  async function handleAnalysis(textContent: string, source: 'user' | 'ai') {
    if (!textContent) {
      toast({
        variant: 'destructive',
        title: 'Content is empty',
        description: 'There is nothing to analyze.',
      });
      return;
    }
      
    setPending(true);
    setAnalyzingSource(source);
    setResult(null);

    try {
      const analysisResult = await analyzeText(textContent);
      setResult(analysisResult);
      toast({
        title: "Analysis Complete",
        description: `Analysis of ${source === 'user' ? 'Jean Marc' : 'Gemini'} messages is complete.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: error.message || 'Something went wrong during analysis.',
      });
    } finally {
      setPending(false);
      setAnalyzingSource(null);
    }
  }

  return (
    <div className="space-y-12">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Analyze a Conversation File</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="file-upload">Text File (.txt)</Label>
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
                className="w-full"
              >
                <FileUp className="mr-2 h-4 w-4" />
                {fileName || 'Select a .txt file'}
              </Button>
            </div>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          </div>
            
          {fileProcessed && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="user-messages">Jean Marc's Messages</Label>
                    <Textarea
                      id="user-messages"
                      readOnly
                      value={userMessages}
                      className="min-h-[200px] font-code text-sm bg-muted/50"
                      placeholder="Jean Marc's messages will appear here"
                    />
                    <Button onClick={() => handleAnalysis(userMessages, 'user')} disabled={pending || !userMessages} size="lg" className="w-full">
                        {pending && analyzingSource === 'user' ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Analyze Jean Marc\'s Messages'}
                    </Button>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="ai-messages">Gemini's Messages</Label>
                    <Textarea
                      id="ai-messages"
                      readOnly
                      value={aiMessages}
                      className="min-h-[200px] font-code text-sm bg-muted/50"
                      placeholder="Gemini's messages will appear here"
                    />
                     <Button onClick={() => handleAnalysis(aiMessages, 'ai')} disabled={pending || !aiMessages} size="lg" className="w-full">
                        {pending && analyzingSource === 'ai' ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Analyze Gemini\'s Messages'}
                    </Button>
                </div>
            </div>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>
              <FileText className="mr-2 h-6 w-6 inline-block" />
              Analysis Result
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-foreground/90 leading-relaxed text-base whitespace-pre-line">
            {result.analysis}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
