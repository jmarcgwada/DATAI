'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  LayoutGrid,
  List,
  PlusCircle,
  Search,
  Trash2,
  FileEdit,
  Loader2,
  AlertCircle,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Note } from '@/app/assistant/notes-manager';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function NotesPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [notes, setNotes] = useState<Note[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [date, setDate] = useState<DateRange | undefined>(undefined);

  useEffect(() => {
    const savedViewMode = localStorage.getItem('notes_view_mode');
    if (savedViewMode === 'list' || savedViewMode === 'grid') {
      setViewMode(savedViewMode as 'list' | 'grid');
    }
    
    try {
      const storedNotesRaw = localStorage.getItem('saved_notes');
      if (storedNotesRaw) {
        const storedNotes: Note[] = JSON.parse(storedNotesRaw);
        storedNotes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setNotes(storedNotes);
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erreur de chargement',
        description: 'Impossible de lire les notes depuis le stockage local.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    localStorage.setItem('notes_view_mode', viewMode);
  }, [viewMode]);

  const handleEdit = (noteId: string) => {
    router.push(`/assistant?id=${noteId}`);
  };

  const handleDeleteClick = (note: Note) => {
    setNoteToDelete(note);
  };

  const confirmDelete = () => {
    if (!noteToDelete) return;

    try {
      const updatedNotes = notes.filter(n => n.id !== noteToDelete.id);
      localStorage.setItem('saved_notes', JSON.stringify(updatedNotes));
      setNotes(updatedNotes);
      toast({
        title: 'Note supprimée',
        description: `La note "${noteToDelete.title}" a été supprimée avec succès.`,
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erreur de suppression',
        description: 'Une erreur est survenue lors de la suppression de la note.',
      });
    } finally {
      setNoteToDelete(null);
    }
  };
  
  const filteredNotes = notes.filter(note => {
    const searchTermMatch =
      note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.content.toLowerCase().includes(searchTerm.toLowerCase());

    const noteDate = new Date(note.createdAt);
    const dateMatch =
      !date ||
      (date.from && date.to && noteDate >= date.from && noteDate <= new Date(date.to.setHours(23, 59, 59, 999))) ||
      (date.from && !date.to && noteDate >= date.from);

    return searchTermMatch && dateMatch;
  });

  const renderNote = (note: Note) => (
    <Card key={note.id} className="flex flex-col transition-shadow hover:shadow-lg">
      <CardHeader>
        <CardTitle className="line-clamp-2">{note.title}</CardTitle>
        <CardDescription>
          {new Date(note.createdAt).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className="text-sm text-muted-foreground line-clamp-3">
          {note.content}
        </p>
      </CardContent>
      <CardFooter className="flex justify-end gap-2 bg-muted/50 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleDeleteClick(note)}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Supprimer
        </Button>
        <Button size="sm" onClick={() => handleEdit(note.id)}>
          <FileEdit className="mr-2 h-4 w-4" />
          Éditer
        </Button>
      </CardFooter>
    </Card>
  );
  
  if (isLoading) {
      return (
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <div className="flex items-center gap-4">
          <SidebarTrigger className="md:hidden"/>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Mes Notes</h1>
            <p className="text-muted-foreground">
              Parcourez, recherchez et gérez toutes vos notes sauvegardées.
            </p>
          </div>
        </div>
        <Button asChild size="lg">
          <Link href="/assistant">
            <PlusCircle className="mr-2 h-5 w-5" />
            Créer une nouvelle note
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input 
              placeholder="Rechercher une note..." 
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={"outline"}
                className={cn(
                  "w-full md:w-[300px] justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date?.from ? (
                  date.to ? (
                    <>
                      {format(date.from, "d LLL y", { locale: fr })} -{" "}
                      {format(date.to, "d LLL y", { locale: fr })}
                    </>
                  ) : (
                    format(date.from, "d LLL y", { locale: fr })
                  )
                ) : (
                  <span>Choisir une période</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
                locale={fr}
              />
            </PopoverContent>
          </Popover>
          {date && (
            <Button variant="ghost" onClick={() => setDate(undefined)}>
              Effacer la date
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 self-end md:self-center">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setViewMode('list')}
          >
            <List className="h-5 w-5" />
            <span className="sr-only">Vue en liste</span>
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-5 w-5" />
            <span className="sr-only">Vue en grille</span>
          </Button>
        </div>
      </div>
      
      {filteredNotes.length === 0 ? (
        <div className="text-center text-muted-foreground flex flex-col items-center gap-4 py-16">
            <AlertCircle className="w-12 h-12" />
            <h2 className="text-xl font-semibold">Aucune note trouvée</h2>
            {notes.length > 0 && (searchTerm || date) ? (
              <p>Essayez avec d'autres filtres ou termes de recherche.</p>
            ) : (
              <p>Commencez par créer votre première note depuis l'assistant.</p>
            )}
        </div>
      ) : (
        <div className={cn(
            'grid gap-4',
            viewMode === 'list' && 'grid-cols-1',
            viewMode === 'grid' && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        )}>
          {filteredNotes.map(renderNote)}
        </div>
      )}

      <AlertDialog open={!!noteToDelete} onOpenChange={(open) => !open && setNoteToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. La note intitulée "{noteToDelete?.title}" sera définitivement supprimée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setNoteToDelete(null)}>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
