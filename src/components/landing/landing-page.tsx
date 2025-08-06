"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowRight, Gamepad2, Star, Skull } from "lucide-react";
import React, { useEffect, useState, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ethers } from "ethers";
import { LEADERBOARD_CONTRACT_ADDRESS, somniaTestnet } from "@/lib/blockchain-config";
import LeaderboardABI from '@/contracts/abi/SecureLeaderboard.json';

type LeaderboardEntry = {
  rank: number;
  name: string;
  score: string;
  avatar: string;
};

export function LandingPage() {
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchLeaderboardData = useCallback(async () => {
      setIsLoading(true);
      try {
        const provider = new ethers.JsonRpcProvider(somniaTestnet.rpcUrl);
        const contract = new ethers.Contract(LEADERBOARD_CONTRACT_ADDRESS, LeaderboardABI, provider);

        const playerCount = await contract.getPlayerCount();
        const scores = [];

        for (let i = 0; i < playerCount; i++) {
          const playerAddress = await contract.playerList(i);
          const playerScore = await contract.getPlayerScore(playerAddress);
          scores.push({
            address: playerAddress,
            score: Number(playerScore),
          });
        }
        
        const sortedScores = scores.sort((a, b) => b.score - a.score);

        const formattedLeaderboard = sortedScores.map((entry, index) => ({
          rank: index + 1,
          name: `${entry.address.substring(0, 6)}...${entry.address.substring(entry.address.length - 4)}`,
          score: entry.score.toLocaleString(),
          avatar: `https://api.dicebear.com/8.x/bottts/svg?seed=${entry.address}`,
        }));

        setLeaderboard(formattedLeaderboard);
      } catch (error) {
        console.error("Failed to fetch leaderboard data:", error);
        setLeaderboard([]); // Clear leaderboard on error
      } finally {
        setIsLoading(false);
      }
    }, []);

    useEffect(() => {
      if(LEADERBOARD_CONTRACT_ADDRESS !== "KONTRAKT_ADRESINIZI_BURAYA_YAPISTIRIN") {
        fetchLeaderboardData();
      } else {
        setIsLoading(false); // If no contract address, stop loading
      }
    }, [fetchLeaderboardData]);

  return (
    <div className="flex flex-col min-h-dvh bg-background text-foreground font-sans">
      <div className="absolute inset-0 h-full w-full bg-gradient-to-b from-background to-black [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]"></div>
      
      <header className="px-4 lg:px-6 h-16 flex items-center sticky top-0 z-50 backdrop-blur-sm">
        <Link href="#" className="flex items-center justify-center gap-2" prefetch={false}>
          <span className="font-bold text-lg font-headline">SOMNIA HORIZON</span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6 items-center">
          <Link href="#how-to-play" className="text-sm font-medium hover:text-primary transition-colors" prefetch={false}>How to Play</Link>
          <Link href="#leaderboard" className="text-sm font-medium hover:text-primary transition-colors" prefetch={false}>Leaderboard</Link>
        </nav>
      </header>

      <main className="flex-1 flex flex-col">
        <section className="w-full flex-1 flex items-center justify-center text-center">
          <div className="container px-4 md:px-6 z-10">
            <div className="flex flex-col items-center space-y-6">
                <h1 className="text-5xl md:text-7xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-neutral-50 to-neutral-400 bg-opacity-50 font-headline">
                  Enter the Somnia Horizon
                </h1>
                <p className="max-w-[600px] text-muted-foreground md:text-xl">
                  A rogue-like action game in your browser. Survive endless waves of enemies, upgrade your ship, and dominate the on-chain leaderboard.
                </p>
              <Link href="/play" passHref>
                  <Button size="lg" className="group mt-4 text-lg px-8 py-6 font-headline tracking-wide animate-pulse">
                      Play for Free
                      <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Button>
              </Link>
            </div>
          </div>
        </section>

        <section id="how-to-play" className="w-full py-16 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12">
              <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm font-medium">Game Rules</div>
              <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline text-accent">How to Dominate</h2>
              <p className="max-w-[700px] text-muted-foreground md:text-xl/relaxed">
                Simple to learn, hard to master. Adapt your strategy to survive.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-3">
              <div className="flex flex-col items-center text-center gap-4 p-4 rounded-lg hover:bg-card/50 transition-colors">
                 <div className="p-4 rounded-full bg-primary/10 border border-primary/20"><Gamepad2 className="h-8 w-8 text-primary" /></div>
                 <div>
                   <h3 className="text-xl font-bold font-headline">Master Movement</h3>
                   <p className="text-sm text-muted-foreground mt-1">Use <kbd className="px-2 py-1.5 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-lg">WASD</kbd> or <kbd className="px-2 py-1.5 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-lg">Arrow Keys</kbd>. Your ship auto-fires.</p>
                 </div>
              </div>
              <div className="flex flex-col items-center text-center gap-4 p-4 rounded-lg hover:bg-card/50 transition-colors">
                 <div className="p-4 rounded-full bg-primary/10 border border-primary/20"><Star className="h-8 w-8 text-primary" /></div>
                 <div>
                   <h3 className="text-xl font-bold font-headline">Upgrade & Evolve</h3>
                   <p className="text-sm text-muted-foreground mt-1">Collect XP from fallen foes. Level up to unlock powerful, build-defining upgrades.</p>
                 </div>
              </div>
               <div className="flex flex-col items-center text-center gap-4 p-4 rounded-lg hover:bg-card/50 transition-colors">
                 <div className="p-4 rounded-full bg-primary/10 border border-primary/20"><Skull className="h-8 w-8 text-primary" /></div>
                 <div>
                   <h3 className="text-xl font-bold font-headline">Conquer & Survive</h3>
                   <p className="text-sm text-muted-foreground mt-1">Face harder waves and epic bosses. Your score is your on-chain legacy.</p>
                 </div>
              </div>
            </div>
          </div>
        </section>

        <section id="leaderboard" className="w-full py-16 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6 max-w-3xl mx-auto">
            <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight font-headline text-primary">Galactic Leaderboard</h2>
              <p className="text-muted-foreground md:text-xl/relaxed">See who reigns supreme. Climb the ranks and etch your name among legends.</p>
            </div>
            <Card className="border-border/50 bg-card/30 backdrop-blur-sm shadow-lg shadow-primary/10">
                <Table>
                  <TableHeader><TableRow className="border-border/50"><TableHead className="w-[80px] text-center">Rank</TableHead><TableHead>Pilot</TableHead><TableHead className="text-right">Score</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <TableRow key={i} className="border-border/30"><TableCell className="text-center"><Skeleton className="h-5 w-5 rounded-md mx-auto" /></TableCell><TableCell><div className="flex items-center gap-3"><Skeleton className="h-10 w-10 rounded-full" /><Skeleton className="h-6 w-28" /></div></TableCell><TableCell className="text-right"><Skeleton className="h-6 w-20 ml-auto" /></TableCell></TableRow>
                        ))
                    ) : leaderboard.length > 0 ? (
                        leaderboard.map((player) => (
                           <TableRow key={player.rank} className="hover:bg-accent/10 border-border/30">
                            <TableCell className="font-bold text-lg text-accent text-center">{player.rank}</TableCell>
                            <TableCell><div className="flex items-center gap-3"><Avatar className="h-10 w-10 border-2 border-primary/50"><AvatarImage src={player.avatar} /><AvatarFallback>{player.name.substring(2, 4)}</AvatarFallback></Avatar><span className="font-medium font-mono">{player.name}</span></div></TableCell>
                            <TableCell className="text-right font-mono text-lg">{player.score}</TableCell>
                          </TableRow>
                        ))
                    ) : (
                        <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No scores recorded yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
            </Card>
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t border-border/50">
        <p className="text-xs text-muted-foreground">&copy; 2025 Somnia Horizon. All Rights Reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="#" className="text-xs hover:underline underline-offset-4" prefetch={false}>Terms of Service</Link>
          <Link href="#" className="text-xs hover:underline underline-offset-4" prefetch={false}>Privacy</Link>
        </nav>
      </footer>
    </div>
  );
}