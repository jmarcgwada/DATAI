
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Trash2, Loader, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
};

interface NotesManagerProps {
  onLoadNote: (content: string) => void;
  onClose: () => void;
}

export function NotesManager({ onLoadNote, onClose }: NotesManagerProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedNotesRaw = localStorage.getItem('saved_notes');
      if (storedNotesRaw) {
        const storedNotes = JSON.parse(storedNotesRaw);
        // Sort notes from newest to oldest
        storedNotes.sort((a: Note, b: Note) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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

  const handleLoadClick = (note: Note) => {
    onLoadNote(note.content);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="py-4">
        {notes.length === 0 ? (
          <div className="text-center text-muted-foreground flex flex-col items-center gap-4 py-8">
            <AlertCircle className="w-10 h-10" />
            <p>Vous n'avez aucune note sauvegardée pour le moment.</p>
            <p className="text-sm">Utilisez le bouton "Enregistrer" sur la page de l'assistant pour créer votre première note.</p>
          </div>
        ) : (
          <ScrollArea className="h-72">
            <div className="space-y-4 pr-4">
              {notes.map(note => (
                <Card key={note.id} className="flex flex-col">
                   <CardHeader className="flex-row items-center justify-between pb-2">
                    <CardTitle className="text-base font-semibold">{note.title}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {new Date(note.createdAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </CardHeader>
                  <CardContent className="flex-grow pb-4">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {note.content}
                    </p>
                  </CardContent>
                  <CardFooter className="flex justify-end gap-2 bg-muted/50 py-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClick(note)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Supprimer
                    </Button>
                    <Button size="sm" onClick={() => handleLoadClick(note)}>
                      Charger
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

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
    </>
  );
}
