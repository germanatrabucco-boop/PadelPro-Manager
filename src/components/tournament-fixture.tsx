'use client';

import { useMemo, useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Button } from "./ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Match, Pair } from "@/lib/types";


// Helper to create a consistent ID for a pair
export const getPairId = (pair: Pair) => {
  return [pair.player1Id, pair.player2Id].sort().join('-');
};


export function TournamentFixture({ 
    matches, 
    getPlayerName,
    onMatchUpdate,
    disabled
}: { 
    matches: Match[], 
    getPlayerName: (id: string) => string,
    onMatchUpdate?: (matchId: string, newProps: Partial<Match>) => void,
    disabled?: boolean
}) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    if (!matches) return {};
    const uniqueMatches = Array.from(new Map(matches.map(item => [item.matchId, item])).values());
    return uniqueMatches.reduce((acc, match) => {
        const key = match.round === 'Group Stage' ? match.zone : match.round;
        if (key && !acc[key]) {
            acc[key] = [];
        }
        if (key) acc[key].push(match);
        return acc;
    }, {} as Record<string, Match[]>);
  }, [matches]);

  useEffect(() => {
    const groupKeys = Object.keys(groups);
    const lastGroup = groupKeys[groupKeys.length - 1];
    if (lastGroup && !openGroups[lastGroup]) {
       setOpenGroups(prev => ({ ...prev, [lastGroup]: true }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Object.keys(groups).length]);

  const toggleGroup = (group: string) => {
    setOpenGroups(prev => ({...prev, [group]: !prev[group]}));
  }

  if (!matches || matches.length === 0) {
    return null;
  }

  const roundOrder = ['Group Stage', 'Quarter-final', 'Semi-final', 'Final'];

  const sortedGroupNames = Object.keys(groups).sort((a, b) => {
    const aIsGroupStage = a.startsWith('Zone');
    const bIsGroupStage = b.startsWith('Zone');
    if (aIsGroupStage && !bIsGroupStage) return -1;
    if (!aIsGroupStage && bIsGroupStage) return 1;
    if (aIsGroupStage && bIsGroupStage) return a.localeCompare(b);
  
    const aIndex = roundOrder.indexOf(a);
    const bIndex = roundOrder.indexOf(b);
    return aIndex - bIndex;
  });


  return (
    <div className="space-y-4">
        {sortedGroupNames.map((groupName) => {
            const groupMatches = groups[groupName];
            if (!groupMatches || groupMatches.length === 0) return null;

            return (
            <Collapsible key={groupName} open={openGroups[groupName] || false} onOpenChange={() => toggleGroup(groupName)}>
                <CollapsibleTrigger asChild>
                <div className="flex w-full items-center justify-between rounded-lg border p-4 cursor-pointer hover:bg-accent">
                    <h3 className="text-lg font-semibold">{groupName}</h3>
                    <Button variant="ghost" size="sm">
                    {openGroups[groupName] ? <ChevronUp /> : <ChevronDown />}
                    </Button>
                </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="p-2">
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Pair 1</TableHead>
                        <TableHead>Pair 2</TableHead>
                        <TableHead className="w-[150px]">Score</TableHead>
                        <TableHead className="w-[250px]">Winner</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {groupMatches.map(match => (
                            <TableRow key={match.matchId}>
                                <TableCell>
                                    <p>{getPlayerName(match.pair1.player1Id)}</p>
                                    <p className="text-xs text-muted-foreground">{getPlayerName(match.pair1.player2Id)}</p>
                                </TableCell>
                                <TableCell>
                                    <p>{getPlayerName(match.pair2.player1Id)}</p>
                                    <p className="text-xs text-muted-foreground">{getPlayerName(match.pair2.player2Id)}</p>
                                </TableCell>
                                <TableCell>
                                    <Input 
                                        placeholder="e.g., 6-2, 6-4" 
                                        value={match.score || ''}
                                        disabled={disabled}
                                        onChange={(e) => onMatchUpdate?.(match.matchId, { score: e.target.value })}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Select
                                        value={match.winner ? getPairId(match.winner) : ''}
                                        disabled={disabled}
                                        onValueChange={(value) => {
                                            if (onMatchUpdate) {
                                                const winnerPair = value === getPairId(match.pair1) ? match.pair1 : match.pair2;
                                                onMatchUpdate(match.matchId, { winner: winnerPair });
                                            }
                                        }}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Winner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={getPairId(match.pair1)}>
                                                {getPlayerName(match.pair1.player1Id)} / {getPlayerName(match.pair1.player2Id)}
                                            </SelectItem>
                                            <SelectItem value={getPairId(match.pair2)}>
                                                {getPlayerName(match.pair2.player1Id)} / {getPlayerName(match.pair2.player2Id)}
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                    </Table>
                </CollapsibleContent>
            </Collapsible>
            )
        })}
    </div>
  )
}
