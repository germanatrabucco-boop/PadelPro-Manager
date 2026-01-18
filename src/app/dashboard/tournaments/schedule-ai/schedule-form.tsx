"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  automatedMatchScheduling,
  AutomatedMatchSchedulingInput,
} from "@/ai/flows/automated-match-scheduling";
import { useState } from "react";
import { Bot, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

const formSchema = z.object({
  tournamentDetails: z
    .string()
    .min(10, "Please provide more details about the tournament."),
  courtAvailability: z
    .string()
    .min(10, "Please provide more details about court availability."),
  matchFormat: z.string({ required_error: "Please select a match format." }),
});

export function ScheduleForm() {
  const [result, setResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      tournamentDetails: "",
      courtAvailability: "",
    },
  });

  async function onSubmit(values: AutomatedMatchSchedulingInput) {
    setIsLoading(true);
    setResult(null);
    try {
      const output = await automatedMatchScheduling(values);
      setResult(output.schedule);
      toast({
        title: "Schedule Generated Successfully",
        description: "The AI has created a new match schedule.",
      });
    } catch (error) {
      console.error("Error generating schedule:", error);
      toast({
        variant: "destructive",
        title: "Error Generating Schedule",
        description:
          "An unexpected error occurred. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <FormField
            control={form.control}
            name="tournamentDetails"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tournament Details</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="e.g., 32 players, starts July 15th, ends July 21st, categories A and B."
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Number of players, start/end dates, specific rules.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="courtAvailability"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Court Availability</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="e.g., 4 courts available from 9am to 10pm. Court 2 is reserved for classes from 4pm to 6pm on weekdays."
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Available courts, time slots, and any block-out times.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="matchFormat"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Match Format</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a match format" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="single_elimination">
                      Single Elimination
                    </SelectItem>
                    <SelectItem value="round_robin">Round Robin</SelectItem>
                    <SelectItem value="double_elimination">
                      Double Elimination
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  The structure of the tournament matches.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Bot className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Generating..." : "Generate Schedule with AI"}
          </Button>
        </form>
      </Form>
      {result && (
        <Card>
            <CardContent className="pt-6">
                <h3 className="font-semibold mb-4 text-lg">Generated Schedule:</h3>
                <pre className="bg-muted p-4 rounded-lg whitespace-pre-wrap font-sans text-sm">
                    {result}
                </pre>
            </CardContent>
        </Card>
      )}
    </div>
  );
}
