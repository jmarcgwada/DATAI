'use client';

import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { Loader2, Plus, Lock, Unlock, Trash2, Users, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Types pour les données
type Table = {
  id: string;
  name: string;
  seats: number;
  status: 'available' | 'occupied' | 'locked';
  lockedBy: string | null;
  lockedUntil: Date | null;
  createdAt: any;
};

type TableLayoutProps = {
  tables: Table[];
  onTableClick: (id: string) => void;
  onTableLock: (id: string) => void;
  onTableDelete: (id: string) => void;
  currentUser: string;
};

function TableLayout({ tables, onTableClick, onTableLock, onTableDelete, currentUser }: TableLayoutProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {tables.map((table) => {
        const isLockedByCurrentUser = table.lockedBy === currentUser;
        const isLockedByOther = table.lockedBy && table.lockedBy !== currentUser;

        return (
          <Card
            key={table.id}
            className={cn(
              'relative group cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105',
              {
                'bg-green-100 dark:bg-green-900/40 border-green-500': table.status === 'available',
                'bg-red-100 dark:bg-red-900/40 border-red-500': table.status === 'occupied',
                'bg-yellow-100 dark:bg-yellow-900/40 border-yellow-500': table.status === 'locked',
                'ring-2 ring-blue-500': isLockedByCurrentUser
              }
            )}
            onClick={() => !isLockedByOther && onTableClick(table.id)}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-bold">{table.name}</CardTitle>
              <div className="flex items-center text-sm text-muted-foreground">
                <Users className="h-4 w-4 mr-1" />
                <span>{table.seats}</span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm capitalize">
                {isLockedByOther ? `Verrouillée par ${table.lockedBy}` : table.status}
              </p>
            </CardContent>
            {isLockedByOther ? (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                <Lock className="h-8 w-8 text-white" />
              </div>
            ) : (
               <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                 <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={(e) => {
                        e.stopPropagation();
                        onTableLock(table.id);
                    }}
                 >
                    {table.status === 'locked' ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                 </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={(e) => {
                        e.stopPropagation();
                        onTableDelete(table.id);
                    }}
                 >
                    <Trash2 className="h-4 w-4" />
                 </Button>
               </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export default function RestaurantPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser] = useState('Jean-Marc'); // Simule un utilisateur
  const [newTableName, setNewTableName] = useState('');
  const [newTableSeats, setNewTableSeats] = useState(2);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const companyId = 'main';
    const tablesCollectionRef = collection(db, `companies/${companyId}/tables`);
    
    const unsubscribe = onSnapshot(tablesCollectionRef, (snapshot) => {
      const tablesData: Table[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Table));
      tablesData.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      setTables(tablesData);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching tables:", error);
      toast({
        variant: 'destructive',
        title: 'Erreur de chargement',
        description: "Impossible de charger les données des tables.",
      });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const handleTableClick = async (id: string) => {
    console.log(`Table ${id} clicked`);
    // Implémenter la navigation vers la page de commande
  };
  
  const handleLockTable = async (id: string) => {
    const tableRef = doc(db, `companies/main/tables/${id}`);
    const table = tables.find(t => t.id === id);

    if (!table) return;

    // Si la table est déjà verrouillée par l'utilisateur actuel, on la déverrouille
    if (table.status === 'locked' && table.lockedBy === currentUser) {
      try {
        await setDoc(tableRef, { status: 'available', lockedBy: null, lockedUntil: null }, { merge: true });
        toast({ title: 'Table déverrouillée', description: `La table ${table.name} est maintenant disponible.` });
      } catch (error) {
        console.error("Error unlocking table: ", error);
        toast({ variant: 'destructive', title: 'Erreur', description: 'Impossible de déverrouiller la table.' });
      }
    } else {
      // Sinon, on la verrouille
      try {
        const lockDuration = 5 * 60 * 1000; // 5 minutes
        const lockedUntil = new Date(Date.now() + lockDuration);
        await setDoc(tableRef, { status: 'locked', lockedBy: currentUser, lockedUntil }, { merge: true });
        toast({ title: 'Table verrouillée', description: `La table ${table.name} a été verrouillée pour 5 minutes.` });
      } catch (error) {
        console.error("Error locking table: ", error);
        toast({ variant: 'destructive', title: 'Erreur', description: 'Impossible de verrouiller la table.' });
      }
    }
  };

  const handleCreateTable = async () => {
    if (!newTableName.trim() || newTableSeats <= 0) {
      toast({
        variant: 'destructive',
        title: 'Données invalides',
        description: 'Veuillez renseigner un nom et un nombre de places valide.',
      });
      return;
    }
    
    const newTable = {
      name: newTableName,
      seats: newTableSeats,
      status: 'available',
      createdAt: serverTimestamp(),
      lockedBy: null,
      lockedUntil: null,
    };

    try {
      await addDoc(collection(db, 'companies/main/tables'), newTable);
      toast({
        title: 'Table créée !',
        description: `La table "${newTableName}" a été ajoutée.`,
      });
      setNewTableName('');
      setNewTableSeats(2);
      setIsFormOpen(false);
    } catch (error) {
      console.error('Error creating table:', error);
      toast({
        variant: 'destructive',
        title: 'Erreur de création',
        description: "Une erreur est survenue lors de la création de la table.",
      });
    }
  };
  
  const handleDeleteTable = async (id: string) => {
     const table = tables.find(t => t.id === id);
     if (!table) return;

     try {
       await deleteDoc(doc(db, `companies/main/tables/${id}`));
       toast({
         title: 'Table supprimée',
         description: `La table "${table.name}" a été supprimée avec succès.`,
       });
     } catch (error) {
       console.error('Error deleting table: ', error);
       toast({
         variant: 'destructive',
         title: 'Erreur de suppression',
         description: 'Impossible de supprimer la table.',
       });
     }
  };


  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Plan des Tables</h1>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Ajouter une Table
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvelle Table</DialogTitle>
              <DialogDescription>
                Renseignez les informations de la nouvelle table.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <Input
                id="name"
                placeholder="Nom de la table (ex: T1, Terrasse 5...)"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
              />
              <Input
                id="seats"
                type="number"
                placeholder="Nombre de places"
                value={newTableSeats}
                onChange={(e) => setNewTableSeats(parseInt(e.target.value, 10))}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsFormOpen(false)}>Annuler</Button>
              <Button onClick={handleCreateTable}>Créer</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <TableLayout 
        tables={tables}
        onTableClick={handleTableClick}
        onTableLock={handleLockTable}
        onTableDelete={handleDeleteTable}
        currentUser={currentUser}
      />
    </div>
  );
}
