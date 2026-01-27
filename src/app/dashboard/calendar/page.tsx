"use client";
import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, PlusCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const courts = ["Court 1", "Court 2", "Court 3", "Court 4 (Crystal)"];
const timeSlots = Array.from({ length: 15 }, (_, i) => `${i + 8}:00`); // 8:00 to 22:00

// Mock bookings
const bookings = {
  "Court 2": { "10:00": "Private Class", "19:00": "Monthly Subscription" },
  "Court 4 (Crystal)": { "18:00": "Player Booking" },
};

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = React.useState<Date>();

  React.useEffect(() => {
    setSelectedDate(new Date());
  }, []);

  const getBooking = (court: string, time: string) => {
    // @ts-ignore
    return bookings[court]?.[time];
  };

  const bookingColorClass = (booking: string) => {
    if (!booking) return "bg-green-100 dark:bg-green-900/30 hover:bg-green-200 dark:hover:bg-green-800/50";
    if (booking === "Private Class") return "bg-blue-200 dark:bg-blue-900/50";
    if (booking === "Monthly Subscription") return "bg-purple-200 dark:bg-purple-900/50";
    return "bg-yellow-200 dark:bg-yellow-900/50";
  };
  
  const bookingTextColorClass = (booking: string) => {
    if (!booking) return "text-green-700 dark:text-green-300";
    if (booking === "Private Class") return "text-blue-800 dark:text-blue-300";
    if (booking === "Monthly Subscription") return "text-purple-800 dark:text-purple-300";
    return "text-yellow-800 dark:text-yellow-300";
  };


  return (
    <div className="space-y-8">
       <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Court Calendar</h1>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="icon">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-xl font-semibold">
                {selectedDate ? (
                  selectedDate.toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                ) : (
                  <span className="inline-block h-7 w-64 animate-pulse rounded-md bg-muted" />
                )}
              </h2>
              <Button variant="outline" size="icon">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" /> New Booking
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Booking</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="player" className="text-right">Player</Label>
                    <Input id="player" defaultValue="John Doe" className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="court" className="text-right">Court</Label>
                    <Input id="court" defaultValue="Court 1" className="col-span-3" />
                  </div>
                   <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="time" className="text-right">Time</Label>
                    <Input id="time" defaultValue="14:00" className="col-span-3" />
                  </div>
                  <Button>Confirm Booking</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <div className="grid min-w-max grid-cols-1 divide-y divide-border">
              <div className={`sticky top-0 z-10 grid grid-cols-[6rem_repeat(${courts.length},_minmax(150px,_1fr))] bg-muted/50 font-semibold`}>
                <div className="p-3">Time</div>
                {courts.map((court) => (
                  <div key={court} className="p-3 text-center border-l border-border">
                    {court}
                  </div>
                ))}
              </div>
              {timeSlots.map((time) => (
                <div
                  key={time}
                  className={`grid grid-cols-[6rem_repeat(${courts.length},_minmax(150px,_1fr))] items-stretch`}
                >
                  <div className="p-3 font-medium flex items-center">{time}</div>
                  {courts.map((court) => {
                    const booking = getBooking(court, time);
                    return (
                      <div
                        key={`${court}-${time}`}
                        className={`min-h-[60px] border-l border-border p-2 text-xs transition-colors cursor-pointer flex items-center justify-center text-center ${bookingColorClass(
                          booking
                        )} ${bookingTextColorClass(booking)}`}
                      >
                        {booking || (
                          <span className="opacity-50 group-hover:opacity-100">
                            Available
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
