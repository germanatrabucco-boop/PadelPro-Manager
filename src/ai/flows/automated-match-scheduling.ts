'use server';

/**
 * @fileOverview A flow for automatically scheduling matches and assigning courts for tournaments using AI.
 *
 * - automatedMatchScheduling - A function that handles the automated match scheduling process.
 * - AutomatedMatchSchedulingInput - The input type for the automatedMatchScheduling function.
 * - AutomatedMatchSchedulingOutput - The return type for the automatedMatchScheduling function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutomatedMatchSchedulingInputSchema = z.object({
  tournamentDetails: z
    .string()
    .describe('Details about the tournament, including number of players, start and end dates, and any specific rules.'),
  courtAvailability: z.string().describe('Information about the availability of courts during the tournament.'),
  matchFormat: z.string().describe('The format of the matches (e.g., single elimination, round robin).'),
});
export type AutomatedMatchSchedulingInput = z.infer<typeof AutomatedMatchSchedulingInputSchema>;

const AutomatedMatchSchedulingOutputSchema = z.object({
  schedule: z.string().describe('The generated match schedule, including court assignments and times.'),
});
export type AutomatedMatchSchedulingOutput = z.infer<typeof AutomatedMatchSchedulingOutputSchema>;

export async function automatedMatchScheduling(
  input: AutomatedMatchSchedulingInput
): Promise<AutomatedMatchSchedulingOutput> {
  return automatedMatchSchedulingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'automatedMatchSchedulingPrompt',
  input: {schema: AutomatedMatchSchedulingInputSchema},
  output: {schema: AutomatedMatchSchedulingOutputSchema},
  prompt: `You are an AI assistant designed to schedule matches for a Padel tournament.

You will receive tournament details, court availability, and the match format.

Based on this information, you will generate a match schedule that optimizes court utilization and adheres to the tournament rules.

Tournament Details: {{{tournamentDetails}}}
Court Availability: {{{courtAvailability}}}
Match Format: {{{matchFormat}}}

Output the schedule in a clear, readable format.
`,
});

const automatedMatchSchedulingFlow = ai.defineFlow(
  {
    name: 'automatedMatchSchedulingFlow',
    inputSchema: AutomatedMatchSchedulingInputSchema,
    outputSchema: AutomatedMatchSchedulingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
