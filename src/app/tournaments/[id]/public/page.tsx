'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { doc, onSnapshot, collection, getDocs } from 'firebase/firestore';
import { firestore } from '@/firebase'; // Direct import to avoid auth hooks
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Loader2, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Tournament, UserProfile } from '@/lib/types';
import { TournamentFixture } from '@/components/tournament-fixture';
import { Logo } from '@/components/logo';

export default function PublicTournamentPage() {
  const params = useParams();
  const tournamentId = params.id as string;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlayers = useCallback(async () => {
    if (!firestore) return;
    try {
      const playersCollection = collection(firestore, 'users');
      const playersSnap = await getDocs(playersCollection);
      const playersList = playersSnap.docs.map(d => ({ id: d.id, ...d.data() } as UserProfile));
      setPlayers(playersList);
    } catch (error) {
      console.error("Failed to fetch players:", error);
    }
  }, []);

  useEffect(() => {
    if (!firestore || !tournamentId) return;

    fetchPlayers();

    const tournamentRef = doc(firestore, 'tournaments', tournamentId);
    const unsubscribe = onSnapshot(tournamentRef, (docSnap) => {
      if (docSnap.exists()) {
        setTournament({ id: docSnap.id, ...docSnap.data() } as Tournament);
      } else {
        setTournament(null);
      }
      setIsLoading(false);
    }, (error) => {
        console.error("Failed to subscribe to tournament updates:", error);
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, [firestore, tournamentId, fetchPlayers]);

  const getPlayerName = (playerId: string) => {
    return players.find(p => p.id === playerId)?.name || 'Unknown Player';
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open_for_registration":
        return (
          <Badge className="bg-green-500/20 text-green-700 border-green-500/20 hover:bg-green-500/30">
            Open for Registration
          </Badge>
        );
      case "in_progress":
        return (
          <Badge className="bg-blue-500/20 text-blue-700 border-blue-500/20 hover:bg-blue-500/30">
            In Progress
          </Badge>
        );
      case "completed":
        return <Badge variant="secondary">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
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
    return (
      <div className="flex h-screen flex-col items-center justify-center text-center">
        <Trophy className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold">Tournament Not Found</h1>
        <p className="text-muted-foreground">The link may be broken or the tournament may have been removed.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
        <header className="flex flex-col items-center gap-4 text-center py-8">
            <Logo />
            <h1 className="text-4xl font-bold tracking-tight">{tournament.name}</h1>
            <p className="text-xl text-muted-foreground">{tournament.category}</p>
             <div className="flex items-center gap-4">
                {getStatusBadge(tournament.status)}
                <span className="text-muted-foreground">
                    {new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}
                </span>
            </div>
        </header>

      {tournament.fixture && tournament.fixture.length > 0 ? (
         <Card className="border-none shadow-none">
            <CardContent className="p-0">
                 <TournamentFixture 
                    matches={tournament.fixture} 
                    getPlayerName={getPlayerName}
                    disabled={true}
                />
            </CardContent>
        </Card>
      ) : (
        <Card className="text-center py-12">
            <CardHeader>
                <CardTitle>Fixture Not Available</CardTitle>
                <CardDescription>The fixture for this tournament has not been generated yet. Please check back later.</CardDescription>
            </CardHeader>
        </Card>
      )}
      <footer className="text-center text-muted-foreground text-sm py-8">
        <p>Powered by PadelPro Manager</p>
      </footer>
    </div>
  );
}
