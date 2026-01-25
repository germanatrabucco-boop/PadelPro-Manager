'use server';

/**
 * @fileOverview A flow for automatically generating a round-robin group stage fixture for a tournament.
 *
 * - generateFixture - A function that handles the fixture generation process.
 * - GenerateFixtureInput - The input type for the generateFixture function.
 * - GenerateFixtureOutput - The return type for the generateFixture function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { v4 as uuidv4 } from 'uuid';
import type { Pair } from '@/lib/types';


const GenerateFixtureInputSchema = z.object({
  pairs: z.array(z.object({ player1Id: z.string(), player2Id: z.string() })),
  courts: z.array(z.string()),
});
export type GenerateFixtureInput = z.infer<typeof GenerateFixtureInputSchema>;

const MatchSchema = z.object({
    pair1: z.object({ player1Id: z.string(), player2Id: z.string() }),
    pair2: z.object({ player1Id: z.string(), player2Id: z.string() }),
    round: z.string(),
    zone: z.string(),
});

const GenerateFixtureOutputSchema = z.object({
  fixture: z.array(MatchSchema),
});

export type GenerateFixtureOutput = z.infer<typeof GenerateFixtureOutputSchema>;


export async function generateFixture(
  input: GenerateFixtureInput
): Promise<{ fixture: any[] }> {
  const result = await generateFixtureFlow(input);
  // Add a unique matchId to each match in the fixture
  const fixtureWithIds = result.fixture.map(match => ({
    ...match,
    matchId: uuidv4(),
  }));
  return { fixture: fixtureWithIds };
}


const prompt = ai.definePrompt({
  name: 'generateFixturePrompt',
  input: { schema: GenerateFixtureInputSchema },
  output: { schema: GenerateFixtureOutputSchema },
  prompt: `You are a Padel tournament organizer. Your task is to create a fixture for the group stage of a tournament.
You will be given a list of registered pairs and a list of available courts.

Your instructions are:
1. Each court represents a distinct "Zone". Name them "Zone A", "Zone B", etc., corresponding to the court names provided.
2. Randomly and as evenly as possible, distribute all the registered pairs among the created zones.
3. For each zone, generate a round-robin schedule, where every pair plays against every other pair in that zone exactly once.
4. The output must be a JSON object containing a single key "fixture", which is an array of match objects.

Each match object must have the following structure:
- "pair1": an object with "player1Id" and "player2Id".
- "pair2": an object with "player1Id" and "player2Id".
- "round": a string, which must always be "Group Stage".
- "zone": the name of the zone for the match (e.g., "Zone A").

Do not include any extra fields in the match object.

Here are the inputs:
Registered Pairs: {{{json pairs}}}
Available Courts: {{{json courts}}}
`,
});

const generateFixtureFlow = ai.defineFlow(
  {
    name: 'generateFixtureFlow',
    inputSchema: GenerateFixtureInputSchema,
    outputSchema: GenerateFixtureOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
