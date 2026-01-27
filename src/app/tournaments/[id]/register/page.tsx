'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { doc, onSnapshot, updateDoc, arrayUnion, arrayRemove, runTransaction, collection } from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Users, UserPlus, Handshake, Sword, LogIn, Trophy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Tournament, UserProfile, Pair } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


export default function TournamentRegistrationPage() {
    const params = useParams();
    const firestore = useFirestore();
    const user = useUser();
    const { toast } = useToast();

    const tournamentId = params.id as string;
    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [players, setPlayers] = useState<UserProfile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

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
                setTournament({ id: doc.id, ...doc.data() } as Tournament);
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
        <div className="max-w-4xl mx-auto space-y-8">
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
                        <div className="text-right">
                            <Badge variant="secondary" className="text-base">{tournament.status.replace(/_/g, ' ')}</Badge>
                            <p className="text-sm text-muted-foreground mt-1">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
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
                {!user ? (
                    <CardContent className="p-6 text-center">
                        <h3 className="text-xl font-semibold mb-2">Join the Tournament!</h3>
                        <p className="text-muted-foreground mb-4">You need to be logged in to register.</p>
                        <Link href="/login">
                            <Button>
                                <LogIn className="mr-2 h-4 w-4" />
                                Login to Register
                            </Button>
                        </Link>
                    </CardContent>
                ) : (
                    <CardContent className="p-6">
                        {isUserRegistered ? (
                             <div className="text-center p-4 rounded-lg bg-green-500/10 text-green-700">
                                <h3 className="font-semibold text-lg">You are registered for this tournament!</h3>
                            </div>
                        ) : canRegister ? (
                             <div className="text-center">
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
                             </div>
                        ) : (
                             <div className="text-center p-4 rounded-lg bg-yellow-500/10 text-yellow-700">
                                <h3 className="font-semibold text-lg">Registration is currently closed or full.</h3>
                            </div>
                        )}
                    </CardContent>
                )}
            </Card>

            <div className="grid md:grid-cols-2 gap-8">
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
                                         {canRegister && user?.uid !== pair.player1Id && (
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
        </div>
    );
}

    