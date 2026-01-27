"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Bot, PlusCircle, Trophy, Loader2 } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useFirestore } from "@/firebase";
import { collection, onSnapshot } from "firebase/firestore";
import { useState, useEffect } from "react";
import type { Tournament } from "@/lib/types";

export default function TournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const firestore = useFirestore();

  useEffect(() => {
    if (!firestore) return;

    const unsubscribe = onSnapshot(
      collection(firestore, "tournaments"),
      (snapshot) => {
        const tournamentsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<Tournament, "id">),
        }));
        setTournaments(tournamentsData);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestore]);

  const getBannerImage = (imageId: string | undefined) => {
    if (!imageId) return undefined;
    return PlaceHolderImages.find((img) => img.id === imageId);
  };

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

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tournaments</h1>
          <p className="text-muted-foreground">
            Manage your club's tournaments and events.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/tournaments/schedule-ai">
            <Button variant="outline">
              <Bot className="mr-2 h-4 w-4" /> AI Scheduler
            </Button>
          </Link>
          <Link href="/dashboard/tournaments/create">
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" /> Create Tournament
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((tournament) => {
            const banner = getBannerImage(tournament.bannerImage);
            const currentAttendees = tournament.registeredPairs?.length || 0;
            return (
              <Card
                key={tournament.id}
                className="overflow-hidden transition-shadow hover:shadow-lg"
              >
                {banner ? (
                  <div className="relative h-40 w-full">
                    <Image
                      src={banner.imageUrl}
                      alt={banner.description}
                      fill
                      style={{ objectFit: "cover" }}
                      data-ai-hint={banner.imageHint}
                    />
                  </div>
                ) : (
                  <div className="flex h-40 w-full items-center justify-center bg-muted">
                    <Trophy className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>{tournament.name}</CardTitle>
                      <CardDescription>{`${tournament.genderCategory} - ${tournament.skillCategory}`}</CardDescription>
                    </div>
                    {getStatusBadge(tournament.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-2 flex justify-between text-sm text-muted-foreground">
                    <span>
                      {new Date(tournament.startDate).toLocaleDateString()} -{" "}
                      {new Date(tournament.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>Participants</span>
                      <span>
                        {currentAttendees} /{" "}
                        {tournament.maxAttendees}
                      </span>
                    </div>
                    <Progress
                      value={
                        (currentAttendees /
                          tournament.maxAttendees) *
                        100
                      }
                    />
                  </div>
                </CardContent>
                <CardFooter>
                  <Link href={`/dashboard/tournaments/${tournament.id}`} className="w-full">
                    <Button className="w-full" variant="outline">
                      View Details
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
