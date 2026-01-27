
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  doc,
  getDoc,
  getDocs,
  collection,
  updateDoc,
  setDoc,
  writeBatch,
  increment,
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
  Shuffle,
  CheckCircle,
  Share2,
  UserPlus,
  Euro,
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
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Tournament, UserProfile, Pair, Court, Match } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { generateFixture } from '@/ai/flows/generate-tournament-fixture';
import { Badge } from '@/components/ui/badge';
import { TournamentFixture, getPairId } from '@/components/tournament-fixture';


const CLUB_ID = 'main-club-data';

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();

  const tournamentId = params.id as string;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  
  // Local state for UI management before saving to Firestore
  const [registeredPairs, setRegisteredPairs] = useState<Pair[]>([]);
  const [allocatedCourts, setAllocatedCourts] = useState<string[]>([]);
  const [currentFixture, setCurrentFixture] = useState<Match[] | null>(null);

  const hasGroupStage = useMemo(() => currentFixture?.some(m => m.round === 'Group Stage') || false, [currentFixture]);
  const hasQuarterFinals = useMemo(() => currentFixture?.some(m => m.round === 'Quarter-final') || false, [currentFixture]);
  const hasSemiFinals = useMemo(() => currentFixture?.some(m => m.round === 'Semi-final') || false, [currentFixture]);
  const hasFinal = useMemo(() => currentFixture?.some(m => m.round === 'Final') || false, [currentFixture]);

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingFixture, setIsGeneratingFixture] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  
  // Dialog state
  const [isAddPairOpen, setIsAddPairOpen] = useState(false);
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [player1, setPlayer1] = useState('');
  const [player2, setPlayer2] = useState('');
  
  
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
      
      try {
        const tournamentRef = doc(firestore, 'tournaments', tournamentId);
        const tournamentSnap = await getDoc(tournamentRef);
        
        if (tournamentSnap.exists()) {
          const data = tournamentSnap.data();
          const tournamentData = { id: tournamentSnap.id, ...data } as Tournament;
          setTournament(tournamentData);
          // Initialize local state from Firestore data
          setRegisteredPairs(tournamentData.registeredPairs || []);
          setAllocatedCourts(tournamentData.allocatedCourtNames || []);
          setCurrentFixture(tournamentData.fixture || null);
        } else {
          toast({ variant: 'destructive', title: 'Error', description: 'Tournament not found.' });
          router.push('/dashboard/tournaments');
          return;
        }

        await fetchPlayers();
        
        const clubRef = doc(firestore, 'clubs', CLUB_ID);
        const clubSnap = await getDoc(clubRef);
        if (clubSnap.exists()) {
          setCourts(clubSnap.data()?.courts || []);
        }
      } catch (error) {
        console.error("Failed to fetch tournament data:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load tournament data.' });
      } finally {
        setIsLoading(false);
      }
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
    if (!firestore || !tournament) return;
    setIsSaving(true);
    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, {
        registeredPairs: registeredPairs,
        allocatedCourtNames: allocatedCourts,
      });
       setTournament(prev => prev ? { ...prev, registeredPairs, allocatedCourtNames: allocatedCourts } : null);
      toast({ title: 'Success', description: 'Tournament details saved.' });
    } catch(error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not save changes.' });
    } finally {
      setIsSaving(false);
    }
  }

  const handleGenerateFixture = async () => {
    if (!firestore || !tournamentId || allocatedCourts.length === 0 || registeredPairs.length < 2) {
      toast({ variant: 'destructive', title: 'Cannot Generate Fixture', description: 'Please allocate at least one court and register at least two pairs.' });
      return;
    }
    setIsGeneratingFixture(true);
    try {
      const result = await generateFixture({ pairs: registeredPairs, courts: allocatedCourts });
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, {
        fixture: result.fixture,
        status: 'in_progress',
      });
      
      const updatedFixture = result.fixture;
      setCurrentFixture(updatedFixture);
      setTournament(prev => prev ? { ...prev, fixture: updatedFixture, status: 'in_progress' } : null);

      toast({ title: 'Fixture Generated!', description: 'The group stage has been created.' });
    } catch (error) {
      console.error('Fixture Generation Error:', error);
      toast({ variant: 'destructive', title: 'Fixture Generation Failed', description: 'Could not generate the fixture. Please try again.' });
    } finally {
      setIsGeneratingFixture(false);
    }
  };

  const handleUpdateMatch = (matchId: string, newProps: Partial<Match>) => {
    setCurrentFixture(prevFixture => {
      if (!prevFixture) return null;
      const uniqueMatches = Array.from(new Map(prevFixture.map(item => [item.matchId, item])).values());
      return uniqueMatches.map(match => 
        match.matchId === matchId ? { ...match, ...newProps } : match
      );
    });
  };
  
  const generateRound = async (
    newRound: 'Quarter-final' | 'Semi-final' | 'Final',
    sourceRound: 'Group Stage' | 'Quarter-final' | 'Semi-final',
    title: string,
    description: string
  ) => {
    if (!currentFixture) {
      toast({ variant: 'destructive', title: 'Error', description: 'No fixture available.' });
      return;
    }
    
    const sourceMatches = currentFixture.filter(m => m.round === sourceRound);
    if (sourceMatches.length === 0 || sourceMatches.some(m => !m.winner)) {
      toast({ variant: 'destructive', title: 'Incomplete Results', description: `Please select a winner for all ${sourceRound} matches.` });
      return;
    }

    setIsGeneratingFixture(true);

    let nextRoundMatches: Match[] = [];

    if (sourceRound === 'Group Stage') {
      const zones = sourceMatches.reduce((acc, match) => {
        if (match.zone && !acc[match.zone]) acc[match.zone] = [];
        if(match.zone) acc[match.zone].push(match);
        return acc;
      }, {} as Record<string, Match[]>);

      const standings: Record<string, { pair: Pair, wins: number }[]> = {};
      for (const zone in zones) {
        const pairWins: Record<string, number> = {};
        const pairsInZone: Record<string, Pair> = {};

        zones[zone].forEach(match => {
          if (!match.pair1 || !match.pair2) return;
          const pair1Id = getPairId(match.pair1);
          const pair2Id = getPairId(match.pair2);
          if (!pairWins[pair1Id]) { pairWins[pair1Id] = 0; pairsInZone[pair1Id] = match.pair1; }
          if (!pairWins[pair2Id]) { pairWins[pair2Id] = 0; pairsInZone[pair2Id] = match.pair2; }
          if (match.winner) {
            const winnerId = getPairId(match.winner);
            if(pairWins[winnerId] !== undefined) pairWins[winnerId]++;
          }
        });
        standings[zone] = Object.keys(pairWins).map(pairId => ({
          pair: pairsInZone[pairId],
          wins: pairWins[pairId],
        })).sort((a, b) => b.wins - a.wins);
      }

      if (Object.keys(standings).length !== 2 || !standings[Object.keys(standings)[0]][1] || !standings[Object.keys(standings)[1]][1]) {
         toast({ variant: 'destructive', title: 'Error', description: 'Knockout generation currently supports exactly 2 zones with at least 2 pairs each.' });
         setIsGeneratingFixture(false);
         return;
      }
      const [zoneA, zoneB] = Object.keys(standings);
      nextRoundMatches = [
        { matchId: `QF-1-${tournamentId}`, round: newRound, zone: 'Knockout', pair1: standings[zoneA][0].pair, pair2: standings[zoneB][1].pair },
        { matchId: `QF-2-${tournamentId}`, round: newRound, zone: 'Knockout', pair1: standings[zoneB][0].pair, pair2: standings[zoneA][1].pair },
      ];
    } else {
      const winners = sourceMatches.map(m => m.winner!).filter(Boolean);
      for (let i = 0; i < winners.length; i += 2) {
        if (winners[i+1]) {
          nextRoundMatches.push({
            matchId: `${newRound.slice(0,2)}-${i/2 + 1}-${tournamentId}`,
            round: newRound,
            zone: 'Knockout',
            pair1: winners[i],
            pair2: winners[i+1],
          });
        }
      }
    }
    
    // Filter out old matches of the new round and subsequent rounds
    const previousRounds = ['Group Stage', 'Quarter-final', 'Semi-final', 'Final'];
    const newRoundIndex = previousRounds.indexOf(newRound);
    
    const fixtureToKeep = currentFixture.filter(m => {
        const matchRoundIndex = previousRounds.indexOf(m.round);
        return matchRoundIndex < newRoundIndex;
    });

    const newFixture = [...fixtureToKeep, ...nextRoundMatches];
    
    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, { fixture: newFixture });
      setCurrentFixture(newFixture);
      toast({ title: title, description: description });
    } catch (error) {
       toast({ variant: 'destructive', title: 'Error', description: `Could not save the ${newRound} matches.` });
    } finally {
      setIsGeneratingFixture(false);
    }
  };

  const handleFinishTournament = async () => {
    if (!firestore || !tournament || !tournament.fixture) return;

    setIsFinishing(true);
    
    try {
        const batch = writeBatch(firestore);

        // Point values for each stage
        const pointValues = {
            champion: 1000,
            finalist: 600,
            semifinalist: 360,
            quarterfinalist: 180,
        };

        // This map will hold the points awarded *for this tournament*
        const tournamentPlayerPoints = new Map<string, number>();

        const getLoser = (match: Match) => {
            if (!match.winner || !match.pair1 || !match.pair2) return null;
            return getPairId(match.pair1) === getPairId(match.winner) ? match.pair2 : match.pair1;
        };

        // Determine points based on elimination round
        tournament.fixture.forEach(match => {
            const loser = getLoser(match);
            if (loser) {
                const loserIds = [loser.player1Id, loser.player2Id].filter(Boolean) as string[];
                let points = 0;
                if (match.round === 'Final') points = pointValues.finalist;
                else if (match.round === 'Semi-final') points = pointValues.semifinalist;
                else if (match.round === 'Quarter-final') points = pointValues.quarterfinalist;
                
                if (points > 0) {
                    loserIds.forEach(id => tournamentPlayerPoints.set(id, points));
                }
            }
        });

        // Award points to the champion
        const finalMatch = tournament.fixture.find(m => m.round === 'Final');
        if (finalMatch && finalMatch.winner) {
            const winnerIds = [finalMatch.winner.player1Id, finalMatch.winner.player2Id].filter(Boolean) as string[];
            winnerIds.forEach(id => tournamentPlayerPoints.set(id, pointValues.champion));
        }

        // Use the map to update player points in a batch
        for (const [playerId, points] of tournamentPlayerPoints.entries()) {
            if (playerId && points > 0) {
                 const playerRef = doc(firestore, 'users', playerId);
                 batch.update(playerRef, { individualPoints: increment(points) });
            }
        }

        // Update tournament status to 'completed'
        const tournamentRef = doc(firestore, 'tournaments', tournamentId);
        batch.update(tournamentRef, { status: 'completed' });
        
        // Commit all the changes
        await batch.commit();

        setTournament(prev => prev ? { ...prev, status: 'completed' } : null);
        toast({ title: 'Tournament Finished', description: tournamentPlayerPoints.size > 0 ? 'Points have been awarded.' : 'Tournament marked as complete.' });

    } catch (error: any) {
        console.error("Error finishing tournament:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not finish the tournament.' });
    } finally {
        setIsFinishing(false);
    }
};

  const getPlayerName = (playerId: string) => {
    return players.find(p => p.id === playerId)?.name || 'Unknown Player';
  }

  const handlePublish = () => {
    const publicUrl = `${window.location.origin}/tournaments/${tournamentId}/fixture`;
    window.open(publicUrl, '_blank');
  };
  
  const handleShareRegistration = () => {
    const publicUrl = `${window.location.origin}/tournaments/${tournamentId}/register`;
    window.open(publicUrl, '_blank');
  };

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
              <CardDescription className="mt-1">{`${tournament.genderCategory} - ${tournament.skillCategory}`}</CardDescription>
            </div>
             <div className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  {tournament.status === 'open_for_registration' && (
                      <Button variant="outline" onClick={handleShareRegistration}>
                          <UserPlus className="mr-2 h-4 w-4" />
                          Share Registration
                      </Button>
                  )}
                  {currentFixture && (
                      <Button variant="outline" onClick={handlePublish}>
                          <Share2 className="mr-2 h-4 w-4" />
                          Share Fixture
                      </Button>
                  )}
              </div>
                <Badge variant={tournament.status === 'open_for_registration' ? 'default' : (tournament.status === 'in_progress' ? 'secondary' : 'outline')}>{tournament.status.replace(/_/g, ' ')}</Badge>
                <div className="text-right">
                    <p className="text-sm text-muted-foreground">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
                    <p className="text-sm text-muted-foreground">{tournament.startTime} - {tournament.endTime}</p>
                </div>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between items-center">
             <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">Participants</span>
                    <span>{registeredPairs.length} / {tournament.maxAttendees}</span>
                </div>
                <Progress value={progressValue} />
            </div>
            {tournament.cost && (
                <div className="flex items-center text-lg font-semibold">
                    <Euro className="mr-2 h-5 w-5 text-muted-foreground" />
                    <span>{tournament.cost} per player</span>
                </div>
            )}
          </div>
        </CardHeader>
      </Card>
      
      {tournament.status === 'open_for_registration' && (
        <div className="space-y-8">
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
                            <TableCell>{pair.player2Id ? getPlayerName(pair.player2Id) : <Badge variant="secondary">Looking for partner</Badge>}</TableCell>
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
            
            <div className="flex justify-end mt-8 gap-4">
                <Button size="lg" onClick={handleSaveChanges} disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Changes
                </Button>
                <Button size="lg" onClick={handleGenerateFixture} disabled={isGeneratingFixture || isSaving}>
                    {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Shuffle className="mr-2 h-4 w-4" />}
                    {isGeneratingFixture ? 'Generating...' : 'Generate Fixture'}
                </Button>
            </div>
        </div>
      )}

      {currentFixture && (
         <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Tournament Fixture</CardTitle>
                    <CardDescription>Enter scores and select winners to determine who advances.</CardDescription>
                </div>
            </CardHeader>
            <CardContent>
                 <TournamentFixture 
                    matches={currentFixture} 
                    getPlayerName={getPlayerName}
                    onMatchUpdate={handleUpdateMatch}
                    disabled={tournament.status === 'completed'}
                />
            </CardContent>
             <CardFooter className="flex flex-col items-start gap-4">
                {tournament.status === 'in_progress' && (
                    <div className="flex flex-wrap gap-4">
                        {!hasGroupStage && !hasQuarterFinals && !hasSemiFinals && !hasFinal && (
                            <Button onClick={handleGenerateFixture} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Fixture
                            </Button>
                        )}
                        {hasGroupStage && !hasQuarterFinals && (
                            <Button onClick={() => generateRound('Quarter-final', 'Group Stage', 'Knockout Stage Generated', 'Quarter-final matches are ready.')} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Quarter-finals
                            </Button>
                        )}
                        {hasQuarterFinals && !hasSemiFinals && (
                            <Button onClick={() => generateRound('Semi-final', 'Quarter-final', 'Semi-finals Generated', 'Semi-final matches are ready.')} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Semi-finals
                            </Button>
                        )}
                        {hasSemiFinals && !hasFinal && (
                            <Button onClick={() => generateRound('Final', 'Semi-final', 'Final Generated', 'The final match is ready.')} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Final
                            </Button>
                        )}
                         {(hasGroupStage || hasQuarterFinals || hasSemiFinals || hasFinal) && (
                            <Button onClick={handleFinishTournament} variant="destructive" disabled={isFinishing}>
                                {isFinishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                Finish Tournament
                            </Button>
                        )}
                    </div>
                )}
                 {tournament.status === 'completed' && (
                    <div className="flex items-center gap-2 font-semibold text-green-600">
                        <CheckCircle className="h-5 w-5" />
                        <span>Tournament Completed</span>
                    </div>
                 )}
             </CardFooter>
        </Card>
      )}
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
