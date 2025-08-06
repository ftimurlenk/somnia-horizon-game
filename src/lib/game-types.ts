
export type BossAbility = "bullet_hell" | "charge" | "spawn_minions" | "teleport_rage";

export interface Vector {
  x: number;
  y: number;
}

export interface GameObject {
  id: number;
  position: Vector;
  radius: number;
}

export interface Player extends GameObject, PlayerStats {
  velocity: Vector;
  health: number;
  lastShotTime: number;
  level: number;
  exp: number;
  expToNextLevel: number;
}

export interface Enemy extends GameObject {
  velocity: Vector;
  health: number;
  maxHealth: number;
  damage: number;
  speed: number;
  imageUrl: string;
  value: number; // exp value
  isBoss: false;
  isFrozen: boolean;
  frozenUntil: number;
  isPoisoned: boolean;
  poisonedUntil: number;
  poisonDamage: number;
  lastPoisonTick: number;
  showHealthBar: boolean;
  canShoot: boolean;
  lastShotTime: number;
}

export interface Boss extends GameObject {
  velocity: Vector;
  health: number;
  maxHealth: number;
  damage: number;
  speed: number;
  imageUrl: string;
  value: number; // exp value
  isBoss: true;
  lastAbilityTime1: number;
  ability1: BossAbility;
  abilityCooldown1: number;
  lastAbilityTime2: number;
  ability2: BossAbility;
  abilityCooldown2: number;
  abilityState: {
      isCharging?: boolean;
      chargeTarget?: Vector;
      chargeEndTime?: number;
  };
  spawnTime: number;
  isEnraged: boolean;
}

export interface ExperienceOrb extends GameObject {
    value: number;
    velocity: Vector;
    isAttracted: boolean;
}

export interface Projectile extends GameObject {
  velocity: Vector;
  damage: number;
  from: "player" | "enemy";
  pierce: number;
}

export interface SpinningBladeObject {
    id: number;
    angle: number;
    radius: number;
    hitCooldowns: Map<number, number>; // key: enemyId, value: timestamp of last hit
}

export interface LightningChainEffect {
    id: number;
    points: Vector[];
    duration: number; // ms
}

export interface PlayerStats {
  maxHealth: number;
  speed: number;
  damage: number;
  fireRate: number;
  projectileRadius: number;
  critChance: number;
  critDamage: number;
  armor: number;
  healthRegen: number;
  pickupRange: number;
  projectilePierce: number;
  multishot: number;
  
  toxicLevel: number;
  toxicDamage: number;
  
  novaLevel: number;
  novaDamage: number;
  novaRadius: number;

  evadeChance: number;
  xpGainMultiplier: number;
  rerollCharges: number;
  
  spinningBladesLevel: number;
  spinningBladesCount: number;
  spinningBladesDamage: number;
  spinningBladesSpeed: number;
  spinningBladesDistance: number;

  chainLightningLevel: number;
  chainLightningDamage: number;
  chainLightningBounces: number;

  upgradeLevels: { [key: string]: number };
}

export interface Upgrade {
  id: string;
  title: string;
  description: string;
  maxLevel: number;
  apply: (stats: PlayerStats, level: number) => Partial<PlayerStats>;
  icon: React.ComponentType<{ className?: string }>;
}
