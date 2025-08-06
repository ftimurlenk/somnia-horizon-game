"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Joystick } from "@/components/game/joystick";
import type { Player, Enemy, Projectile, Upgrade, PlayerStats, Vector, Boss, ExperienceOrb, SpinningBladeObject, LightningChainEffect } from "@/lib/game-types";
import { INITIAL_PLAYER_STATS, UPGRADES, WAVE_CONFIG, GAME_CONFIG, BOSS_CONFIG, BOSS_TYPES, LEVEL_THRESHOLDS } from "@/lib/game-constants";
import { Heart, Shield, Zap, Target, Timer as TimerIcon, Trophy, Sparkles, Skull, Gem, Award, Crosshair, Atom, LifeBuoy, Magnet, Wind, ShieldAlert, Orbit, Dna, Gamepad2, Star } from "lucide-react";
import { ConnectWalletButton } from '@/components/blockchain/ConnectWalletButton';
import { BACKEND_API_URL, somniaTestnet } from '@/lib/blockchain-config';
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { LeaderboardDisplay } from "./LeaderboardDisplay";

type GameState = "IDLE" | "PLAYING" | "UPGRADING" | "GAME_OVER";

type PlayerState = {
    level: number;
    exp: number;
    expToNextLevel: number;
    health: number;
    maxHealth: number;
    score: number;
    rerollCharges: number;
}

type BossState = {
    health: number;
    maxHealth: number;
}

const ENEMY_TYPES = [
    { health: 15, speedMultiplier: 1.2, value: 25, imageUrl: "/assets/sei.png", radius: 14 },
    { health: 20, speedMultiplier: 1, value: 30, imageUrl: "/assets/polygon.png", radius: 16 },
    { health: 25, speedMultiplier: 0.9, value: 35, imageUrl: "/assets/avax.png", radius: 18 },
    { health: 35, speedMultiplier: 0.7, value: 40, imageUrl: "/assets/solana.png", radius: 20 },
    { health: 55, speedMultiplier: 0.7, value: 50, imageUrl: "/assets/bnb.png", radius: 24 },
    { health: 65, speedMultiplier: 1.5, value: 60, imageUrl: "/assets/eth.png", radius: 26 },
];

const preloadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => resolve(img);
    img.onerror = (err) => {
        console.error(`Image failed to load: ${src}`, err);
        reject(new Error(`Image failed to load: ${src}`));
    };
  });
};

type Star = {
  x: number;
  y: number;
  z: number;
  size: number;
};

