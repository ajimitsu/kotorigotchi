import birdsData from '../data/birds.json';
import { BirdGroup, BirdSpecies, CareStats, EggPattern, FoodType, GameState, MusicType } from '../types/game';

export const BIRDS = birdsData as BirdSpecies[];

export const STAGE_DURATIONS_MS = {
  egg: 15 * 60 * 1000,          // 15分
  chick: 24 * 60 * 60 * 1000,   // 24時間
  juvenile: 48 * 60 * 60 * 1000 // 48時間
};

export const PARTNER_UNLOCK_MS = 24 * 60 * 60 * 1000;
export const WARNING_ZERO_MS = 24 * 60 * 60 * 1000;
export const DEPART_ZERO_MS = 36 * 60 * 60 * 1000;

export function createEmptyCare(): CareStats {
  return {
    wildness: 0,
    affection: 0,
    foodCounts: { insect: 0, fish: 0, berry: 0, seed: 0, pellet: 0 },
    musicCounts: { nature: 0, classic: 0, jazz: 0, rock: 0 },
    nightCareCount: 0,
    petCount: 0
  };
}

export function createInitialGameState(
  generation = 1,
  inheritedCare?: CareStats,
  eggPattern: EggPattern = 'plain',
  dex: Record<string, { male: boolean; female: boolean }> = {},
  lineage: GameState['lineage'] = []
): GameState {
  return {
    generation,
    stage: 'egg',
    speciesId: null,
    name: '',
    sex: Math.random() < 0.5 ? 'male' : 'female',
    eggPattern,
    hunger: 85,
    mood: 85,
    cleanliness: 95,
    stageElapsedMs: 0,
    zeroStatusMs: 0,
    lastUpdatedAt: Date.now(),
    care: inheritedCare ?? createEmptyCare(),
    dex,
    lineage,
    needsNaming: false
  };
}

export function createInheritedCare(parentCare: CareStats): CareStats {
  const factor = 0.25;
  return {
    wildness: Math.round(parentCare.wildness * factor),
    affection: Math.round(parentCare.affection * factor),
    foodCounts: {
      insect: Math.round(parentCare.foodCounts.insect * factor),
      fish: Math.round(parentCare.foodCounts.fish * factor),
      berry: Math.round(parentCare.foodCounts.berry * factor),
      seed: Math.round(parentCare.foodCounts.seed * factor),
      pellet: Math.round(parentCare.foodCounts.pellet * factor),
    },
    musicCounts: {
      nature: Math.round(parentCare.musicCounts.nature * factor),
      classic: Math.round(parentCare.musicCounts.classic * factor),
      jazz: Math.round(parentCare.musicCounts.jazz * factor),
      rock: Math.round(parentCare.musicCounts.rock * factor),
    },
    nightCareCount: Math.round(parentCare.nightCareCount * factor),
    petCount: Math.round(parentCare.petCount * factor),
  };
}

export function getEggPatternForGroup(group?: BirdGroup): EggPattern {
  switch (group) {
    case 'wild_small': return 'speckled';
    case 'wild_water': return 'blue';
    case 'pet_parrot': return 'cream';
    case 'pet_finch': return 'plain';
    default: return 'plain';
  }
}

export function getSpeciesById(id: string | null): BirdSpecies | undefined {
  if (!id) return undefined;
  return BIRDS.find(b => b.id === id);
}

