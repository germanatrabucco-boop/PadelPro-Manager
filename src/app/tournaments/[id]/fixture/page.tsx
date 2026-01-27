'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { doc, onSnapshot, collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Loader2, Trophy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Tournament, UserProfile } from '@/lib/types';
import { TournamentFixture } from '@/components/tournament-fixture';
import { Badge } from '@/components/ui/badge';

export default function PublicFixturePage() {
  const params = useParams();
  const firestore = useFirestore();
  const { toast } = useToast();

  const tournamentId = params.id as string;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const getPlayerName = useCallback((playerId: string) => {
    return players.find(p => p.id === playerId)?.name || 'Unknown Player';
  }, [players]);


  useEffect(() => {
    if (!firestore || !tournamentId) return;

    setIsLoading(true);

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

  return (
    <div className="space-y-8">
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
                <div className="flex items-center gap-4">
                    <Badge variant={tournament.status === 'open_for_registration' ? 'default' : (tournament.status === 'in_progress' ? 'secondary' : 'outline')} className="text-base">{tournament.status.replace(/_/g, ' ')}</Badge>
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
                        <p className="text-sm text-muted-foreground">{tournament.startTime} - {tournament.endTime}</p>
                    </div>
                </div>
            </div>
        </CardHeader>
      </Card>

      {tournament.fixture && (
         <Card>
            <CardHeader>
              <CardTitle>Tournament Fixture</CardTitle>
              <CardDescription>Real-time results. The page will update automatically.</CardDescription>
            </CardHeader>
            <CardContent>
                 <TournamentFixture 
                    matches={tournament.fixture} 
                    getPlayerName={getPlayerName}
                    disabled={true}
                />
            </CardContent>
        </Card>
      )}
      
       {!tournament.fixture && (
         <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              The fixture for this tournament has not been generated yet.
            </CardContent>
        </Card>
       )}
    </div>
  );
}
