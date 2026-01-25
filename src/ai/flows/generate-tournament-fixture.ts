'use server';

/**
 * @fileOverview A utility for generating a round-robin group stage fixture for a tournament.
 *
 * - generateFixture - A function that handles the fixture generation process.
 * - GenerateFixtureInput - The input type for the generateFixture function.
 */

import { v4 as uuidv4 } from 'uuid';
import type { Pair, Match } from '@/lib/types';

// Using an interface here as Zod is not needed without the AI flow.
export interface GenerateFixtureInput {
  pairs: Pair[];
  courts: string[];
}

/**
 * Generates a round-robin group stage fixture for a tournament.
 * @param input - The pairs and courts for the tournament.
 * @returns A promise that resolves to the generated fixture.
 */
export async function generateFixture(
  input: GenerateFixtureInput
): Promise<{ fixture: Match[] }> {
  const { pairs, courts } = input;

  if (pairs.length < 2 || courts.length === 0) {
    return { fixture: [] };
  }

  // 1. Shuffle pairs for random distribution
  const shuffledPairs = [...pairs].sort(() => Math.random() - 0.5);

  // 2. Distribute pairs into zones (one for each court)
  const zones: Record<string, Pair[]> = {};
  const zoneNames = courts.map((_, i) => `Zone ${String.fromCharCode(65 + i)}`);
  
  zoneNames.forEach(zoneName => {
    zones[zoneName] = [];
  });

  shuffledPairs.forEach((pair, index) => {
    const zoneIndex = index % zoneNames.length;
    zones[zoneNames[zoneIndex]].push(pair);
  });

  // 3. Generate round-robin matches for each zone
  const fixture: Match[] = [];
  for (const zoneName in zones) {
    const zonePairs = zones[zoneName];
    // A round-robin tournament of n competitors has n(n-1)/2 matches.
    for (let i = 0; i < zonePairs.length; i++) {
      for (let j = i + 1; j < zonePairs.length; j++) {
        fixture.push({
          matchId: uuidv4(),
          pair1: zonePairs[i],
          pair2: zonePairs[j],
          round: 'Group Stage',
          zone: zoneName,
        });
      }
    }
  }

  return { fixture };
}
