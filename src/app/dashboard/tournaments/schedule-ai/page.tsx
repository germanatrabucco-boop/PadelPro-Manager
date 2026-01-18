import { ScheduleForm } from "./schedule-form";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

export default function ScheduleAiPage() {
  return (
    <div className="container mx-auto max-w-3xl py-8">
      <div className="mb-6">
        <Link href="/dashboard/tournaments">
            <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Tournaments
            </Button>
        </Link>
      </div>
      <Card className="shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            Automated Match Scheduling
          </CardTitle>
          <CardDescription className="text-base">
            Use AI to generate an optimal match schedule for your tournament.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScheduleForm />
        </CardContent>
      </Card>
    </div>
  );
}
