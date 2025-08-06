
import { type PlayerStats, type Upgrade, type BossAbility } from "./game-types";
import { Heart, Shield, Zap, Timer as TimerIcon, Sparkles, Gem, Trophy, Crosshair, Atom, LifeBuoy, ShieldAlert, Wind, Bomb, Orbit, Dna, GitCommit, Waves, Magnet } from "lucide-react";

export const INITIAL_PLAYER_STATS: PlayerStats = {
  maxHealth: 100,
  speed: 250,
  damage: 10,
  fireRate: 1.5,
  projectileRadius: 5,
  critChance: 0.05,
  critDamage: 1.5,
  armor: 0,
  healthRegen: 0,
  pickupRange: 50,
  projectilePierce: 0,
  multishot: 0,
  
  toxicLevel: 0,
  toxicDamage: 5,
  
  novaLevel: 0,
  novaDamage: 20,
  novaRadius: 100,

  evadeChance: 0,
  xpGainMultiplier: 1,
  rerollCharges: 1,
  
  spinningBladesLevel: 0,
  spinningBladesCount: 0,
  spinningBladesDamage: 0,
  spinningBladesSpeed: 0,
  spinningBladesDistance: 0,

  chainLightningLevel: 0,
  chainLightningDamage: 0,
  chainLightningBounces: 0,
  
  upgradeLevels: {},
};

export const UPGRADES: Upgrade[] = [
  // Offense
  {
    id: "damage_1",
    title: "Bigger Bullets",
    description: "Increases Base Damage by 3 and projectile size.",
    maxLevel: 3,
    apply: (stats) => ({ 
        damage: stats.damage + 3,
        projectileRadius: stats.projectileRadius + 1,
    }),
    icon: Zap,
  },
  {
    id: "firerate_1",
    title: "Rapid Fire",
    description: "Increases Fire Rate by 25%.",
    maxLevel: 3,
    apply: (stats) => ({ fireRate: stats.fireRate * 1.25 }),
    icon: TimerIcon,
  },
  {
    id: "crit_1",
    title: "Precision Targeting",
    description: "Increases Crit Chance by 10%.",
    maxLevel: 3,
    apply: (stats) => ({ critChance: stats.critChance + 0.1 }),
    icon: Crosshair,
  },
  {
    id: "crit_2",
    title: "Deadly Precision",
    description: "Increases Crit Damage by 50%.",
    maxLevel: 3,
    apply: (stats) => ({ critDamage: stats.critDamage + 0.5 }),
    icon: Crosshair,
  },
  {
    id: "pierce_1",
    title: "Piercing Rounds",
    description: "Projectiles pierce 1 more enemy.",
    maxLevel: 3,
    apply: (stats) => ({ projectilePierce: stats.projectilePierce + 1 }),
    icon: Zap,
  },
  {
    id: "multishot_1",
    title: "Triple Shot",
    description: "Fire two additional projectiles at reduced damage. Damage increases with level.",
    maxLevel: 3,
    apply: (stats, level) => ({ multishot: level }),
    icon: Sparkles,
  },
  {
    id: "toxic_1",
    title: "Toxic Coating",
    description: "Projectiles apply a poison effect.",
    maxLevel: 3,
    apply: (stats, level) => ({ toxicLevel: level, toxicDamage: 5 * level }),
    icon: Atom,
  },
  {
    id: "orbital_shield_1",
    title: "Orbital Shield",
    description: "Summons orbs that circle you, damaging enemies.",
    maxLevel: 3,
    apply: (stats, level) => ({
      spinningBladesLevel: level,
      spinningBladesCount: level,
      spinningBladesDamage: 10 + 5 * (level - 1),
      spinningBladesSpeed: 2 + level,
      spinningBladesDistance: 80 + 20 * (level - 1),
    }),
    icon: Orbit,
  },
  {
    id: "chain_lightning_1",
    title: "Chain Lightning",
    description: "33% chance for projectiles to chain to nearby enemies with 50% reduced damage.",
    maxLevel: 3,
    apply: (stats, level) => ({
      chainLightningLevel: level,
      chainLightningDamage: (stats.damage || 10),
      chainLightningBounces: 1 + (level - 1),
    }),
    icon: Dna,
  },
  
  // Defense
   {
    id: "health_1",
    title: "Reinforced Hull",
    description: "Increases Max Health by 25.",
    maxLevel: 3,
    apply: (stats) => ({ maxHealth: stats.maxHealth + 25 }),
    icon: LifeBuoy,
  },
  {
    id: "speed_1",
    title: "Engine Boost",
    description: "Increases Move Speed by 15%.",
    maxLevel: 3,
    apply: (stats) => ({ speed: stats.speed * 1.15 }),
    icon: Wind,
  },
  {
    id: "armor_1",
    title: "Titanium Plating",
    description: "Increases Armor by 10, reducing damage taken.",
    maxLevel: 3,
    apply: (stats) => ({ armor: stats.armor + 10 }),
    icon: Shield,
  },
  {
    id: "regen_1",
    title: "Nanobot Repair",
    description: "Regenerate 1 HP/sec.",
    maxLevel: 3,
    apply: (stats) => ({ healthRegen: stats.healthRegen + 1 }),
    icon: Heart,
  },
  {
    id: "nova_1",
    title: "Reactive Nova",
    description: "Emit a damaging blast when hit.",
    maxLevel: 3,
    apply: (stats, level) => ({ novaLevel: level, novaDamage: 20 * level, novaRadius: 100 + 25 * (level - 1) }),
    icon: ShieldAlert,
  },
  {
    id: "evade_1",
    title: "Evasive Maneuvers",
    description: "Gain a 7% chance to evade incoming damage.",
    maxLevel: 3,
    apply: (stats) => ({ evadeChance: stats.evadeChance + 0.07 }),
    icon: Wind,
  },

  // Utility
  {
    id: "xp_1",
    title: "Learning Algorithm",
    description: "Increases XP Gain by 10%.",
    maxLevel: 3,
    apply: (stats) => ({ xpGainMultiplier: stats.xpGainMultiplier + 0.1 }), 
    icon: Gem,
  },
  {
    id: "pickup_1",
    title: "Magnetic Core",
    description: "Increases Pickup Range for Orbs by 50%.",
    maxLevel: 3,
    apply: (stats) => ({ pickupRange: stats.pickupRange * 1.5 }),
    icon: Magnet,
  },
  {
    id: "reroll_1",
    title: "Recalibration Matrix",
    description: "Gain 1 additional Upgrade Reroll charge.",
    maxLevel: 3,
    apply: (stats) => ({ rerollCharges: stats.rerollCharges + 1 }),
    icon: Trophy,
  },
   {
    id: "special_1",
    title: "Divine Luck",
    description: "Slightly increases all core stats.",
    maxLevel: 1,
    apply: (stats) => ({ 
        maxHealth: stats.maxHealth + 15,
        speed: stats.speed * 1.05,
        damage: stats.damage + 3,
        fireRate: stats.fireRate * 1.1,
    }),
    icon: Sparkles,
  },
];


