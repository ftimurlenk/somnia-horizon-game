"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ethers, Contract, JsonRpcProvider } from "ethers";
import { LEADERBOARD_CONTRACT_ADDRESS, somniaTestnet } from "@/lib/blockchain-config";
import LeaderboardABI from '@/contracts/abi/SecureLeaderboard.json';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

type LeaderboardEntry = {
  rank: number;
  name: string;
  score: string;
  avatar: string;
};

export function LeaderboardDisplay() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLeaderboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const provider = new JsonRpcProvider(somniaTestnet.rpcUrl, {
        name: somniaTestnet.chainName,
        chainId: somniaTestnet.chainId,
      });

      const contract = new Contract(LEADERBOARD_CONTRACT_ADDRESS, LeaderboardABI, provider);

      const playerCount = await contract.getPlayerCount();

      if (Number(playerCount) === 0) {
        setLeaderboard([]);
        return;
      }

      const scores = [];

      const playerPromises = [];
      for (let i = 0; i < playerCount; i++) {
        playerPromises.push(contract.playerList(i));
      }
      const playerAddresses = await Promise.all(playerPromises);

      const scorePromises = playerAddresses.map(address => contract.getPlayerScore(address));
      const playerScores = await Promise.all(scorePromises);

      for (let i = 0; i < playerAddresses.length; i++) {
        scores.push({
          address: playerAddresses[i],
          score: Number(playerScores[i]),
        });
      }

      const sortedScores = scores.sort((a, b) => b.score - a.score);

      const formattedLeaderboard = sortedScores.slice(0, 10).map((entry, index) => ({
        rank: index + 1,
        name: `${entry.address.substring(0, 6)}...${entry.address.substring(entry.address.length - 4)}`,
        score: entry.score.toLocaleString(),
        avatar: `https://api.dicebear.com/8.x/bottts/svg?seed=${entry.address}`,
      }));

      setLeaderboard(formattedLeaderboard);

    } catch (error) {
      console.error("Failed to fetch leaderboard data:", error);
      setLeaderboard([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (LEADERBOARD_CONTRACT_ADDRESS && LEADERBOARD_CONTRACT_ADDRESS.startsWith("0x")) {
      fetchLeaderboardData();
    } else {
      console.warn("Leaderboard contract address is not set.");
      setIsLoading(false);
    }
  }, [fetchLeaderboardData]);

  return (
    <Card className="border-border/50 bg-card/30 backdrop-blur-sm shadow-lg shadow-primary/10">
      <Table>
        <TableHeader>
          <TableRow className="border-border/50">
            <TableHead className="w-[80px] text-center">Rank</TableHead>
            <TableHead>Pilot</TableHead>
            <TableHead className="text-right">Score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i} className="border-border/30">
                <TableCell className="text-center"><Skeleton className="h-5 w-5 rounded-md mx-auto" /></TableCell>
                <TableCell><div className="flex items-center gap-3"><Skeleton className="h-10 w-10 rounded-full" /><Skeleton className="h-6 w-28" /></div></TableCell>
                <TableCell className="text-right"><Skeleton className="h-6 w-20 ml-auto" /></TableCell>
              </TableRow>
            ))
          ) : leaderboard.length > 0 ? (
            leaderboard.map((player) => (
              <TableRow key={player.rank} className="hover:bg-accent/10 border-border/30">
                <TableCell className="font-bold text-lg text-accent text-center">{player.rank}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border-2 border-primary/50">
                      <AvatarImage src={player.avatar} />
                      <AvatarFallback>{player.name.substring(2, 4)}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium font-mono">{player.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono text-lg">{player.score}</TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={3} className="text-center text-muted-foreground">No scores recorded yet. Be the first!</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}