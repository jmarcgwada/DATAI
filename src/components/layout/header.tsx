import { FileJson } from 'lucide-react';

export function AppHeader() {
  return (
    <header className="py-8 md:py-12">
      <div className="container mx-auto max-w-4xl text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <FileJson className="h-8 w-8" />
        </div>
        <h1 className="font-headline text-4xl font-bold tracking-tight text-foreground md:text-5xl">
          Project Summarizer
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Paste your Firebase database schema to get an AI-generated project summary and boilerplate code.
        </p>
      </div>
    </header>
  );
}