export function GameContainer() {
  const isMobile = useIsMobile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>("IDLE");
  const { toast } = useToast();
  
  const [playerConfig, setPlayerConfig] = useState<PlayerStats>(INITIAL_PLAYER_STATS);
  const [playerState, setPlayerState] = useState<PlayerState>({
      level: 1,
      exp: 0,
      expToNextLevel: LEVEL_THRESHOLDS[0],
      health: INITIAL_PLAYER_STATS.maxHealth,
      maxHealth: INITIAL_PLAYER_STATS.maxHealth,
      score: 0,
      rerollCharges: INITIAL_PLAYER_STATS.rerollCharges,
  });
  const [bossState, setBossState] = useState<BossState | null>(null);
  
  const playerRef = useRef<Player | null>(null);

  const projectilesRef = useRef<Projectile[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const experienceOrbsRef = useRef<ExperienceOrb[]>([]);
  const spinningBladesRef = useRef<SpinningBladeObject[]>([]);
  const lightningChainsRef = useRef<LightningChainEffect[]>([]);
  const explosionsRef = useRef<{position: Vector, radius: number, alpha: number, color?: string}[]>([]);
  const bossRef = useRef<Boss | null>(null);
  const animationFrameId = useRef<number>(0);
  const lastFrameTime = useRef<number>(0);
  
  const [wave, setWave] = useState(1);
  const waveTimerRef = useRef(WAVE_CONFIG.duration);
  const [displayWaveTimer, setDisplayWaveTimer] = useState(WAVE_CONFIG.duration);
  const [availableUpgrades, setAvailableUpgrades] = useState<Upgrade[]>([]);
  
  const cameraPosition = useRef<Vector>({ x: 0, y: 0 });

  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const joystickDirection = useRef<Vector>({ x: 0, y: 0 });
  
  const playerImageRef = useRef<HTMLImageElement | null>(null);
  const enemyImagesRef = useRef<{ [key: string]: HTMLImageElement }>({});
  const bossImageRef = useRef<HTMLImageElement | null>(null);
  const [isAssetsLoaded, setIsAssetsLoaded] = useState(false);
  const playerLastHitTime = useRef(0);
  const lastRegenTime = useRef(0);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shotAudioRef = useRef<HTMLAudioElement | null>(null); // Ateş etme sesi için ref
  
  const [showBossWarning, setShowBossWarning] = useState(false);
  const bossWarningTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [showWaveNotification, setShowWaveNotification] = useState("");
  const waveNotificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const starsRef = useRef<Star[]>([]);

  const [playerAddress, setPlayerAddress] = useState<string | null>(null);
  const [isSavingScore, setIsSavingScore] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  const initStars = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      starsRef.current = Array.from({ length: 400 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        z: Math.random(),
        size: Math.random() * 1.5 + 0.5,
      }));
    }
  }, []);

  const triggerWaveNotification = useCallback((waveNumber: number) => {
    if (showBossWarning) return;
    setShowWaveNotification(`WAVE ${waveNumber} IS COMING`);
    if(waveNotificationTimeoutRef.current) clearTimeout(waveNotificationTimeoutRef.current);
    waveNotificationTimeoutRef.current = setTimeout(() => {
        setShowWaveNotification("");
    }, 2000);
}, [showBossWarning]);

  useEffect(() => {
    const loadAssets = async () => {
      try {
        const playerImageSrc = "/assets/somnia.png";
        
        const imagePromises: Promise<any>[] = [
            preloadImage(playerImageSrc).then(img => playerImageRef.current = img),
            preloadImage(BOSS_CONFIG.imageUrl).then(img => bossImageRef.current = img)
        ];

        ENEMY_TYPES.forEach(type => {
            imagePromises.push(
                preloadImage(type.imageUrl).then(img => enemyImagesRef.current[type.imageUrl] = img)
            );
        });

        // Ses dosyalarını yükle
        shotAudioRef.current = new Audio('/sounds/shoot.wav');
        shotAudioRef.current.load();
        shotAudioRef.current.volume = 0.6;
        await Promise.all(imagePromises);
        setIsAssetsLoaded(true);
      } catch (error) {
        console.error("Failed to load game assets:", error);
      }
    };
    loadAssets();
  }, []);

  useEffect(() => {
    if (gameState === "PLAYING") {
      if (!audioRef.current) {
        audioRef.current = new Audio('/sounds/muzik.mp3');
        audioRef.current.loop = true;
        audioRef.current.volume = 0.25;
      }
      audioRef.current.play().catch(error => console.error("Audio play failed:", error));
    } else if (gameState === "GAME_OVER" || gameState === "IDLE") {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }
  }, [gameState]);

  const resetGame = useCallback(() => {
    const initialStats = JSON.parse(JSON.stringify(INITIAL_PLAYER_STATS));
    setPlayerConfig(initialStats);
    setPlayerState({
        level: 1,
        exp: 0,
        expToNextLevel: LEVEL_THRESHOLDS[0],
        health: initialStats.maxHealth,
        maxHealth: initialStats.maxHealth,
        score: 0,
        rerollCharges: initialStats.rerollCharges,
    });
    setWave(1);
    waveTimerRef.current = WAVE_CONFIG.duration;
    setDisplayWaveTimer(WAVE_CONFIG.duration);
    enemiesRef.current = [];
    projectilesRef.current = [];
    experienceOrbsRef.current = [];
    spinningBladesRef.current = [];
    lightningChainsRef.current = [];
    explosionsRef.current = [];
    bossRef.current = null;
    setBossState(null);
    setShowBossWarning(false);
    if(bossWarningTimeoutRef.current) clearTimeout(bossWarningTimeoutRef.current);
    if(waveNotificationTimeoutRef.current) clearTimeout(waveNotificationTimeoutRef.current);
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const newPlayer: Player = {
        id: Date.now(),
        position: { x: canvas.width / 2, y: canvas.height / 2 },
        velocity: { x: 0, y: 0 },
        radius: GAME_CONFIG.playerRadius,
        level: 1,
        exp: 0,
        expToNextLevel: LEVEL_THRESHOLDS[0],
        health: initialStats.maxHealth,
        ...initialStats,
        lastShotTime: 0,
    };
    playerRef.current = newPlayer;
    cameraPosition.current = { x: 0, y: 0 };
  }, []);

  const handleWalletConnected = (address: string) => {
    setPlayerAddress(address);
  };
  
  const handleStartGame = () => {
    if (!isAssetsLoaded) return;
    if (!playerAddress) {
        toast({ title: "Wallet Not Connected", description: "Please connect your wallet to start the game.", variant: "destructive" });
        return;
    }
    resizeCanvas();
    resetGame();
    setGameState("PLAYING");
    triggerWaveNotification(1);
  };
  
  const saveScoreToBackend = async (score: number) => {
    if (!playerAddress) {
        toast({ title: "Error", description: "Wallet connection is required to save score.", variant: "destructive" });
        return;
    }
    setIsSavingScore(true);
    try {
        const response = await fetch(BACKEND_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ player: playerAddress, score }),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || 'An error occurred on the server.');
        }
        
        toast({
            title: "Score Saved!",
            description: `Your score of ${score} has been submitted to the leaderboard.`,
            action: (
              <ToastAction altText="View Transaction" asChild>
                <Link href={`${somniaTestnet.blockExplorerUrl}/tx/${result.txHash}`} target="_blank">
                  View Tx
                </Link>
              </ToastAction>
            ),
        });
    } catch (error) {
        toast({ title: "Save Failed", description: (error as Error).message, variant: "destructive" });
    } finally {
        setIsSavingScore(false);
    }
  };
  
  useEffect(() => {
      if (gameState === "IDLE") {
          resetGame();
      }
  }, [gameState, resetGame]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initStars();
      if (playerRef.current) {
          playerRef.current.position.x = Math.max(playerRef.current.radius, Math.min(canvas.width - playerRef.current.radius, playerRef.current.position.x));
          playerRef.current.position.y = Math.max(playerRef.current.radius, Math.min(canvas.height - playerRef.current.radius, playerRef.current.position.y));
      }
    }
  }, [initStars]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [resizeCanvas]);

  const generateUpgradeOptions = useCallback((excludedIds: string[] = []) => {
    const player = playerRef.current;
    if (!player) return [];

    const playerLevels = player.upgradeLevels;
    let options: Upgrade[] = [];
    
    const availablePool = UPGRADES.filter(u => !excludedIds.includes(u.id));

    const upgradable = availablePool.filter(u => {
        const currentLevel = playerLevels[u.id] || 0;
        return currentLevel > 0 && currentLevel < u.maxLevel;
    });
    options.push(...upgradable);

    const newUpgrades = availablePool.filter(u => !playerLevels[u.id]);
    
    newUpgrades.sort(() => 0.5 - Math.random());
    
    while(options.length < 3 && newUpgrades.length > 0) {
        const nextUpgrade = newUpgrades.pop();
        if (nextUpgrade && !options.some(o => o.id === nextUpgrade.id)) {
            options.push(nextUpgrade);
        }
    }
    
    options.sort(() => 0.5 - Math.random());

    const finalOptions: Upgrade[] = [];
    const seen = new Set<string>();
    for (const option of options) {
        if (!seen.has(option.id)) {
            finalOptions.push(option);
            seen.add(option.id);
        }
        if (finalOptions.length === 3) break;
    }

    setAvailableUpgrades(finalOptions);
  }, []);


  const triggerUpgrade = useCallback(() => {
      generateUpgradeOptions();
      setGameState("UPGRADING");
  }, [generateUpgradeOptions]);


  const selectUpgrade = (upgrade: Upgrade) => {
    const player = playerRef.current;
    if (!player) return;

    const currentLevel = player.upgradeLevels[upgrade.id] || 0;
    if (currentLevel >= upgrade.maxLevel) {
        setGameState("PLAYING");
        return;
    };
    
    const newLevel = currentLevel + 1;
    
    const newStats = upgrade.apply({ ...player }, newLevel);
    
    newStats.upgradeLevels = { ...player.upgradeLevels, [upgrade.id]: newLevel };

    Object.assign(player, newStats);

    const healthIncrease = newStats.maxHealth ? newStats.maxHealth - playerState.maxHealth : 0;
    if (healthIncrease > 0) {
        player.health = Math.min(player.maxHealth, player.health + healthIncrease);
    } else {
        player.health = Math.min(player.maxHealth, player.health);
    }

    setPlayerConfig({ ...player });
    setPlayerState(ps => ({
        ...ps, 
        maxHealth: player.maxHealth,
        health: player.health,
        rerollCharges: player.rerollCharges,
    }));
    
    if (upgrade.id.startsWith("orbital_shield")) {
        spinningBladesRef.current = [];
        for (let i = 0; i < player.spinningBladesCount; i++) {
            spinningBladesRef.current.push({
                id: Date.now() + i,
                angle: (i / player.spinningBladesCount) * Math.PI * 2,
                radius: 10,
                hitCooldowns: new Map(),
            });
        }
    }


    setGameState("PLAYING");
    lastFrameTime.current = performance.now();
  };

  const handleReroll = () => {
      const player = playerRef.current;
      if (!player || player.rerollCharges <= 0) return;
      
      player.rerollCharges--;
      setPlayerState(ps => ({...ps, rerollCharges: player.rerollCharges}));
      const excludedIds = availableUpgrades.map(u => u.id);
      generateUpgradeOptions(excludedIds);
  }

  const spawnBoss = useCallback(() => {
    if (bossRef.current || !canvasRef.current) return;
    const player = playerRef.current;
    if (!player) return;

    setShowBossWarning(true);
    if(bossWarningTimeoutRef.current) clearTimeout(bossWarningTimeoutRef.current);
    bossWarningTimeoutRef.current = setTimeout(() => {
        setShowBossWarning(false);
    }, 2000);

    const waveTier = Math.floor((wave - 1) / BOSS_CONFIG.spawnWave);
    const bossType = BOSS_TYPES[Math.floor(Math.random() * BOSS_TYPES.length)];
    const difficultyMultiplier = 1 + waveTier * 0.5;

    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDist = Math.max(canvasRef.current.width, canvasRef.current.height) / 2 + 100;
    let x = player.position.x + Math.cos(spawnAngle) * spawnDist;
    let y = player.position.y + Math.sin(spawnAngle) * spawnDist;
    
    const radius = bossType.radius * (1 + waveTier * 0.2);
    x = Math.max(radius, Math.min(canvasRef.current.width - radius, x));
    y = Math.max(radius, Math.min(canvasRef.current.height - radius, y));

    const newBoss: Boss = {
        id: Date.now(),
        position: { x, y },
        velocity: { x: 0, y: 0 },
        radius: radius,
        health: bossType.health * difficultyMultiplier,
        maxHealth: bossType.health * difficultyMultiplier,
        damage: bossType.damage * difficultyMultiplier,
        speed: (bossType.speed + 10) * (1 + wave * 0.05),
        imageUrl: BOSS_CONFIG.imageUrl,
        value: BOSS_CONFIG.value * difficultyMultiplier,
        isBoss: true,
        lastAbilityTime1: 0,
        lastAbilityTime2: 0,
        ability1: bossType.ability1,
        ability2: bossType.ability2,
        abilityCooldown1: bossType.abilityCooldown1,
        abilityCooldown2: bossType.abilityCooldown2,
        abilityState: { isCharging: false, chargeTarget: {x:0, y:0}, chargeEndTime: 0 },
        spawnTime: performance.now(),
        isEnraged: false,
    };
    bossRef.current = newBoss;
    setBossState({health: newBoss.health, maxHealth: newBoss.maxHealth});
}, [wave]);

  const RAGE_TIME = 60000;

  const gameLoop = useCallback((timestamp: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const player = playerRef.current;
    
    if (!ctx || !player || !canvas || gameState !== "PLAYING") {
        if(gameState !== "PLAYING") cancelAnimationFrame(animationFrameId.current);
        return;
    };
    
    if (lastFrameTime.current === 0) lastFrameTime.current = timestamp;
    const deltaTime = (timestamp - lastFrameTime.current) / 1000;
    lastFrameTime.current = timestamp;
    
    if (!bossRef.current) {
        waveTimerRef.current -= deltaTime;
        setDisplayWaveTimer(waveTimerRef.current);

        if (waveTimerRef.current <= 0) {
            const newWave = wave + 1;
            setWave(newWave);
            
            if (newWave > 0 && newWave % BOSS_CONFIG.spawnWave === 0 && player.level >= 5) {
                spawnBoss();
            } else {
                triggerWaveNotification(newWave);
            }
            waveTimerRef.current = WAVE_CONFIG.duration;
        }
    }

    const currentRegenTime = performance.now();
    if (player.healthRegen > 0 && currentRegenTime - lastRegenTime.current > 1000) {
        const healthToAdd = player.healthRegen * ((currentRegenTime - lastRegenTime.current) / 1000);
        player.health = Math.min(player.maxHealth, player.health + healthToAdd);
        setPlayerState(ps => ({...ps, health: player.health}));
        lastRegenTime.current = currentRegenTime;
    }
    
    const moveDirection: Vector = { x: 0, y: 0 };
    if(isMobile) {
        moveDirection.x = joystickDirection.current.x;
        moveDirection.y = joystickDirection.current.y;
    } else {
        if (keysPressed.current["w"] || keysPressed.current["ArrowUp"]) moveDirection.y -= 1;
        if (keysPressed.current["s"] || keysPressed.current["ArrowDown"]) moveDirection.y += 1;
        if (keysPressed.current["a"] || keysPressed.current["ArrowLeft"]) moveDirection.x -= 1;
        if (keysPressed.current["d"] || keysPressed.current["ArrowRight"]) moveDirection.x += 1;
    }
    
    const len = Math.sqrt(moveDirection.x ** 2 + moveDirection.y ** 2);
    if (len > 0) {
        player.velocity.x = (moveDirection.x / len) * player.speed;
        player.velocity.y = (moveDirection.y / len) * player.speed;
    } else {
        player.velocity.x = 0; player.velocity.y = 0;
    }
    player.position.x += player.velocity.x * deltaTime;
    player.position.y += player.velocity.y * deltaTime;
    player.position.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.position.x));
    player.position.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.position.y));
    
    cameraPosition.current = { x: 0, y: 0 };
    
    let currentSpawnRate;
    if (wave <= 5) {
        currentSpawnRate = WAVE_CONFIG.spawnRate.early;
    } else if (wave <= 10) {
        currentSpawnRate = WAVE_CONFIG.spawnRate.mid;
    } else {
        currentSpawnRate = WAVE_CONFIG.spawnRate.late;
    }

    if (!bossRef.current && Math.random() < currentSpawnRate * deltaTime) {
        const edge = Math.floor(Math.random() * 4);
        let x, y;
        const spawnPadding = 50;
        if (edge === 0) { x = Math.random() * canvas.width; y = -spawnPadding; } 
        else if (edge === 1) { x = Math.random() * canvas.width; y = canvas.height + spawnPadding; }
        else if (edge === 2) { x = -spawnPadding; y = Math.random() * canvas.height; }
        else { x = canvas.width + spawnPadding; y = Math.random() * canvas.height; }

        const waveProgress = 1 - (waveTimerRef.current / WAVE_CONFIG.duration);
        
        let availableTypes = ENEMY_TYPES.filter((_, index) => {
            const maxIndex = Math.min(ENEMY_TYPES.length -1, Math.floor(waveProgress * ENEMY_TYPES.length));
            return index <= maxIndex;
        });

        if (availableTypes.length === 0) availableTypes = [ENEMY_TYPES[0]];

        const enemyType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
        
        const healthMultiplier = (wave % 5 === 0) ? (1 + Math.floor(wave / 5) * 0.2) : (1 + Math.floor((wave - (wave % 5)) / 5) * 0.2);
        const health = enemyType.health * healthMultiplier;
        const speed = 90 * enemyType.speedMultiplier * (1 + wave * 0.15);
        const canShoot = wave >= 5 && Math.random() < 0.05;

        enemiesRef.current.push({
            id: Date.now() + Math.random(),
            position: { x, y }, velocity: {x: 0, y: 0},
            radius: enemyType.radius,
            health: health, maxHealth: health, damage: 5,
            speed: speed,
            imageUrl: enemyType.imageUrl, value: enemyType.value, isBoss: false,
            isFrozen: false, frozenUntil: 0,
            isPoisoned: false, poisonedUntil: 0, poisonDamage: 0, lastPoisonTick: 0,
            showHealthBar: false,
            canShoot: canShoot,
            lastShotTime: 0,
        });
    }
    
    const visibleTargets = [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])].filter(t => {
        if (t.health <= 0) return false;
        return t.position.x > cameraPosition.current.x - t.radius && t.position.x < cameraPosition.current.x + canvas.width + t.radius &&
               t.position.y > cameraPosition.current.y - t.radius && t.position.y < cameraPosition.current.y + canvas.height + t.radius;
    });

    if (timestamp - player.lastShotTime > 1000 / player.fireRate && visibleTargets.length > 0) {
        let nearestEnemy = visibleTargets.reduce((closest, enemy) => {
            const dist = Math.hypot(enemy.position.x - player.position.x, enemy.position.y - player.position.y);
            return dist < closest.dist ? { dist, enemy } : closest;
        }, { dist: Infinity, enemy: null as (Enemy | Boss | null) }).enemy;

        if (nearestEnemy) {
            const angle = Math.atan2(nearestEnemy.position.y - player.position.y, nearestEnemy.position.x - player.position.x);
            
            const createProjectile = (angleOffset: number, positionOffset: Vector, damageMultiplier: number = 1) => {
                 projectilesRef.current.push({
                    id: Date.now() + Math.random() + angleOffset,
                    position: { x: player.position.x + positionOffset.x, y: player.position.y + positionOffset.y },
                    velocity: { x: Math.cos(angle + angleOffset) * GAME_CONFIG.projectileSpeed, y: Math.sin(angle + angleOffset) * GAME_CONFIG.projectileSpeed },
                    radius: player.projectileRadius, damage: player.damage * damageMultiplier, from: "player", pierce: player.projectilePierce,
                });
            }
            
            if (player.multishot > 0) { 
                 const spread = 0.15;
                 const sideDamageMultiplier = 0.25 + (player.multishot -1) * 0.25;
                 createProjectile(0, {x:0, y:0}, 1);
                 createProjectile(spread, {x:0, y:0}, sideDamageMultiplier);
                 createProjectile(-spread, {x:0, y:0}, sideDamageMultiplier);
            } else {
                createProjectile(0, {x:0,y:0}, 1);
            }
            player.lastShotTime = timestamp;

            // Ateş etme sesini çal
            if (shotAudioRef.current) {
                shotAudioRef.current.currentTime = 0;
                shotAudioRef.current.play().catch(error => console.error("Ateş etme sesi çalınamadı:", error));
            }
        }
    }
    
    if (player.spinningBladesLevel > 0) {
        const hitCooldown = 500;
        spinningBladesRef.current.forEach(blade => {
            blade.angle += player.spinningBladesSpeed * deltaTime;
            const bladeX = player.position.x + Math.cos(blade.angle) * player.spinningBladesDistance;
            const bladeY = player.position.y + Math.sin(blade.angle) * player.spinningBladesDistance;

            [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])].forEach(enemy => {
                if (enemy.health <= 0) return;
                const lastHit = blade.hitCooldowns.get(enemy.id) || 0;
                if (timestamp - lastHit < hitCooldown) return;

                const dist = Math.hypot(bladeX - enemy.position.x, bladeY - enemy.position.y);
                if (dist < enemy.radius + blade.radius) {
                     enemy.health -= player.spinningBladesDamage;
                     if ('showHealthBar' in enemy) enemy.showHealthBar = true;
                     blade.hitCooldowns.set(enemy.id, timestamp);
                }
            });
        });
    }


    if (bossRef.current) {
        const boss = bossRef.current;
        setBossState({ health: boss.health, maxHealth: boss.maxHealth });

        if (!boss.isEnraged && (timestamp - boss.spawnTime > RAGE_TIME)) {
            boss.isEnraged = true;
            boss.position = { ...player.position };
            explosionsRef.current.push({ 
                position: { ...boss.position }, 
                radius: boss.radius * 1.5, 
                alpha: 1, 
                color: "hsla(280, 100%, 70%, 0.7)" 
            });
            player.health -= boss.damage;
            playerLastHitTime.current = timestamp;
            setPlayerState(ps => ({...ps, health: player.health}));
        }

        if (boss.isEnraged) {
            boss.speed += 15 * deltaTime;
        }

        if (boss.abilityState.isCharging) {
            if (timestamp > (boss.abilityState.chargeEndTime ?? 0)) {
                boss.abilityState.isCharging = false;
            } else {
                 const chargeAngle = Math.atan2(boss.abilityState.chargeTarget!.y - boss.position.y, boss.abilityState.chargeTarget!.x - boss.position.x);
                 boss.velocity.x = Math.cos(chargeAngle) * boss.speed * 2.5;
                 boss.velocity.y = Math.sin(chargeAngle) * boss.speed * 2.5;
            }
        } else {
            const angle = Math.atan2(player.position.y - boss.position.y, player.position.x - boss.position.x);
            boss.velocity.x = Math.cos(angle) * boss.speed;
            boss.velocity.y = Math.sin(angle) * boss.speed;
        }
        boss.position.x += boss.velocity.x * deltaTime;
        boss.position.y += boss.velocity.y * deltaTime;


        const useAbility = (ability: string, lastAbilityTimeKey: "lastAbilityTime1" | "lastAbilityTime2") => {
             if (ability === "bullet_hell") {
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * Math.PI * 2 + (timestamp / 2000);
                    projectilesRef.current.push({ id: Date.now() + Math.random() + i, position: { ...boss.position }, velocity: { x: Math.cos(angle) * 200, y: Math.sin(angle) * 200 }, radius: 8, damage: boss.damage, from: "enemy", pierce: 0 });
                }
            } else if (ability === "charge") {
                if (!boss.abilityState.isCharging) {
                    boss.abilityState.isCharging = true;
                    boss.abilityState.chargeTarget = { ...player.position };
                    boss.abilityState.chargeEndTime = timestamp + 1000;
                }
            } else if (ability === "spawn_minions") {
                 for(let i = 0; i < 3; i++) {
                    const spawnAngle = Math.random() * Math.PI * 2;
                    const x = boss.position.x + Math.cos(spawnAngle) * (boss.radius + 20);
                    const y = boss.position.y + Math.sin(spawnAngle) * (boss.radius + 20);
                    const enemyType = ENEMY_TYPES[2];
                    const health = enemyType.health * (1 + wave * 0.1);
                    enemiesRef.current.push({
                         id: Date.now() + Math.random(), position: { x, y }, velocity: {x: 0, y: 0},
                        radius: enemyType.radius, health: health, maxHealth: health, damage: 3,
                        speed: 50 * enemyType.speedMultiplier * (1 + wave * 0.1),
                        imageUrl: enemyType.imageUrl, value: 5, isBoss: false,
                        isFrozen: false, frozenUntil: 0, isPoisoned: false, poisonedUntil: 0, poisonDamage: 0, lastPoisonTick: 0, showHealthBar: false,
                        canShoot: false, lastShotTime: 0
                    });
                 }
            }
             boss[lastAbilityTimeKey] = timestamp;
        };

        if (timestamp - boss.lastAbilityTime1 > boss.abilityCooldown1) {
            useAbility(boss.ability1, 'lastAbilityTime1');
        }
        
        if (timestamp - boss.lastAbilityTime2 > boss.abilityCooldown2) {
             useAbility(boss.ability2, 'lastAbilityTime2');
        }
    }

    projectilesRef.current = projectilesRef.current.filter(p => {
        p.position.x += p.velocity.x * deltaTime;
        p.position.y += p.velocity.y * deltaTime;
        const isOffScreen = p.position.x < cameraPosition.current.x - 100 || p.position.x > cameraPosition.current.x + canvas.width + 100 || p.position.y < cameraPosition.current.y - 100 || p.position.y > cameraPosition.current.y + canvas.height + 100;
        return !isOffScreen;
    });
    
    lightningChainsRef.current = lightningChainsRef.current.filter(chain => {
        chain.duration -= deltaTime * 1000;
        return chain.duration > 0;
    });

    explosionsRef.current = explosionsRef.current.filter(exp => {
        exp.alpha -= deltaTime * 2;
        return exp.alpha > 0;
    });
    
    enemiesRef.current.forEach(enemy => {
        if (enemy.health <= 0) return;
        if (enemy.isPoisoned) {
            if (timestamp > enemy.poisonedUntil) {
                enemy.isPoisoned = false;
            } else if (timestamp - enemy.lastPoisonTick > 1000) {
                enemy.health -= enemy.poisonDamage;
                enemy.lastPoisonTick = timestamp;
                enemy.showHealthBar = true;
            }
        }
        
        if (enemy.canShoot && timestamp - enemy.lastShotTime > 2000) {
            const angle = Math.atan2(player.position.y - enemy.position.y, player.position.x - enemy.position.x);
            projectilesRef.current.push({
                id: Date.now() + Math.random(),
                position: { ...enemy.position },
                velocity: { x: Math.cos(angle) * GAME_CONFIG.projectileSpeed * 0.5, y: Math.sin(angle) * GAME_CONFIG.projectileSpeed * 0.5 },
                radius: 5,
                damage: enemy.damage,
                from: "enemy",
                pierce: 0
            });
            enemy.lastShotTime = timestamp;
        }

        const angle = Math.atan2(player.position.y - enemy.position.y, player.position.x - enemy.position.x);
        enemy.velocity.x = Math.cos(angle) * enemy.speed;
        enemy.velocity.y = Math.sin(angle) * enemy.speed;
        enemy.position.x += enemy.velocity.x * deltaTime;
        enemy.position.y += enemy.velocity.y * deltaTime;
    });

    const allDamageableTargets = [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])].filter(t => t.health > 0);
    projectilesRef.current = projectilesRef.current.filter(proj => {
        if (proj.from === "enemy") return true;

        for (const target of allDamageableTargets) {
            if (proj.pierce < 0) break;

            const dist = Math.hypot(proj.position.x - target.position.x, proj.position.y - target.position.y);
            if (dist < target.radius + proj.radius) {
                let actualDamage = proj.damage;
                if (Math.random() < player.critChance) {
                    actualDamage *= player.critDamage;
                }
                target.health -= actualDamage;

                if (!target.isBoss) {
                    target.showHealthBar = true;
                }
                
                if (player.chainLightningLevel > 0 && Math.random() < 0.33) {
                    let lastTarget = target;
                    const chainPoints = [target.position];
                    const hitTargets = new Set<number>([target.id]);
                    
                    for (let i = 0; i < player.chainLightningBounces; i++) {
                         const potentialTargets = allDamageableTargets
                            .filter(t => !hitTargets.has(t.id) && t.health > 0);

                        let nextTarget = null;
                        let minDistance = 150;

                        for (const p_target of potentialTargets) {
                            const d = Math.hypot(p_target.position.x - lastTarget.position.x, p_target.position.y - lastTarget.position.y);
                            if (d < minDistance) {
                                minDistance = d;
                                nextTarget = p_target;
                            }
                        }

                        if (nextTarget) {
                            nextTarget.health -= player.chainLightningDamage * 0.5;
                            if ('showHealthBar' in nextTarget) nextTarget.showHealthBar = true;
                            hitTargets.add(nextTarget.id);
                            chainPoints.push(nextTarget.position);
                            lastTarget = nextTarget;
                        } else {
                            break;
                        }
                    }
                    if (chainPoints.length > 1) {
                        lightningChainsRef.current.push({ id: Date.now(), points: chainPoints, duration: 200 });
                    }
                }
                
                if (player.toxicLevel > 0 && 'isPoisoned' in target) {
                    target.isPoisoned = true;
                    target.poisonedUntil = timestamp + 3000;
                    target.poisonDamage = player.toxicDamage;
                    target.lastPoisonTick = timestamp;
                }

                proj.pierce--;
                if (proj.pierce < 0) return false;
            }
        }
        return true;
    });

    const allMovableEnemies = [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])];
    for (let i = 0; i < allMovableEnemies.length; i++) {
        for (let j = i + 1; j < allMovableEnemies.length; j++) {
            const e1 = allMovableEnemies[i];
            const e2 = allMovableEnemies[j];
            if (!e1 || !e2 || e1.health <= 0 || e2.health <= 0) continue;
            
            if (e1.isBoss || e2.isBoss) {
                 const dist = Math.hypot(e1.position.x - e2.position.x, e1.position.y - e2.position.y);
                const minDis = e1.radius + e2.radius;
                if (dist < minDis) {
                    const overlap = minDis - dist;
                    const angle = Math.atan2(e2.position.y - e1.position.y, e2.position.x - e1.position.x);
                    const moveX = (overlap / 2) * Math.cos(angle);
                    const moveY = (overlap / 2) * Math.sin(angle);
                    
                    e1.position.x -= moveX;
                    e1.position.y -= moveY;
                    e2.position.x += moveX;
                    e2.position.y += moveY;
                }
                continue;
            };

            const dist = Math.hypot(e1.position.x - e2.position.x, e1.position.y - e2.position.y);
            const minDis = e1.radius + e2.radius;
            if (dist < minDis) {
                const overlap = minDis - dist;
                const angle = Math.atan2(e2.position.y - e1.position.y, e2.position.x - e1.position.x);
                const moveX = (overlap / 2) * Math.cos(angle);
                const moveY = (overlap / 2) * Math.sin(angle);
                
                e1.position.x -= moveX;
                e1.position.y -= moveY;
                e2.position.x += moveX;
                e2.position.y += moveY;
            }
        }
    }
    
    const newEnemies = enemiesRef.current.filter(enemy => {
        if (enemy.health <= 0) {
            experienceOrbsRef.current.push({
                id: Date.now() + Math.random(),
                position: { ...enemy.position },
                value: enemy.value,
                radius: 8,
                velocity: { x: 0, y: 0 },
                isAttracted: false,
            });
            setPlayerState(ps => ({ ...ps, score: ps.score + enemy.value }));
            return false;
        }
        return true;
    });
    enemiesRef.current = newEnemies;

    if (bossRef.current && bossRef.current.health <= 0) {
        const bossValue = bossRef.current!.value;
        const bossPosition = { ...bossRef.current!.position };
        bossRef.current = null;
        setBossState(null);
        
        experienceOrbsRef.current.push({
            id: Date.now() + Math.random(),
            position: bossPosition,
            value: bossValue,
            radius: 15,
            velocity: { x: 0, y: 0 },
            isAttracted: false,
        });
        setPlayerState(ps => ({ ...ps, score: ps.score + bossValue }));

        const newWave = wave + 1;
        setWave(newWave);
        triggerWaveNotification(newWave);
        waveTimerRef.current = WAVE_CONFIG.duration;
    }

    const invincibilityPeriod = 500;
    if (timestamp - playerLastHitTime.current > invincibilityPeriod) {
        let tookDamage = false;
        let damageAmount = 0;
        
        const allDamageSources = [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])].filter(e => e.health > 0);
        for (const enemy of allDamageSources) {
            const dist = Math.hypot(player.position.x - enemy.position.x, player.position.y - enemy.position.y);
            if (dist < player.radius + enemy.radius) {
                damageAmount = enemy.damage;
                tookDamage = true;
                break;
            }
        }

        if (!tookDamage) {
            projectilesRef.current = projectilesRef.current.filter(proj => {
                if (proj.from === "player") return true;
                const dist = Math.hypot(proj.position.x - player.position.x, proj.position.y - player.position.y);
                if (dist < player.radius + proj.radius) {
                    damageAmount = proj.damage;
                    tookDamage = true;
                    return false; 
                }
                return true;
            });
        }
        
        if (tookDamage) {
            if (Math.random() < player.evadeChance) {
            } else {
                const damageReduction = 1 - (player.armor / (player.armor + 100));
                player.health -= damageAmount * damageReduction;
                playerLastHitTime.current = timestamp;
                setPlayerState(ps => ({...ps, health: player.health}));
                
                if (player.novaLevel > 0) {
                    explosionsRef.current.push({ 
                        position: { ...player.position }, 
                        radius: player.novaRadius, 
                        alpha: 1, 
                        color: "hsla(260, 100%, 80%, 0.7)" 
                    });
                     [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])].forEach(enemy => {
                         if (enemy.health <= 0) return;
                         const dist = Math.hypot(player.position.x - enemy.position.x, player.position.y - enemy.position.y);
                        if (dist < player.novaRadius + enemy.radius) {
                            enemy.health -= player.novaDamage;
                            if ('showHealthBar' in enemy) enemy.showHealthBar = true;
                        }
                    });
                }

                if (player.health <= 0) {
                    setGameState("GAME_OVER");
                    return;
                }
            }
        }
    }

    experienceOrbsRef.current = experienceOrbsRef.current.filter(orb => {
        const distToPlayer = Math.hypot(player.position.x - orb.position.x, player.position.y - orb.position.y);
        
        if (distToPlayer < player.pickupRange) {
            orb.isAttracted = true;
        }

        if (orb.isAttracted) {
            const angle = Math.atan2(player.position.y - orb.position.y, player.position.x - orb.position.x);
            const speed = 800;
            orb.velocity.x = Math.cos(angle) * speed;
            orb.velocity.y = Math.sin(angle) * speed;
        }
        
        orb.position.x += orb.velocity.x * deltaTime;
        orb.position.y += orb.velocity.y * deltaTime;

        if (distToPlayer < 10) { 
            player.exp += orb.value * player.xpGainMultiplier;

            if (player.exp >= player.expToNextLevel) {
                const newLevel = player.level + 1;
                const newExp = player.exp - player.expToNextLevel;
                const nextLevelIndex = Math.min(newLevel - 1, LEVEL_THRESHOLDS.length - 1);
                
                let newExpToNextLevel;
                if (nextLevelIndex < LEVEL_THRESHOLDS.length -1) {
                     newExpToNextLevel = LEVEL_THRESHOLDS[nextLevelIndex];
                } else {
                     newExpToNextLevel = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] + (newLevel - LEVEL_THRESHOLDS.length) * 5000;
                }
                
                player.level = newLevel;
                player.exp = newExp;
                player.expToNextLevel = newExpToNextLevel;
                player.health = Math.min(player.maxHealth, player.health + 20);
                player.damage *= 1.025;
                
                setPlayerState(ps => ({...ps, level: newLevel, exp: newExp, expToNextLevel: newExpToNextLevel, health: player.health }));
                triggerUpgrade();
            } else {
                 setPlayerState(ps => ({...ps, exp: player.exp }));
            }
            return false;
        }
        return true;
    });

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const time = timestamp / 1000;
    const grad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 50,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height)
    );
    const color1 = `hsl(${220 + Math.sin(time/20) * 20}, 90%, 8%)`;
    const color2 = `hsl(${260 + Math.cos(time/20) * 20}, 90%, 3%)`;
    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2);
    ctx.fillStyle = grad;
    ctx.fillRect(0,0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(-cameraPosition.current.x, -cameraPosition.current.y);

    starsRef.current.forEach(star => {
        const sx = star.x;
        const sy = star.y;
        
        ctx.beginPath();
        ctx.arc(sx, sy, star.size * star.z, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(0, 0%, 100%, ${0.3 + star.z * 0.7})`;
        ctx.fill();
    });
    
    experienceOrbsRef.current.forEach(orb => {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = "hsl(180 100% 70%)";
        ctx.fillStyle = "hsl(180 100% 80%)";
        ctx.beginPath();
        ctx.moveTo(orb.position.x, orb.position.y - orb.radius);
        ctx.lineTo(orb.position.x + orb.radius, orb.position.y);
        ctx.lineTo(orb.position.x, orb.position.y + orb.radius);
        ctx.lineTo(orb.position.x - orb.radius, orb.position.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    });

    [...enemiesRef.current, ...(bossRef.current ? [bossRef.current] : [])].forEach(enemy => {
        if (enemy.health <= 0) return;
        const enemyImg = enemy.isBoss ? bossImageRef.current : enemyImagesRef.current[enemy.imageUrl];
        if (enemyImg) {
            ctx.save();
            if(enemy.isFrozen) {
                ctx.filter = 'saturate(0.2) brightness(1.5) hue-rotate(180deg)';
            } else if ('isPoisoned' in enemy && enemy.isPoisoned) {
                ctx.filter = 'saturate(2) hue-rotate(90deg)';
            }
            if ((enemy.isBoss && enemy.abilityState.isCharging) || (enemy.isBoss && enemy.isEnraged)) {
                ctx.shadowBlur = 20;
                ctx.shadowColor = "red";
            }
            
            if ('canShoot' in enemy && enemy.canShoot) {
                 ctx.shadowBlur = 15;
                 ctx.shadowColor = "hsl(0, 100%, 70%)";
            }

            ctx.drawImage(enemyImg, enemy.position.x - enemy.radius, enemy.position.y - enemy.radius, enemy.radius * 2, enemy.radius * 2);
            ctx.restore();

            const isRegularEnemyWithBar = !enemy.isBoss && enemy.showHealthBar;

            if (isRegularEnemyWithBar && enemy.health > 0) {
                const barW = enemy.radius * 1.5; const barH = 5;
                const barX = enemy.position.x - barW / 2; const barY = enemy.position.y - enemy.radius - barH - 4;
                const healthPercentage = Math.max(0, enemy.health / (enemy.maxHealth || 1));
                ctx.fillStyle = "hsl(var(--muted) / 0.7)"; ctx.fillRect(barX, barY, barW, barH);
                ctx.fillStyle = "hsl(var(--destructive))"; ctx.fillRect(barX, barY, barW * healthPercentage, barH);
                
                if(!enemy.isBoss){
                    ctx.font = "10px Arial";
                    ctx.fillStyle = "white";
                    ctx.textAlign = "center";
                    ctx.fillText(`${Math.ceil(enemy.health)}/${enemy.maxHealth}`, enemy.position.x, barY - 2);
                }
            }
        }
    });

    const playerImage = playerImageRef.current;
    if (playerImage) {
        ctx.save();
        
        ctx.shadowBlur = 20;
        ctx.shadowColor = "hsl(var(--primary))";

        if (timestamp - playerLastHitTime.current < invincibilityPeriod) {
            ctx.globalAlpha = Math.abs(Math.sin(timestamp / 50));
        }

        ctx.drawImage(playerImage, player.position.x - player.radius, player.position.y - player.radius, player.radius * 2, player.radius * 2);
        
        if (player.novaLevel > 0) {
            ctx.beginPath();
            const novaAlpha = 0.15 + Math.sin(timestamp / 200) * 0.1;
            ctx.strokeStyle = `hsla(260, 100%, 80%, ${novaAlpha})`;
            ctx.lineWidth = 3;
            ctx.arc(player.position.x, player.position.y, player.radius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }
    
    spinningBladesRef.current.forEach(blade => {
        const bladeX = player.position.x + Math.cos(blade.angle) * player.spinningBladesDistance;
        const bladeY = player.position.y + Math.sin(blade.angle) * player.spinningBladesDistance;
        ctx.fillStyle = "hsl(var(--accent))";
        ctx.beginPath();
        ctx.arc(bladeX, bladeY, blade.radius, 0, Math.PI * 2);
        ctx.fill();
    });
    
    lightningChainsRef.current.forEach(chain => {
        ctx.save();
        ctx.strokeStyle = `hsla(180, 100%, 80%, ${chain.duration / 200})`;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "hsl(180, 100%, 70%)";
        
        const drawLightningBolt = (from: Vector, to: Vector) => {
            const tangent = { x: to.x - from.x, y: to.y - from.y };
            const normal = { x: tangent.y, y: -tangent.x };
            const length = Math.hypot(tangent.x, tangent.y);
            if (length === 0) return;

            const sway = 80;
            const jag = 1 / 10;
            const points: Vector[] = [{x: from.x, y: from.y}];

            let pos = 0;
            while (pos < length) {
                pos += (Math.random() * (length * jag * 0.6) + length * jag * 0.2);
                pos = Math.min(pos, length);

                const offset = (Math.random() * 2 - 1) * sway * ((length - pos) / length);
                
                const currentX = from.x + (pos / length) * tangent.x + (offset / length) * normal.x;
                const currentY = from.y + (pos / length) * tangent.y + (offset / length) * normal.y;
                points.push({x: currentX, y: currentY});
            }

            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();
        };

        for (let i = 0; i < chain.points.length - 1; i++) {
            drawLightningBolt(chain.points[i], chain.points[i+1]);
        }
        ctx.restore();
    });

    explosionsRef.current.forEach(exp => {
        ctx.fillStyle = exp.color || `hsla(45, 100%, 50%, ${exp.alpha})`;
        ctx.beginPath();
        ctx.arc(exp.position.x, exp.position.y, exp.radius * (1 - exp.alpha), 0, Math.PI * 2);
        ctx.fill();
    });

    projectilesRef.current.forEach(p => {
        ctx.save();
        const color = p.from === 'player' ? "hsla(51, 100%, 70%, 1)" : "hsl(0, 100%, 70%)";
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = p.from === 'player' ? 15 : 10;
        ctx.beginPath(); 
        ctx.arc(p.position.x, p.position.y, p.radius, 0, Math.PI * 2); 
        ctx.fill();
        ctx.restore();
    });
    
    ctx.restore();

    animationFrameId.current = requestAnimationFrame(gameLoop);
  }, [gameState, wave, isMobile, spawnBoss, triggerUpgrade, generateUpgradeOptions, triggerWaveNotification]);


  useEffect(() => {
    if (gameState === "PLAYING" && isAssetsLoaded) {
      lastFrameTime.current = 0;
      animationFrameId.current = requestAnimationFrame(gameLoop);
    } else {
      cancelAnimationFrame(animationFrameId.current);
    }
    return () => {
      cancelAnimationFrame(animationFrameId.current);
    };
  }, [gameState, gameLoop, isAssetsLoaded]);


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysPressed.current[e.key.toLowerCase()] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysPressed.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const getUpgradeIcon = (id: string) => {
      const iconMap: { [key: string]: React.ReactNode } = {
        'crit': <Crosshair className="w-8 h-8 text-red-400" />, 'pierce': <Zap className="w-8 h-8 text-blue-400" />,
        'multishot': <Sparkles className="w-8 h-8 text-yellow-400" />, 'toxic': <Atom className="w-8 h-8 text-green-400" />,
        'armor': <Shield className="w-8 h-8 text-gray-400" />, 'regen': <Heart className="w-8 h-8 text-pink-400" />,
        'nova': <ShieldAlert className="w-8 h-8 text-purple-400" />, 'evade': <Wind className="w-8 h-8 text-teal-300" />,
        'xp': <Gem className="w-8 h-8 text-blue-500" />, 'pickup': <Magnet className="w-8 h-8 text-gray-300" />,
        'reroll': <Trophy className="w-8 h-8 text-orange-400" />, 'damage': <Zap className="w-8 h-8 text-orange-500" />,
        'firerate': <TimerIcon className="w-8 h-8 text-yellow-400" />, 'health': <LifeBuoy className="w-8 h-8 text-red-300" />,
        'speed': <Wind className="w-8 h-8 text-green-300" />, 'special': <Sparkles className="w-8 h-8 text-purple-300" />,
        'orbital_shield': <Orbit className="w-8 h-8 text-gray-300" />, 'chain_lightning': <Dna className="w-8 h-8 text-blue-300" />,
        'default': <Sparkles className="w-8 h-8" />,
    };
    const key = id.split('_')[0];
    return iconMap[key] || iconMap['default'];
  };

  const getRageTimeLeft = () => {
      if (!bossRef.current || !bossRef.current.spawnTime) return 0;
      const elapsed = performance.now() - bossRef.current.spawnTime;
      return Math.max(0, (RAGE_TIME - elapsed) / 1000);
  }
  
  const isBossRaged = bossRef.current?.isEnraged ?? false;

  return (
    <div className="relative w-screen h-screen bg-background overflow-hidden font-body">
      <canvas ref={canvasRef} className="absolute top-0 left-0" />
      
      {showBossWarning && <div className="absolute top-0 inset-x-0 flex items-center justify-center z-30 pointer-events-none p-4"><h2 className="text-8xl font-headline text-red-600 font-bold tracking-tighter animate-ping">BOSS INCOMING</h2></div>}
      {showWaveNotification && <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"><h2 className="text-7xl font-headline text-accent font-bold tracking-tighter animate-pulse">{showWaveNotification}</h2></div>}

      {gameState === "IDLE" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-70 z-10 p-4">
          <div className="text-center">
            <h1 className="text-7xl font-headline text-primary font-bold tracking-tighter animate-pulse">Somnia Horizon</h1>
            <p className="text-accent mt-2 text-lg">Survive the onslaught.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-12 max-w-4xl text-center">
              <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-white/5">
                 <Gamepad2 className="h-10 w-10 text-primary" />
                 <h3 className="text-lg font-bold">Movement</h3>
                 <p className="text-xs text-muted-foreground">Use <kbd className="p-1">WASD</kbd> or <kbd className="p-1">Arrow Keys</kbd>. The ship auto-fires.</p>
              </div>
              <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-white/5">
                 <Star className="h-10 w-10 text-primary" />
                 <h3 className="text-lg font-bold">Upgrades</h3>
                 <p className="text-xs text-muted-foreground">Collect XP from enemies to level up and unlock powerful upgrades.</p>
              </div>
               <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-white/5">
                 <Skull className="h-10 w-10 text-primary" />
                 <h3 className="text-lg font-bold">Survive</h3>
                 <p className="text-xs text-muted-foreground">Face increasingly difficult waves and bosses. Your high score is your legacy.</p>
              </div>
          </div>

          <div className="flex flex-col items-center gap-4 w-full max-w-xs">
            <ConnectWalletButton onConnect={handleWalletConnected} />
            <Button onClick={handleStartGame} size="lg" className="w-full" disabled={!isAssetsLoaded}>
              {isAssetsLoaded ? "Start Game" : "Loading Assets..."}
            </Button>
            <Button onClick={() => setIsLeaderboardOpen(true)} variant="outline" className="w-full">
              View Leaderboard
            </Button>
          </div>
        </div>
      )}

      {gameState === "PLAYING" && (
        <div className="absolute top-4 left-4 right-4 text-white z-20 flex justify-between items-start pointer-events-none">
            <div className="flex flex-col items-start gap-2">
                <div className="flex items-start gap-4">
                    <Card className="w-72 bg-card/80 backdrop-blur-sm"><CardContent className="p-3"><div className="flex items-center gap-3"><Heart className="w-6 h-6 text-primary"/><div className="w-full"><div className="flex justify-between items-baseline"><p className="text-xs text-muted-foreground">Health</p><p className="text-sm font-semibold">{Math.ceil(playerState.health)} / {playerState.maxHealth}</p></div><Progress value={(playerState.health / playerState.maxHealth) * 100} className="h-3 [&>div]:bg-primary" /></div></div></CardContent></Card>
                    <Card className="w-72 bg-card/80 backdrop-blur-sm"><CardContent className="p-3"><div className="flex items-center gap-3"><Gem className="w-6 h-6 text-blue-400"/><div className="w-full"><div className="flex justify-between items-baseline"><p className="text-xs text-muted-foreground">Level {playerState.level}</p><p className="text-sm font-semibold">{Math.floor(playerState.exp)} / {playerState.expToNextLevel}</p></div><Progress value={(playerState.exp / playerState.expToNextLevel) * 100} className="h-3 [&>div]:bg-blue-400" /></div></div></CardContent></Card>
                     <Card className="bg-card/80 backdrop-blur-sm"><CardContent className="p-3"><div className="flex items-center gap-2"><Award className="w-5 h-5 text-yellow-400"/><p className="text-lg font-headline font-semibold">{playerState.score}</p></div></CardContent></Card>
                </div>

                {bossState && (
                  <div className="w-80 mt-2 space-y-1">
                      <Card className="bg-card/80 backdrop-blur-sm border-2 border-primary"><CardContent className="p-2"><div className="flex items-center gap-3"><Skull className="w-5 h-5 text-primary" /><div className="w-full"><div className="flex justify-between items-baseline"><p className="text-xs text-primary font-bold">TITAN</p><p className="text-sm font-semibold">{Math.ceil(bossState.health)} / {bossState.maxHealth}</p></div><Progress value={(bossState.health / bossState.maxHealth) * 100} className="h-1.5 [&>div]:bg-primary" /></div></div></CardContent></Card>
                      {!isBossRaged && <Card className="bg-card/80 backdrop-blur-sm border-2 border-purple-500"><CardContent className="p-1"><div className="flex items-center gap-3"><div className="w-full"><div className="flex justify-between items-baseline px-1"><p className="text-xs text-purple-400 font-bold">RAGE</p><p className="text-xs text-purple-300 font-mono">{getRageTimeLeft().toFixed(1)}s</p></div><Progress value={((RAGE_TIME - (getRageTimeLeft() * 1000)) / RAGE_TIME) * 100} className="h-1 [&>div]:bg-purple-500" /></div></div></CardContent></Card>}
                  </div>
                )}
            </div>
            <div className="flex flex-col items-center gap-2">
                <Card className="bg-card/80 backdrop-blur-sm"><CardContent className="p-3"><div className="flex items-center gap-2"><Target className="w-5 h-5 text-accent"/><p className="text-lg font-headline font-semibold">Wave {wave}</p></div></CardContent></Card>
                 <Card className="bg-card/80 backdrop-blur-sm"><CardContent className="p-3"><div className="flex items-center gap-2"><TimerIcon className="w-5 h-5 text-accent"/><p className="text-lg font-headline font-semibold">{bossRef.current ? 'BOSS' : `${Math.ceil(displayWaveTimer)}s`}</p></div></CardContent></Card>
            </div>
        </div>
      )}

      <Dialog open={gameState === "UPGRADING"}>
        <DialogContent className="max-w-4xl bg-card border-border">
          <DialogHeader><DialogTitle className="font-headline text-3xl text-accent">Level Up!</DialogTitle><DialogDescription>Your prowess in battle has been recognized. Choose a new permanent upgrade.</DialogDescription></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
            {availableUpgrades.map(upgrade => {
                const currentLevel = playerRef.current?.upgradeLevels[upgrade.id] || 0;
                return (
                  <Card key={upgrade.id} className="flex flex-col text-center bg-background/50 hover:border-accent transition-colors cursor-pointer" onClick={() => selectUpgrade(upgrade)}>
                    <CardHeader><div className="mx-auto bg-card p-3 rounded-full mb-2">{getUpgradeIcon(upgrade.id)}</div><CardTitle className="font-headline">{upgrade.title} {currentLevel > 0 && `(Level ${currentLevel + 1})`}</CardTitle><CardDescription>{upgrade.description}</CardDescription></CardHeader>
                    <CardContent className="flex-grow flex flex-col justify-end mt-4"><Button onClick={(e) => { e.stopPropagation(); selectUpgrade(upgrade); }} className="w-full bg-accent text-accent-foreground hover:bg-yellow-400">{currentLevel > 0 ? "Upgrade" : "Select"}</Button></CardContent>
                  </Card>
                )
            })}
          </div>
           <DialogFooter>{playerState.rerollCharges > 0 && (<Button onClick={handleReroll} variant="outline">Reroll ({playerState.rerollCharges} left)<Trophy className="w-4 h-4 ml-2" /></Button>)}</DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={gameState === "GAME_OVER"}>
          <DialogContent className="bg-card border-border">
              <DialogHeader><DialogTitle className="font-headline text-4xl text-primary text-center">Game Over</DialogTitle><DialogDescription className="text-center text-lg">You survived until wave {wave}, reached level {playerState.level}, and scored {playerState.score} points.</DialogDescription></DialogHeader>
              <DialogFooter className="flex-col gap-2 mt-4 sm:flex-col sm:space-x-0">
                  <Button onClick={() => saveScoreToBackend(playerState.score)} className="w-full" disabled={isSavingScore}>{isSavingScore ? 'Saving...' : 'Save Score to Leaderboard'}</Button>
                  <Button onClick={handleStartGame} className="w-full">Play Again</Button>
                  <Button onClick={() => setGameState("IDLE")} variant="outline" className="w-full">Main Menu</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <Dialog open={isLeaderboardOpen} onOpenChange={setIsLeaderboardOpen}>
        <DialogContent className="max-w-3xl bg-card/80 backdrop-blur-sm">
          <DialogHeader>
            <DialogTitle className="font-headline text-3xl text-primary">Galactic Leaderboard</DialogTitle>
            <DialogDescription>See who reigns supreme in the Somnia Horizon.</DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <LeaderboardDisplay />
          </div>
        </DialogContent>
      </Dialog>

      {isMobile && gameState === "PLAYING" && (<Joystick onMove={(dir) => { joystickDirection.current = dir; }} />)}
    </div>
  );
}