export type Stage = 'egg' | 'chick' | 'juvenile' | 'adult' | 'departed';
export type Sex = 'male' | 'female';
export type FoodType = 'insect' | 'fish' | 'berry' | 'seed' | 'pellet';
export type MusicType = 'nature' | 'classic' | 'jazz' | 'rock';
export type BirdGroup = 'wild_small' | 'wild_water' | 'pet_parrot' | 'pet_finch';
export type EggPattern = 'plain' | 'speckled' | 'blue' | 'cream';

export interface BirdPalette {
  body: string;
  belly: string;
  wing: string;
  head: string;
  beak: string;
  accent: string;
}

export interface BirdSpecies {
  id: string;
  name: string;
  stage: 'juvenile' | 'adult';
  group: BirdGroup;
  silhouette: 'small' | 'water' | 'raptor' | 'parrot' | 'finch';
  malePalette: BirdPalette;
  femalePalette: BirdPalette;
  description: string;
}

export interface CareStats {
  wildness: number;
  affection: number;
  foodCounts: Record<FoodType, number>;
  musicCounts: Record<MusicType, number>;
  nightCareCount: number;
  petCount: number;
}

export interface LineageEntry {
  generation: number;
  name: string;
  speciesId: string;
  speciesName: string;
  sex: Sex;
  partnerName?: string;
  timestamp: number;
}

export interface GameState {
  generation: number;
  stage: Stage;
  speciesId: string | null;
  name: string;
  sex: Sex;
  eggPattern: EggPattern;
  hunger: number;
  mood: number;
  cleanliness: number;
  stageElapsedMs: number;
  zeroStatusMs: number;
  lastUpdatedAt: number;
  care: CareStats;
  dex: Record<string, { male: boolean; female: boolean }>;
  lineage: LineageEntry[];
  needsNaming: boolean;
}
