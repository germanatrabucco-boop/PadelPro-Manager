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
  ChevronDown,
  ChevronUp,
  CheckCircle,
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Badge } from '@/components/ui/badge';

const CLUB_ID = 'main-club-data';

// Helper to create a consistent ID for a pair
const getPairId = (pair: Pair) => {
  return [pair.player1Id, pair.player2Id].sort().join('-');
};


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
  const [currentFixture, setCurrentFixture] = useState<Match[] | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingFixture, setIsGeneratingFixture] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  
  const [player1, setPlayer1] = useState('');
  const [player2, setPlayer2] = useState('');

  const [isAddPairOpen, setIsAddPairOpen] = useState(false);
  const [showGuestForm, setShowGuestForm] = useState(false);

  const tournamentId = params.id as string;
  
  const groupStageMatches = useMemo(() => currentFixture?.filter(m => m.round === 'Group Stage') || [], [currentFixture]);
  const knockoutMatches = useMemo(() => currentFixture?.filter(m => m.round !== 'Group Stage') || [], [currentFixture]);
  const hasGroupStage = useMemo(() => groupStageMatches.length > 0, [groupStageMatches]);
  const hasQuarterFinals = useMemo(() => knockoutMatches.some(m => m.round === 'Quarter-final'), [knockoutMatches]);
  const hasSemiFinals = useMemo(() => knockoutMatches.some(m => m.round === 'Semi-final'), [knockoutMatches]);
  const hasFinal = useMemo(() => knockoutMatches.some(m => m.round === 'Final'), [knockoutMatches]);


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
        const data = tournamentSnap.data();
        const tournamentData = { id: tournamentSnap.id, ...data } as Tournament;
        setTournament(tournamentData);
        setRegisteredPairs(tournamentData.registeredPairs || []);
        setAllocatedCourts(tournamentData.allocatedCourtNames || []);
        setCurrentFixture(tournamentData.fixture || null);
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
    if (!firestore || !tournament) return;
    setIsSaving(true);
    try {
      const tournamentRef = doc(firestore, 'tournaments', tournament.id);
      await updateDoc(tournamentRef, {
        registeredPairs: registeredPairs,
        allocatedCourtNames: allocatedCourts,
        currentAttendees: registeredPairs.length,
      });
       setTournament(prev => prev ? { ...prev, registeredPairs, allocatedCourtNames, currentAttendees: registeredPairs.length } : null);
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
      return prevFixture.map(match => 
        match.matchId === matchId ? { ...match, ...newProps } : match
      );
    });
  };

  const handleGenerateKnockouts = async () => {
    if (!currentFixture) {
      toast({ variant: 'destructive', title: 'Error', description: 'No fixture available.' });
      return;
    }
    
    const groupStageMatches = currentFixture.filter(m => m.round === 'Group Stage');
    if (groupStageMatches.some(m => !m.winner)) {
      toast({ variant: 'destructive', title: 'Incomplete Results', description: 'Please select a winner for all group stage matches.' });
      return;
    }

    setIsGeneratingFixture(true);

    const zones = groupStageMatches.reduce((acc, match) => {
      if (match.zone && !acc[match.zone]) {
        acc[match.zone] = [];
      }
      if(match.zone) acc[match.zone].push(match);
      return acc;
    }, {} as Record<string, Match[]>);

    const standings: Record<string, { pair: Pair, wins: number }[]> = {};

    for (const zone in zones) {
      const pairWins: Record<string, number> = {};
      const pairsInZone: Record<string, Pair> = {};

      zones[zone].forEach(match => {
        const pair1Id = getPairId(match.pair1);
        const pair2Id = getPairId(match.pair2);
        
        if (!pairWins[pair1Id]) { pairWins[pair1Id] = 0; pairsInZone[pair1Id] = match.pair1; }
        if (!pairWins[pair2Id]) { pairWins[pair2Id] = 0; pairsInZone[pair2Id] = match.pair2; }

        if (match.winner) {
          const winnerId = getPairId(match.winner);
          if(pairWins[winnerId] !== undefined) {
             pairWins[winnerId]++;
          }
        }
      });
      
      standings[zone] = Object.keys(pairWins).map(pairId => ({
        pair: pairsInZone[pairId],
        wins: pairWins[pairId],
      })).sort((a, b) => b.wins - a.wins);
    }

    if (Object.keys(standings).length !== 2) {
       toast({ variant: 'destructive', title: 'Error', description: 'Knockout generation currently supports exactly 2 zones.' });
       setIsGeneratingFixture(false);
       return;
    }

    const [zoneA, zoneB] = Object.keys(standings);
    const quarterFinals: Match[] = [
      { matchId: `QF-1-${tournamentId}`, round: 'Quarter-final', zone: 'Knockout', pair1: standings[zoneA][0].pair, pair2: standings[zoneB][1].pair },
      { matchId: `QF-2-${tournamentId}`, round: 'Quarter-final', zone: 'Knockout', pair1: standings[zoneB][0].pair, pair2: standings[zoneA][1].pair },
    ];
    
    const groupStageMatchesOnly = currentFixture.filter(m => m.round === 'Group Stage');
    const newFixture = [...groupStageMatchesOnly, ...quarterFinals];

    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, { fixture: newFixture });
      setCurrentFixture(newFixture);
      toast({ title: 'Knockout Stage Generated', description: 'Quarter-final matches are ready.' });
    } catch (error) {
       toast({ variant: 'destructive', title: 'Error', description: 'Could not save the knockout stage.' });
    } finally {
      setIsGeneratingFixture(false);
    }
  };
  
  const handleAdvanceToSemiFinals = async () => {
    if (!currentFixture) {
      toast({ variant: 'destructive', title: 'Error', description: 'No fixture available.' });
      return;
    }
  
    const quarterFinalMatches = knockoutMatches.filter(m => m.round === 'Quarter-final');
    if (quarterFinalMatches.length === 0 || quarterFinalMatches.some(m => !m.winner)) {
      toast({ variant: 'destructive', title: 'Incomplete Results', description: 'Please select a winner for all Quarter-final matches.' });
      return;
    }
  
    setIsGeneratingFixture(true);
    
    const winners = quarterFinalMatches.map(m => m.winner!);
    let semiFinalMatches: Match[] = [];
  
    for (let i = 0; i < winners.length; i += 2) {
      if (winners[i+1]) {
        semiFinalMatches.push({
          matchId: `SF-${i/2 + 1}-${tournamentId}`,
          round: 'Semi-final',
          zone: 'Knockout',
          pair1: winners[i],
          pair2: winners[i+1],
        });
      }
    }
    
    const previousMatches = currentFixture.filter(m => ['Group Stage', 'Quarter-final'].includes(m.round));
    const uniquePreviousMatches = Array.from(new Map(previousMatches.map(item => [item.matchId, item])).values());
    
    const newFixture = [...uniquePreviousMatches, ...semiFinalMatches];
    
    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, { fixture: newFixture });
      setCurrentFixture(newFixture);
      toast({ title: 'Semi-finals Generated', description: 'Semi-final matches are ready.' });
    } catch (error) {
       toast({ variant: 'destructive', title: 'Error', description: 'Could not save the semi-finals.' });
    } finally {
      setIsGeneratingFixture(false);
    }
  };

  const handleAdvanceToFinal = async () => {
    if (!currentFixture) {
        toast({ variant: 'destructive', title: 'Error', description: 'No fixture available.' });
        return;
    }

    const semiFinalMatches = knockoutMatches.filter(m => m.round === 'Semi-final');
    if (semiFinalMatches.length === 0 || semiFinalMatches.some(m => !m.winner)) {
      toast({ variant: 'destructive', title: 'Incomplete Results', description: 'Please select a winner for all Semi-final matches.' });
      return;
    }

    setIsGeneratingFixture(true);
    const winners = semiFinalMatches.map(m => m.winner!);
    
    if (winners.length < 2) {
        toast({ variant: 'destructive', title: 'Not enough winners', description: 'Need at least two semi-final winners to generate a final.' });
        setIsGeneratingFixture(false);
        return;
    }

    const finalMatch: Match = {
        matchId: `FINAL-1-${tournamentId}`,
        round: 'Final',
        zone: 'Knockout',
        pair1: winners[0],
        pair2: winners[1],
    };

    const previousMatches = currentFixture.filter(m => ['Group Stage', 'Quarter-final', 'Semi-final'].includes(m.round));
    const uniquePreviousMatches = Array.from(new Map(previousMatches.map(item => [item.matchId, item])).values());
    const newFixture = [...uniquePreviousMatches, finalMatch];

    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, { fixture: newFixture });
      setCurrentFixture(newFixture);
      toast({ title: 'Final Generated', description: 'The final match is ready.' });
    } catch (error) {
       toast({ variant: 'destructive', title: 'Error', description: 'Could not save the final match.' });
    } finally {
      setIsGeneratingFixture(false);
    }
  };

  const handleFinishTournament = async () => {
    if (!firestore || !tournament) return;
    setIsFinishing(true);
    try {
      const tournamentRef = doc(firestore, 'tournaments', tournamentId);
      await updateDoc(tournamentRef, { status: 'completed' });
      setTournament(prev => prev ? { ...prev, status: 'completed' } : null);
      toast({ title: 'Tournament Finished', description: 'The tournament has been marked as completed.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not finish the tournament.' });
    } finally {
      setIsFinishing(false);
    }
  };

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
             <div className="flex items-center gap-2">
                <Badge variant={tournament.status === 'open_for_registration' ? 'default' : 'secondary'}>{tournament.status.replace(/_/g, ' ')}</Badge>
                <div className="text-right">
                    <p className="text-sm text-muted-foreground">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
                    <p className="text-sm text-muted-foreground">{tournament.startTime} - {tournament.endTime}</p>
                </div>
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
      
      {!currentFixture && (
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
            <CardHeader>
            <CardTitle>Tournament Fixture</CardTitle>
            <CardDescription>Enter scores to determine who advances.</CardDescription>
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
                        {hasGroupStage && !hasQuarterFinals && (
                            <Button onClick={handleGenerateKnockouts} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Quarter-finals
                            </Button>
                        )}
                        {hasQuarterFinals && !hasSemiFinals && (
                            <Button onClick={handleAdvanceToSemiFinals} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Semi-finals
                            </Button>
                        )}
                        {hasSemiFinals && !hasFinal && (
                            <Button onClick={handleAdvanceToFinal} disabled={isGeneratingFixture}>
                                {isGeneratingFixture ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Generate Final
                            </Button>
                        )}
                         {hasGroupStage && (
                            <Button onClick={handleFinishTournament} variant="outline" disabled={isFinishing}>
                                {isFinishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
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

function TournamentFixture({ 
    matches, 
    getPlayerName,
    onMatchUpdate,
    disabled
}: { 
    matches: Match[], 
    getPlayerName: (id: string) => string,
    onMatchUpdate: (matchId: string, newProps: Partial<Match>) => void,
    disabled?: boolean
}) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    if (!matches) return {};
    return matches.reduce((acc, match) => {
        const key = match.round === 'Group Stage' ? match.zone : match.round;
        if (key && !acc[key]) {
            acc[key] = [];
        }
        if (key) acc[key].push(match);
        return acc;
    }, {} as Record<string, Match[]>);
  }, [matches]);

  useEffect(() => {
    // Open the first group by default, and subsequent groups as they appear.
    const groupKeys = Object.keys(groups);
    if (groupKeys.length > 0) {
      const latestGroup = groupKeys[groupKeys.length -1];
      setOpenGroups(prev => ({ ...prev, [latestGroup]: true }));
    }
  }, [groups]);

  const toggleGroup = (group: string) => {
    setOpenGroups(prev => ({...prev, [group]: !prev[group]}));
  }

  if (!matches || matches.length === 0) {
    return null;
  }

  const roundOrder = ['Group Stage', 'Quarter-final', 'Semi-final', 'Final'];

  const sortedGroupNames = Object.keys(groups).sort((a, b) => {
    const aIsGroupStage = a.startsWith('Zone');
    const bIsGroupStage = b.startsWith('Zone');
    if (aIsGroupStage && !bIsGroupStage) return -1;
    if (!aIsGroupStage && bIsGroupStage) return 1;
    if (aIsGroupStage && bIsGroupStage) return a.localeCompare(b);
  
    const aIndex = roundOrder.indexOf(a);
    const bIndex = roundOrder.indexOf(b);
    return aIndex - bIndex;
  });


  return (
    <div className="space-y-4">
        {sortedGroupNames.map((groupName) => {
            const groupMatches = groups[groupName];
            const uniqueGroupMatches = Array.from(new Map(groupMatches.map(item => [item.matchId, item])).values());
            return (
            <Collapsible key={groupName} open={openGroups[groupName] || false} onOpenChange={() => toggleGroup(groupName)}>
                <CollapsibleTrigger asChild>
                <div className="flex w-full items-center justify-between rounded-lg border p-4 cursor-pointer hover:bg-accent">
                    <h3 className="text-lg font-semibold">{groupName}</h3>
                    <Button variant="ghost" size="sm">
                    {openGroups[groupName] ? <ChevronUp /> : <ChevronDown />}
                    </Button>
                </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="p-2">
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Pair 1</TableHead>
                        <TableHead>Pair 2</TableHead>
                        <TableHead className="w-[150px]">Score</TableHead>
                        <TableHead className="w-[250px]">Winner</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {uniqueGroupMatches.map(match => (
                            <TableRow key={match.matchId}>
                                <TableCell>
                                    <p>{getPlayerName(match.pair1.player1Id)}</p>
                                    <p className="text-xs text-muted-foreground">{getPlayerName(match.pair1.player2Id)}</p>
                                </TableCell>
                                <TableCell>
                                    <p>{getPlayerName(match.pair2.player1Id)}</p>
                                    <p className="text-xs text-muted-foreground">{getPlayerName(match.pair2.player2Id)}</p>
                                </TableCell>
                                <TableCell>
                                    <Input 
                                        placeholder="e.g., 6-2, 6-4" 
                                        value={match.score || ''}
                                        disabled={disabled}
                                        onChange={(e) => onMatchUpdate(match.matchId, { score: e.target.value })}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Select
                                        value={match.winner ? getPairId(match.winner) : ''}
                                        disabled={disabled}
                                        onValueChange={(value) => {
                                            const winnerPair = value === getPairId(match.pair1) ? match.pair1 : match.pair2;
                                            onMatchUpdate(match.matchId, { winner: winnerPair });
                                        }}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Winner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={getPairId(match.pair1)}>
                                                {getPlayerName(match.pair1.player1Id)} / {getPlayerName(match.pair1.player2Id)}
                                            </SelectItem>
                                            <SelectItem value={getPairId(match.pair2)}>
                                                {getPlayerName(match.pair2.player1Id)} / {getPlayerName(match.pair2.player2Id)}
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                    </Table>
                </CollapsibleContent>
            </Collapsible>
            )
        })}
    </div>
  )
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