function getDominantFood(counts: Record<FoodType, number>): FoodType {
  const entries = Object.entries(counts) as [FoodType, number][];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

function getDominantMusic(counts: Record<MusicType, number>): MusicType {
  const entries = Object.entries(counts) as [MusicType, number][];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export function determineJuvenileSpecies(care: CareStats): string {
  const isWild = care.wildness >= care.affection;
  if (isWild) {
    if (care.foodCounts.fish >= 2 || care.nightCareCount >= 2) {
      return 'juv_wild_water';
    }
    return 'juv_wild_small';
  } else {
    const musicTotal = care.musicCounts.jazz + care.musicCounts.rock + care.musicCounts.classic;
    if (care.foodCounts.pellet >= care.foodCounts.seed || musicTotal >= 3) {
      return 'juv_pet_parrot';
    }
    return 'juv_pet_finch';
  }
}

export function determineAdultSpecies(juvenileId: string | null, care: CareStats, cleanliness: number): string {
  const domFood = getDominantFood(care.foodCounts);
  const domMusic = getDominantMusic(care.musicCounts);

  if (juvenileId === 'juv_wild_small') {
    if (care.affection >= 4 && care.petCount >= 3) return 'shimaenaga';
    if (domMusic === 'nature' || domMusic === 'classic') {
      if (care.musicCounts.nature + care.musicCounts.classic >= 2) return 'uguisu';
    }
    if (domFood === 'berry' && care.foodCounts.berry >= 2) return 'mejiro';
    return 'suzume';
  }

  if (juvenileId === 'juv_wild_water') {
    if (care.nightCareCount >= 2) return 'ezofukurou';
    if (care.wildness >= 7 && care.foodCounts.fish >= 2) return 'oowashi';
    if (domFood === 'fish' && cleanliness >= 70) return 'kawasemi';
    return 'magamo';
  }

  if (juvenileId === 'juv_pet_parrot') {
    if (domMusic === 'rock' && care.musicCounts.rock >= 2) return 'kibatan';
    if ((domMusic === 'jazz' || domMusic === 'classic') && (care.musicCounts.jazz + care.musicCounts.classic >= 2)) {
      return 'okame_inko';
    }
    if (care.petCount >= 4 && care.affection >= 5) return 'kozakura_inko';
    return 'sekisei_inko';
  }

  if (domMusic === 'classic' && care.musicCounts.classic >= 2) return 'kanaria';
  if (domMusic === 'jazz' && care.musicCounts.jazz >= 2) return 'kinkacho';
  if (care.affection >= 5) return 'buncho';
  return 'jushimatsu';
}

export function advanceGameTime(state: GameState, deltaMs: number, isNight: boolean): GameState {
  if (deltaMs <= 0 || state.stage === 'departed' || state.needsNaming) {
    return { ...state, lastUpdatedAt: Date.now() };
  }

  const next: GameState = {
    ...state,
    stageElapsedMs: state.stageElapsedMs + deltaMs,
    lastUpdatedAt: Date.now(),
    dex: { ...state.dex }
  };

  if (next.stage === 'egg') {
    if (next.stageElapsedMs >= STAGE_DURATIONS_MS.egg) {
      next.stage = 'chick';
      next.stageElapsedMs = 0;
      next.needsNaming = true;
    }
    return next;
  }

  const hours = deltaMs / (60 * 60 * 1000);
  const decayFactor = isNight ? 0.2 : 1.0;

  next.hunger = Math.max(0, next.hunger - hours * 6.5 * decayFactor);
  next.mood = Math.max(0, next.mood - hours * 5.0 * decayFactor);
  next.cleanliness = Math.max(0, next.cleanliness - hours * 4.5 * decayFactor);

  if (next.hunger <= 0 || next.mood <= 0 || next.cleanliness <= 0) {
    next.zeroStatusMs += deltaMs;
    if (next.zeroStatusMs >= DEPART_ZERO_MS) {
      next.stage = 'departed';
      return next;
    }
  } else {
    next.zeroStatusMs = 0;
  }

  if (next.stage === 'chick' && next.stageElapsedMs >= STAGE_DURATIONS_MS.chick) {
    next.stage = 'juvenile';
    next.stageElapsedMs = 0;
    next.speciesId = determineJuvenileSpecies(next.care);
  } else if (next.stage === 'juvenile' && next.stageElapsedMs >= STAGE_DURATIONS_MS.juvenile) {
    next.stage = 'adult';
    next.stageElapsedMs = 0;
    const adultId = determineAdultSpecies(next.speciesId, next.care, next.cleanliness);
    next.speciesId = adultId;
    const prev = next.dex[adultId] ?? { male: false, female: false };
    next.dex[adultId] = {
      ...prev,
      [next.sex]: true
    };
  }

  return next;
}
