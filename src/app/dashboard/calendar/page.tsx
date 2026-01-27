"use client";
import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, PlusCircle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFirestore } from "@/firebase";
import { collection, onSnapshot, doc, query, where } from "firebase/firestore";
import type { Court, Booking } from "@/lib/types";


const timeSlots = Array.from({ length: 15 }, (_, i) => `${i + 8}:00`); // 8:00 to 22:00

export default function CalendarPage() {
  const firestore = useFirestore();
  const [courts, setCourts] = useState<Court[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;
    setIsLoading(true);
    const clubRef = doc(firestore, 'clubs', 'main-club-data');
    const unsubCourts = onSnapshot(clubRef, (docSnap) => {
      if (docSnap.exists()) {
        setCourts(docSnap.data().courts || []);
      }
    });
    return () => unsubCourts();
  }, [firestore]);

  useEffect(() => {
    if (!firestore) return;
    
    const formattedDate = selectedDate.toISOString().split('T')[0];
    const bookingsQuery = query(collection(firestore, "bookings"), where("date", "==", formattedDate));
    
    const unsubBookings = onSnapshot(bookingsQuery, (snapshot) => {
      const bookingsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as Booking));
      setBookings(bookingsData);
      setIsLoading(false);
    });

    return () => unsubBookings();
  }, [firestore, selectedDate]);


  const getBooking = (courtName: string, time: string) => {
    return bookings.find(b => b.courtName === courtName && b.time === time && b.status !== 'Cancelled');
  };

  const bookingColorClass = (bookingType?: string) => {
    if (!bookingType) return "bg-green-100 dark:bg-green-900/30 hover:bg-green-200 dark:hover:bg-green-800/50";
    if (bookingType === "Private Class") return "bg-blue-200 dark:bg-blue-900/50";
    if (bookingType === "Monthly Subscription") return "bg-purple-200 dark:bg-purple-900/50";
    if (bookingType === "Player Booking") return "bg-yellow-200 dark:bg-yellow-900/50";
    return "bg-gray-200 dark:bg-gray-700";
  };
  
  const bookingTextColorClass = (bookingType?: string) => {
    if (!bookingType) return "text-green-700 dark:text-green-300";
    if (bookingType === "Private Class") return "text-blue-800 dark:text-blue-300";
    if (bookingType === "Monthly Subscription") return "text-purple-800 dark:text-purple-300";
    if (bookingType === "Player Booking") return "text-yellow-800 dark:text-yellow-300";
    return "text-gray-800 dark:text-gray-300";
  };
  
  const handleDateChange = (amount: number) => {
    setSelectedDate(prevDate => {
        const newDate = new Date(prevDate);
        newDate.setDate(newDate.getDate() + amount);
        return newDate;
    });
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
              <Button variant="outline" size="icon" onClick={() => handleDateChange(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-xl font-semibold">
                {selectedDate.toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                })}
              </h2>
              <Button variant="outline" size="icon" onClick={() => handleDateChange(1)}>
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
             {isLoading ? (
                <div className="flex h-96 items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            ) : (
                <div className="grid min-w-max grid-cols-1 divide-y divide-border">
                  <div className={`sticky top-0 z-10 grid bg-muted/50 font-semibold`} style={{gridTemplateColumns: `6rem repeat(${courts.length}, minmax(150px, 1fr))`}}>
                    <div className="p-3">Time</div>
                    {courts.map((court) => (
                      <div key={court.name} className="p-3 text-center border-l border-border">
                        {court.name}
                      </div>
                    ))}
                  </div>
                  {timeSlots.map((time) => (
                    <div
                      key={time}
                      className={`grid items-stretch`}
                      style={{gridTemplateColumns: `6rem repeat(${courts.length}, minmax(150px, 1fr))`}}
                    >
                      <div className="p-3 font-medium flex items-center">{time}</div>
                      {courts.map((court) => {
                        const booking = getBooking(court.name, time);
                        const bookingType = booking?.type;
                        const bookingPlayer = booking?.playerName;
                        return (
                          <div
                            key={`${court.name}-${time}`}
                            className={`min-h-[60px] border-l border-border p-2 text-xs transition-colors cursor-pointer flex flex-col items-center justify-center text-center ${bookingColorClass(
                              bookingType
                            )} ${bookingTextColorClass(bookingType)}`}
                          >
                            <span className="font-semibold">{bookingType}</span>
                            {bookingPlayer && <span className="text-xs">{bookingPlayer}</span>}
                            {!booking && (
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
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
