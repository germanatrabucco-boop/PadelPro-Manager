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
import { Bot, PlusCircle } from "lucide-react";
import { tournaments } from "@/lib/data";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function TournamentsPage() {
  const getBannerImage = (imageId: string) => {
    return PlaceHolderImages.find((img) => img.id === imageId);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open_for_registration':
        return <Badge className="bg-green-500/20 text-green-700 border-green-500/20 hover:bg-green-500/30">Open for Registration</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-500/20 text-blue-700 border-blue-500/20 hover:bg-blue-500/30">In Progress</Badge>;
      case 'completed':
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tournaments.map((tournament) => {
          const banner = getBannerImage(tournament.bannerImage);
          return (
            <Card key={tournament.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              {banner && (
                <div className="relative h-40 w-full">
                  <Image
                    src={banner.imageUrl}
                    alt={banner.description}
                    fill
                    style={{ objectFit: 'cover' }}
                    data-ai-hint={banner.imageHint}
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{tournament.name}</CardTitle>
                        <CardDescription>{tournament.category}</CardDescription>
                    </div>
                    {getStatusBadge(tournament.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between text-sm text-muted-foreground mb-2">
                  <span>
                    {new Date(tournament.startDate).toLocaleDateString()} -{" "}
                    {new Date(tournament.endDate).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Participants</span>
                    <span>
                      {tournament.currentAttendees} / {tournament.maxAttendees}
                    </span>
                  </div>
                  <Progress
                    value={
                      (tournament.currentAttendees / tournament.maxAttendees) * 100
                    }
                  />
                </div>
              </CardContent>
              <CardFooter>
                 <Button className="w-full" variant="outline">View Details</Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
