
'use client';

import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { analyzeText } from './actions';
import type { AnalyzeTextOutput } from '@/ai/flows/analyze-text-file';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Loader2, FileUp, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';

const formSchema = z.object({
  file: z.instanceof(File).refine(
    (file) => file.type === 'text/plain',
    'Only .txt files are allowed'
  ).refine(
    (file) => file.size > 0, 'File cannot be empty'
  ),
});

type FormValues = z.infer<typeof formSchema>;

export default function FileAnalyzerPage() {
  const [result, setResult] = useState<AnalyzeTextOutput | null>(null);
  const [pending, setPending] = useState(false);
  const [fileContent, setFileContent] = useState('');
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      form.setValue('file', file, { shouldValidate: true });
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setFileContent(text);
      };
      reader.readAsText(file);
    }
  };

  async function onSubmit(data: FormValues) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const textContent = e.target?.result as string;
      if (!textContent) {
        toast({
          variant: 'destructive',
          title: 'File is empty',
          description: 'Please select a file with content.',
        });
        return;
      }
      
      setPending(true);
      setResult(null);

      try {
        const analysisResult = await analyzeText(textContent);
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
    };
    reader.onerror = () => {
       toast({
          variant: 'destructive',
          title: 'Error reading file',
          description: 'Could not read the selected file.',
        });
    }
    reader.readAsText(data.file);
  }

  return (
    <div className="space-y-12">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Analyze a Text File</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="file"
                render={() => (
                  <FormItem>
                    <FormLabel>Text File (.txt)</FormLabel>
                    <FormControl>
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
                          {form.watch('file')?.name || 'Select a .txt file'}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {fileContent && (
                <Textarea
                  readOnly
                  value={fileContent}
                  className="min-h-[200px] font-code text-sm bg-muted/50"
                  placeholder="File content will appear here"
                />
              )}
              <Button type="submit" disabled={pending || !form.formState.isValid} size="lg" className="w-full sm:w-auto">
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
          </Form>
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
