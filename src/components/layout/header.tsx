import { FileJson, FileText } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function AppHeader() {
  return (
    <header className="py-8 md:py-12">
      <div className="container mx-auto max-w-4xl px-4">
        <div className="flex items-center justify-between mb-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FileJson className="h-6 w-6" />
            </div>
            <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Project Analyzer
            </h1>
          </Link>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/">Schema Analyzer</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/analyzer">File Analyzer</Link>
            </Button>
          </nav>
        </div>
        <p className="text-lg text-muted-foreground text-center">
          Use AI to analyze your database schema or text files to generate summaries and boilerplate code.
        </p>
      </div>
    </header>
  );
}
