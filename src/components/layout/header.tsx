
import { FileText } from 'lucide-react';
import Link from 'next/link';

export function AppHeader() {
  return (
    <header className="py-8 md:py-12">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center justify-center text-center gap-4 mb-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FileText className="h-6 w-6" />
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