export const WAVE_CONFIG = {
    duration: 20, // seconds per wave
    spawnRate: { // tiered spawn rate
      early: 1.35, // waves 1-5
      mid: 1.85,   // waves 6-10
      late: 2.2     // waves 10+
    },
};

export const BOSS_CONFIG = {
    spawnWave: 5, // appears every 5 waves
    value: 500, // EXP value
    imageUrl: '/assets/bitcoin.png',
};

export const BOSS_TYPES = [
    {
        radius: 60, health: 500, damage: 15, speed: 30,
        ability1: 'bullet_hell' as BossAbility, abilityCooldown1: 4000,
        ability2: 'charge' as BossAbility, abilityCooldown2: 6000,
    },
    {
        radius: 70, health: 750, damage: 20, speed: 25,
        ability1: 'spawn_minions' as BossAbility, abilityCooldown1: 8000,
        ability2: 'charge' as BossAbility, abilityCooldown2: 7000,
    },
    {
        radius: 50, health: 600, damage: 10, speed: 40,
        ability1: 'charge' as BossAbility, abilityCooldown1: 6000,
        ability2: 'teleport_rage' as BossAbility, abilityCooldown2: 10000,
    },
    {
        radius: 80, health: 1000, damage: 25, speed: 20,
        ability1: 'bullet_hell' as BossAbility, abilityCooldown1: 3000,
        ability2: 'spawn_minions' as BossAbility, abilityCooldown2: 10000,
    },
];

export const ABILITY_COOLDOWNS = {
    meteor: 12000, // ms
    blackHole: 18000, // ms
};

export const GAME_CONFIG = {
    playerRadius: 20,
    projectileSpeed: 450,
};

export const LEVEL_THRESHOLDS = [
    100, 150, 225, 325, 450, 600, 800, 1000, 1250, 1500, 2000, 2500, 3000, 4000, 5000, 6500, 8000, 10000, 12000, 14000, 16000, 18000, 20000, 22500, 25000, 27500, 30000, 35000, 40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000,
    110000, 120000, 130000, 140000, 150000, 160000, 170000, 180000, 190000, 200000,
    215000, 230000, 245000, 260000, 275000, 290000, 305000, 320000, 340000, 360000,
    380000, 400000, 425000, 450000, 475000, 500000, 530000, 560000, 590000, 620000,
    650000, 680000, 710000, 740000, 770000, 800000, 830000, 860000, 890000, 920000,
    950000, 980000, 1010000, 1040000, 1070000, 1100000, 1130000, 1160000, 1190000, 1220000
];
