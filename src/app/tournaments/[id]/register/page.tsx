'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { doc, onSnapshot, updateDoc, arrayUnion, runTransaction, collection, getDoc, setDoc } from 'firebase/firestore';
import { useFirestore, useUser, useAuth } from '@/firebase';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Users, UserPlus, Handshake, Sword, LogIn, Trophy, Info, Star, ShieldAlert, Euro } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Tournament, UserProfile, Pair } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createUserWithEmailAndPassword } from 'firebase/auth';

const getCategoryNumber = (category: string = ''): number => {
    if (!category) return 99; // Low priority if no category
    const match = category.match(/C(\d+)/);
    return match ? parseInt(match[1], 10) : 99;
};

export default function TournamentRegistrationPage() {
    const params = useParams();
    const firestore = useFirestore();
    const user = useUser();
    const { toast } = useToast();

    const tournamentId = params.id as string;
    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [players, setPlayers] = useState<UserProfile[]>([]);
    const [topPlayers, setTopPlayers] = useState<UserProfile[]>([]);
    const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);

    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isRegisterOpen, setIsRegisterOpen] = useState(false);

    const getPlayerImage = (avatarId: string | undefined) => {
        if (!avatarId) return 'https://picsum.photos/seed/placeholder/100/100';
        return PlaceHolderImages.find((img) => img.id === avatarId)?.imageUrl || `https://picsum.photos/seed/${avatarId}/100/100`;
    };

    const getPlayerName = useCallback((playerId: string) => {
        return players.find(p => p.id === playerId)?.name || 'Unknown Player';
    }, [players]);

    useEffect(() => {
        if (!firestore || !tournamentId) return;

        const playersUnsubscribe = onSnapshot(collection(firestore, 'users'), (snapshot) => {
            const playersList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as UserProfile));
            setPlayers(playersList);
        });

        const tournamentUnsubscribe = onSnapshot(doc(firestore, 'tournaments', tournamentId), (doc) => {
            if (doc.exists()) {
                const tournamentData = { id: doc.id, ...doc.data() } as Tournament;
                setTournament(tournamentData);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: 'Tournament not found.' });
            }
            setIsLoading(false);
        });
        
        return () => {
            playersUnsubscribe();
            tournamentUnsubscribe();
        };
    }, [firestore, tournamentId, toast]);
    
    useEffect(() => {
        if (user && firestore) {
            const userDocRef = doc(firestore, 'users', user.uid);
            getDoc(userDocRef).then(docSnap => {
                if (docSnap.exists()) {
                    setCurrentUserProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
                }
            });
        } else {
            setCurrentUserProfile(null);
        }
    }, [user, firestore]);

    useEffect(() => {
        if (players.length > 0 && tournament) {
            const tournamentCategoryNum = getCategoryNumber(tournament.skillCategory);
            const filtered = players
                .filter(p => getCategoryNumber(p.category) === tournamentCategoryNum)
                .sort((a, b) => (b.individualPoints || 0) - (a.individualPoints || 0))
                .slice(0, 10);
            setTopPlayers(filtered);
        }
    }, [players, tournament]);

    const handleRegisterSolo = async () => {
        if (!firestore || !user || !tournament) return;
        setIsSubmitting(true);
        try {
            const tournamentRef = doc(firestore, 'tournaments', tournamentId);
            const newPair: Pair = { player1Id: user.uid, player2Id: null };
            await updateDoc(tournamentRef, {
                registeredPairs: arrayUnion(newPair)
            });
            toast({ title: 'Registration Successful!', description: 'You are now listed as looking for a partner.' });
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not complete registration.' });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleJoinPair = async (player1IdToJoin: string) => {
        if (!firestore || !user || !tournament) return;
        setIsSubmitting(true);
        try {
            const tournamentRef = doc(firestore, 'tournaments', tournamentId);
            
            await runTransaction(firestore, async (transaction) => {
                const tDoc = await transaction.get(tournamentRef);
                if (!tDoc.exists()) {
                    throw "Tournament not found!";
                }

                const currentPairs = tDoc.data().registeredPairs || [];
                
                const pairIndex = currentPairs.findIndex((p: Pair) => p.player1Id === player1IdToJoin && !p.player2Id);
                if (pairIndex === -1) {
                    throw "Player is no longer looking for a partner.";
                }

                const updatedPairs = [...currentPairs];
                updatedPairs[pairIndex].player2Id = user.uid;

                transaction.update(tournamentRef, { registeredPairs: updatedPairs });
            });

            toast({ title: 'You have a partner!', description: 'You have successfully formed a pair.' });
        } catch (error: any) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not join the pair. The spot might have been taken.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const canRegisterByCategory = useMemo(() => {
        if (!currentUserProfile || !tournament) return false;
        const playerCatNum = getCategoryNumber(currentUserProfile.category);
        const tournamentCatNum = getCategoryNumber(tournament.skillCategory);
        // A player can enter a tournament of their category or a more difficult one (lower number)
        return playerCatNum >= tournamentCatNum;
    }, [currentUserProfile, tournament]);


    if (isLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }

    if (!tournament) {
        return <div className="text-center py-10">Tournament not found.</div>;
    }
    
    const registeredPairs = tournament.registeredPairs || [];
    const completePairs = registeredPairs.filter(p => p.player1Id && p.player2Id);
    const soloPlayers = registeredPairs.filter(p => p.player1Id && (!p.player2Id || p.player2Id === null));
    const availableSlots = tournament.maxAttendees - completePairs.length - soloPlayers.length;

    const isUserRegistered = registeredPairs.some(p => p.player1Id === user?.uid || p.player2Id === user?.uid);
    const canRegister = tournament.status === 'open_for_registration' && availableSlots > 0 && user && !isUserRegistered;

    const progressValue = ((completePairs.length + soloPlayers.length) / tournament.maxAttendees) * 100;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <Card className="overflow-hidden">
                <CardHeader className="bg-muted/30">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                        <CardTitle className="text-3xl font-bold flex items-center gap-3">
                            <Trophy className="h-8 w-8 text-primary" />
                            {tournament.name}
                        </CardTitle>
                        <CardDescription className="mt-2 text-lg">{`${tournament.genderCategory} - ${tournament.skillCategory}`}</CardDescription>
                        </div>
                        <div className="text-right space-y-1">
                            <Badge variant="secondary" className="text-base">{tournament.status.replace(/_/g, ' ')}</Badge>
                            <p className="text-sm text-muted-foreground">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
                             {tournament.cost && (
                                <div className="flex items-center justify-end text-lg font-semibold text-green-600">
                                    <Euro className="mr-1 h-5 w-5" />
                                    <span>{tournament.cost} per player</span>
                                </div>
                            )}
                        </div>
                    </div>
                     <div className="mt-4">
                        <div className="flex justify-between text-sm mb-1">
                            <span className="font-medium">Participants</span>
                            <span>{completePairs.length + soloPlayers.length} / {tournament.maxAttendees}</span>
                        </div>
                        <Progress value={progressValue} />
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    {!user ? (
                        <div className="text-center">
                            <h3 className="text-xl font-semibold mb-2">Join the Tournament!</h3>
                            <p className="text-muted-foreground mb-4">You need to have an account to register.</p>
                            <div className="flex gap-4 justify-center">
                                <Button asChild>
                                    <a href="/login"><LogIn className="mr-2 h-4 w-4" /> Login</a>
                                </Button>
                                 <RegistrationDialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen} onRegistrationComplete={() => setIsRegisterOpen(false)}>
                                    <Button variant="secondary">
                                        <UserPlus className="mr-2 h-4 w-4" />
                                        Create Account
                                    </Button>
                                </RegistrationDialog>
                            </div>
                        </div>
                    ) : (
                        <div>
                            {isUserRegistered ? (
                                 <div className="text-center p-4 rounded-lg bg-green-500/10 text-green-700">
                                    <h3 className="font-semibold text-lg">You are registered for this tournament!</h3>
                                </div>
                            ) : canRegister ? (
                                 <div className="text-center">
                                    {!canRegisterByCategory ? (
                                        <div className="text-center p-4 rounded-lg bg-yellow-500/10 text-yellow-800 dark:text-yellow-300">
                                            <h3 className="font-semibold text-lg flex items-center justify-center gap-2"><ShieldAlert /> Category Restriction</h3>
                                            <p>Your category ({currentUserProfile?.category}) does not allow you to register for this tournament ({tournament.skillCategory}).</p>
                                        </div>
                                    ) : (
                                        <>
                                            <h3 className="text-xl font-semibold mb-4">Register Now! {availableSlots} slots remaining.</h3>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="lg" disabled={isSubmitting}>
                                                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
                                                        Register as a Single Player
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>You will be added to the list of players looking for a partner. You can team up with another player later.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={handleRegisterSolo}>Continue</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                            <p className="text-sm text-muted-foreground my-4">Or team up with a player below.</p>
                                        </>
                                    )}
                                 </div>
                            ) : (
                                 <div className="text-center p-4 rounded-lg bg-yellow-500/10 text-yellow-700">
                                    <h3 className="font-semibold text-lg">Registration is currently closed or full.</h3>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
                {tournament.policy && (
                    <CardFooter className="bg-muted/30 p-6 border-t">
                        <div className="space-y-2 text-sm">
                            <h4 className="font-semibold flex items-center gap-2"><Info className="h-4 w-4 text-primary" /> Tournament Policies</h4>
                            <p className="text-muted-foreground whitespace-pre-wrap">{tournament.policy}</p>
                        </div>
                    </CardFooter>
                )}
            </Card>

            <div className="grid lg:grid-cols-3 gap-8 items-start">
                 <div className="lg:col-span-2 grid md:grid-cols-2 gap-8">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Users className="text-primary"/>Registered Pairs</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {completePairs.length > 0 ? (
                                <ul className="space-y-4">
                                    {completePairs.map((pair, index) => (
                                        <li key={index} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                            <div className="flex -space-x-4">
                                                <Avatar className="border-2 border-background"><AvatarImage src={getPlayerImage(players.find(p=>p.id===pair.player1Id)?.avatar)} /><AvatarFallback>{getPlayerName(pair.player1Id)[0]}</AvatarFallback></Avatar>
                                                {pair.player2Id && <Avatar className="border-2 border-background"><AvatarImage src={getPlayerImage(players.find(p=>p.id===pair.player2Id)?.avatar)} /><AvatarFallback>{getPlayerName(pair.player2Id!)[0]}</AvatarFallback></Avatar>}
                                            </div>
                                            <div>
                                                <p className="font-semibold">{getPlayerName(pair.player1Id)}</p>
                                                {pair.player2Id && <p className="font-semibold">{getPlayerName(pair.player2Id!)}</p>}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted-foreground text-center py-4">No complete pairs yet.</p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Sword className="text-primary"/>Looking for Partner</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {soloPlayers.length > 0 ? (
                                <ul className="space-y-3">
                                    {soloPlayers.map((pair, index) => (
                                        <li key={index} className="flex items-center justify-between gap-4 p-3 bg-muted/50 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <Avatar><AvatarImage src={getPlayerImage(players.find(p=>p.id===pair.player1Id)?.avatar)} /><AvatarFallback>{getPlayerName(pair.player1Id)[0]}</AvatarFallback></Avatar>
                                                <p className="font-semibold">{getPlayerName(pair.player1Id)}</p>
                                            </div>
                                            {canRegister && user?.uid !== pair.player1Id && canRegisterByCategory && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button size="sm" variant="outline" disabled={isSubmitting}>
                                                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Handshake className="mr-2 h-4 w-4" />}
                                                            Team Up
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Team up with {getPlayerName(pair.player1Id)}?</AlertDialogTitle>
                                                            <AlertDialogDescription>This will register you as a pair for the tournament. This action cannot be undone.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleJoinPair(pair.player1Id)}>Confirm</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted-foreground text-center py-4">No players are looking for a partner right now.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Star className="text-yellow-400 fill-yellow-400"/>Top 10 Players</CardTitle>
                        <CardDescription>Ranking for the {tournament.skillCategory} category.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {topPlayers.length > 0 ? (
                             <ul className="space-y-3">
                                {topPlayers.map((player, index) => (
                                    <li key={player.id} className="flex items-center justify-between gap-4 text-sm">
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold w-6 text-center">{index + 1}.</span>
                                            <Avatar className="h-8 w-8"><AvatarImage src={getPlayerImage(player.avatar)} /><AvatarFallback>{player.name[0]}</AvatarFallback></Avatar>
                                            <p className="font-medium">{player.name}</p>
                                        </div>
                                        <p className="font-bold text-primary">{player.individualPoints || 0} pts</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                             <p className="text-muted-foreground text-center py-4 text-sm">No ranked players in this category yet.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

const playerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  category: z.enum(["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8"]),
});


function RegistrationDialog({ onRegistrationComplete, open, onOpenChange }: { onRegistrationComplete: () => void, open: boolean, onOpenChange: (open: boolean) => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof playerSchema>>({
    resolver: zodResolver(playerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = async (values: z.infer<typeof playerSchema>) => {
    if (!auth || !firestore) {
      toast({ variant: "destructive", title: "Error", description: "Firebase not configured." });
      return;
    }
    setIsSubmitting(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;
      
      const userProfile: Omit<UserProfile, 'id'> = {
        name: values.name,
        email: values.email,
        type: 'Jugador',
        status: 'Active',
        category: values.category,
        joinDate: new Date().toISOString().split('T')[0],
        individualPoints: 0,
        bookings: 0,
        avatar: `player${Math.floor(Math.random() * 6) + 1}`
      };

      await setDoc(doc(firestore, "users", user.uid), userProfile);

      toast({ title: "Account Created!", description: `Welcome, ${values.name}! You can now register for the tournament.` });
      form.reset();
      onRegistrationComplete();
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Your Player Account</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="player@example.com" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
             <FormField control={form.control} name="password" render={({ field }) => (
              <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" placeholder="••••••••" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem>
                <FormLabel>Initial Skill Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue placeholder="Select your category" /></SelectTrigger></FormControl>
                <SelectContent>
                    {Array.from({ length: 8 }, (_, i) => `C${i + 1}`).map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                </SelectContent>
                </Select>
                <FormMessage />
            </FormItem>
            )} />
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? "Creating..." : "Create Account"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}