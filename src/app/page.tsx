'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { GenerateProjectSummaryOutput } from '@/ai/flows/generate-project-summary';
import { getProjectAnalysis } from '@/app/actions';

import { AppHeader } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Download, FileText, Code } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CodeBlock } from '@/components/ui/code-block';
import { downloadFile } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const formSchema = z.object({
  databaseSchema: z.string().min(50, {
    message: "Schema must be at least 50 characters to provide a meaningful analysis.",
  }),
});

export default function Home() {
  const [result, setResult] = useState<GenerateProjectSummaryOutput | null>(null);
  const [pending, setPending] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      databaseSchema: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setPending(true);
    setResult(null);
    form.clearErrors();

    try {
      const analysisResult = await getProjectAnalysis(values.databaseSchema);
      setResult(analysisResult);
      toast({
        title: "Analysis Complete",
        description: "Your project summary and code have been generated.",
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

  const handleDownloadSummary = () => {
    if (result?.projectSummary) {
      downloadFile({
        content: result.projectSummary,
        fileName: 'project-summary.md',
        contentType: 'text/markdown;charset=utf-8',
      });
    }
  };

  const handleDownloadCode = () => {
    if (result?.codeBase) {
      downloadFile({
        content: result.codeBase,
        fileName: 'project-codebase.ts',
        contentType: 'text/typescript;charset=utf-8',
      });
    }
  };

  return (
    <div className="min-h-screen bg-background font-body text-foreground">
      <AppHeader />
      <main className="container mx-auto max-w-4xl px-4 pb-16">
        <Card className="shadow-lg border-2 border-transparent focus-within:border-primary transition-colors duration-300">
          <CardHeader>
            <CardTitle className="text-2xl">Enter Database Schema</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="databaseSchema"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Firebase Schema</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder={`Décrivez vos modèles de données ici. Par exemple, pour un blog :\n\nMon application de blog aura deux collections : "auteurs" et "articles".\n\nUn "auteur" a :\n- un nom (chaîne de caractères)\n- une biographie (texte)\n\nUn "article" a :\n- un titre (chaîne de caractères)\n- un contenu (texte long)\n- une date de publication (horodatage)\n- l'ID de l'auteur (référence)`}
                          className="min-h-[250px] font-code text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={pending} size="lg" className="w-full sm:w-auto">
                  {pending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    'Generate Analysis'
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {result && (
          <div className="mt-12">
            <Tabs defaultValue="summary" className="w-full">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
                <TabsList>
                  <TabsTrigger value="summary">
                    <FileText className="mr-2 h-4 w-4" />
                    Project Summary
                  </TabsTrigger>
                  <TabsTrigger value="code">
                    <Code className="mr-2 h-4 w-4" />
                    Generated Code
                  </TabsTrigger>
                </TabsList>
                 <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleDownloadSummary}>
                    <Download className="mr-2 h-4 w-4" />
                    Summary
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadCode}>
                    <Download className="mr-2 h-4 w-4" />
                    Code
                  </Button>
                </div>
              </div>
              <TabsContent value="summary">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>AI-Generated Project Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-foreground/90 leading-relaxed text-base whitespace-pre-line">
                    {result.projectSummary}
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="code">
                <Card className="shadow-lg">
                    <CardHeader>
                      <CardTitle>AI-Generated Base Code</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CodeBlock code={result.codeBase} />
                    </CardContent>
                  </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>
    </div>
  );
}
