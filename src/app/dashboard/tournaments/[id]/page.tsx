'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  doc,
  getDoc,
  getDocs,
  collection,
  updateDoc,
  setDoc,
  addDoc,
} from 'firebase/firestore';
import { useFirestore, useAuth } from '@/firebase';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Loader2,
  Trophy,
  Users,
  PlusCircle,
  Trash2,
  Save,
  Grid3x3,
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Tournament, UserProfile, Pair, Court } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const CLUB_ID = 'main-club-data';

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [registeredPairs, setRegisteredPairs] = useState<Pair[]>([]);
  const [allocatedCourts, setAllocatedCourts] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const [player1, setPlayer1] = useState('');
  const [player2, setPlayer2] = useState('');

  const [isAddPairOpen, setIsAddPairOpen] = useState(false);
  const [showGuestForm, setShowGuestForm] = useState(false);

  const tournamentId = params.id as string;

  const fetchPlayers = useCallback(async () => {
    if (!firestore) return;
    const playersCollection = collection(firestore, 'users');
    const playersSnap = await getDocs(playersCollection);
    const playersList = playersSnap.docs.map(d => ({ id: d.id, ...d.data() } as UserProfile));
    setPlayers(playersList);
  }, [firestore]);

  useEffect(() => {
    if (!firestore || !tournamentId) return;

    const fetchTournamentData = async () => {
      setIsLoading(true);
      
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      const tournamentSnap = await getDoc(tournamentRef);
      if (tournamentSnap.exists()) {
        const data = tournamentSnap.data() as Tournament;
        setTournament(data);
        setRegisteredPairs(data.registeredPairs || []);
        setAllocatedCourts(data.allocatedCourtNames || []);
      } else {
        toast({ variant: 'destructive', title: 'Error', description: 'Tournament not found.' });
        router.push('/dashboard/tournaments');
      }

      await fetchPlayers();
      
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      const clubSnap = await getDoc(clubRef);
      if (clubSnap.exists()) {
        setCourts(clubSnap.data()?.courts || []);
      }
      
      setIsLoading(false);
    };

    fetchTournamentData();
  }, [firestore, tournamentId, router, toast, fetchPlayers]);

  const handleAddPair = () => {
    if (!player1 || !player2) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please select two players.' });
      return;
    }
    if (player1 === player2) {
      toast({ variant: 'destructive', title: 'Error', description: 'Players cannot be the same.' });
      return;
    }
    const newPair: Pair = { player1Id: player1, player2Id: player2 };
    setRegisteredPairs(prev => [...prev, newPair]);
    setPlayer1('');
    setPlayer2('');
    toast({ title: 'Success', description: 'Pair added.' });
    setIsAddPairOpen(false);
  };
  
  const handleRemovePair = (index: number) => {
    setRegisteredPairs(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleCourtSelection = (courtName: string, isSelected: boolean) => {
    if (isSelected) {
      setAllocatedCourts(prev => [...prev, courtName]);
    } else {
      setAllocatedCourts(prev => prev.filter(name => name !== courtName));
    }
  };
  
  const handleSaveChanges = async () => {
    if (!firestore) return;
    setIsSaving(true);
    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, {
        registeredPairs: registeredPairs,
        allocatedCourtNames: allocatedCourts,
        currentAttendees: registeredPairs.length,
      });
      toast({ title: 'Success', description: 'Tournament details saved.' });
    } catch(error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not save changes.' });
    } finally {
      setIsSaving(false);
    }
  }
  
  const getPlayerName = (playerId: string) => {
    return players.find(p => p.id === playerId)?.name || 'Unknown Player';
  }

  if (isLoading || !tournament) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const progressValue = (registeredPairs.length / tournament.maxAttendees) * 100;

  return (
    <div className="space-y-8">
      <div className="mb-6">
        <Link href="/dashboard/tournaments">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tournaments
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-3xl font-bold flex items-center gap-2">
                <Trophy className="h-7 w-7 text-primary" />
                {tournament.name}
              </CardTitle>
              <CardDescription className="mt-1">{tournament.category}</CardDescription>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
              <p className="text-sm text-muted-foreground">{tournament.startTime} - {tournament.endTime}</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">Participants</span>
                <span>{registeredPairs.length} / {tournament.maxAttendees}</span>
            </div>
            <Progress value={progressValue} />
          </div>
        </CardHeader>
      </Card>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2"><Users /> Registered Pairs</CardTitle>
                    <CardDescription>Manage the pairs participating in the tournament.</CardDescription>
                </div>
                <Dialog open={isAddPairOpen} onOpenChange={(open) => { setIsAddPairOpen(open); if (!open) setShowGuestForm(false); }}>
                  <DialogTrigger asChild>
                    <Button size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Add Pair</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>{showGuestForm ? 'Add Guest Player' : 'Add a New Pair'}</DialogTitle></DialogHeader>
                    {showGuestForm ? (
                      <AddGuestPlayerForm 
                        onCancel={() => setShowGuestForm(false)}
                        onGuestAdded={() => {
                          fetchPlayers();
                          setShowGuestForm(false);
                          toast({ title: 'Guest Added', description: 'The new player is now available in the list.' });
                        }}
                      />
                    ) : (
                      <>
                        <div className="grid gap-4 py-4">
                          <div className="space-y-2">
                            <Label>Player 1</Label>
                            <Select value={player1} onValueChange={setPlayer1}>
                              <SelectTrigger><SelectValue placeholder="Select Player 1" /></SelectTrigger>
                              <SelectContent>
                                {players.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Player 2</Label>
                            <Select value={player2} onValueChange={setPlayer2}>
                              <SelectTrigger><SelectValue placeholder="Select Player 2" /></SelectTrigger>
                              <SelectContent>
                                {players.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="mt-2 text-sm">
                          <Button variant="link" className="p-0 h-auto" onClick={() => setShowGuestForm(true)}>
                             <PlusCircle className="mr-2 h-4 w-4" />
                             Can't find a player? Add as guest.
                          </Button>
                        </div>
                        <DialogFooter className="mt-4">
                          <Button variant="outline" onClick={() => setIsAddPairOpen(false)}>Cancel</Button>
                          <Button onClick={handleAddPair}>Add Pair</Button>
                        </DialogFooter>
                      </>
                    )}
                  </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player 1</TableHead>
                    <TableHead>Player 2</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {registeredPairs.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No pairs registered yet.</TableCell></TableRow>}
                  {registeredPairs.map((pair, index) => (
                    <TableRow key={index}>
                      <TableCell>{getPlayerName(pair.player1Id)}</TableCell>
                      <TableCell>{getPlayerName(pair.player2Id)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemovePair(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Grid3x3 /> Allocate Courts</CardTitle>
              <CardDescription>Select the courts to be used for this tournament.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {courts.length === 0 && <p className="text-muted-foreground text-sm">No courts configured for the club.</p>}
              {courts.map(court => (
                <div key={court.name} className="flex items-center space-x-3 rounded-md border p-3">
                  <Checkbox 
                    id={court.name}
                    checked={allocatedCourts.includes(court.name)}
                    onCheckedChange={(checked) => handleCourtSelection(court.name, !!checked)}
                  />
                  <Label htmlFor={court.name} className="font-medium">{court.name}</Label>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
      
      <div className="flex justify-end">
        <Button size="lg" onClick={handleSaveChanges} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Changes
        </Button>
      </div>
    </div>
  );
}


const guestPlayerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email(),
});

function AddGuestPlayerForm({ onCancel, onGuestAdded }: { onCancel: () => void; onGuestAdded: () => void; }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof guestPlayerSchema>>({
    resolver: zodResolver(guestPlayerSchema),
    defaultValues: { name: "", email: "" },
  });

  const onSubmit = async (values: z.infer<typeof guestPlayerSchema>) => {
    if (!auth || !firestore) {
      toast({ variant: "destructive", title: "Error", description: "Firebase not configured." });
      return;
    }
    setIsSubmitting(true);
    try {
      // Use a default password for guest players
      const tempPassword = "password123";
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, tempPassword);
      const user = userCredential.user;
      
      const userProfile: Omit<UserProfile, 'id'> = {
        name: values.name,
        email: values.email,
        type: 'Jugador',
        status: 'Active',
        joinDate: new Date().toISOString().split('T')[0],
        individualPoints: 0,
        pairPoints: 0,
        bookings: 0,
        avatar: `player${Math.floor(Math.random() * 6) + 1}`
      };

      await setDoc(doc(firestore, "users", user.uid), userProfile);
      
      onGuestAdded();
    } catch (error: any) {
      const errorMessage = error.code === 'auth/email-already-in-use' 
        ? "This email is already in use."
        : "An error occurred. Please try again.";
      toast({ variant: "destructive", title: "Creation Failed", description: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="email" render={({ field }) => (
          <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="guest@example.com" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <p className="text-xs text-muted-foreground">A temporary password ('password123') will be assigned.</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add Guest
          </Button>
        </div>
      </form>
    </Form>
  );
}
