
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
  const [fileContent, setFileContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/plain') {
        setError('Only .txt files are allowed');
        setFileName('');
        setFileContent('');
        return;
      }
      if (file.size === 0) {
        setError('File cannot be empty');
        setFileName(file.name);
        setFileContent('');
        return;
      }
      
      setError('');
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setFileContent(text);
      };
      reader.onerror = () => {
        setError('Failed to read file');
        setFileContent('');
      }
      reader.readAsText(file);
    }
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!fileContent) {
      toast({
        variant: 'destructive',
        title: 'File is empty or invalid',
        description: 'Please select a valid .txt file with content.',
      });
      return;
    }
      
    setPending(true);
    setResult(null);

    try {
      const analysisResult = await analyzeText(fileContent);
      setResult(analysisResult);
      toast({
        title: "Analysis Complete",
        description: "Your file has been analyzed.",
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

  return (
    <div className="space-y-12">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Analyze a Text File</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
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
            
              {fileContent && (
                <Textarea
                  readOnly
                  value={fileContent}
                  className="min-h-[200px] font-code text-sm bg-muted/50"
                  placeholder="File content will appear here"
                />
              )}
              <Button type="submit" disabled={pending || !fileContent || !!error} size="lg" className="w-full sm:w-auto">
                {pending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  'Analyze File'
                )}
              </Button>
            </form>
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
