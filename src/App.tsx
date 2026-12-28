import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  Download,
  GitBranch,
  Heart,
  Home,
  Moon,
  Music,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  Upload,
  Utensils,
  Wind,
  X
} from 'lucide-react';
import { BirdSvg } from './components/BirdSvg';
import { FoodType, GameState, MusicType } from './types/game';
import {
  advanceGameTime,
  BIRDS,
  createInheritedCare,
  createInitialGameState,
  getEggPatternForGroup,
  getSpeciesById,
  PARTNER_UNLOCK_MS,
  STAGE_DURATIONS_MS,
  WARNING_ZERO_MS
} from './utils/evolution';

const STORAGE_KEY = 'kotorigotchi_save_v1';

const FOOD_OPTIONS: { id: FoodType; label: string }[] = [
  { id: 'insect', label: '虫' },
  { id: 'fish', label: '魚' },
  { id: 'berry', label: '木の実' },
  { id: 'seed', label: 'シード' },
  { id: 'pellet', label: 'ペレット' }
];

const MUSIC_OPTIONS: { id: MusicType; label: string }[] = [
  { id: 'nature', label: '自然音' },
  { id: 'classic', label: 'クラシック' },
  { id: 'jazz', label: 'ジャズ' },
  { id: 'rock', label: 'ロック' }
];

const PARTNER_NAMES = ['ソラ', 'ハル', 'ピーちゃん', 'モモ', 'ルリ', 'カイ', 'ユキ', 'レン'];

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameState;
      const now = Date.now();
      const delta = Math.max(0, now - (parsed.lastUpdatedAt || now));
      const hour = new Date().getHours();
      const isNight = hour >= 22 || hour < 7;
      return advanceGameTime(parsed, delta, isNight);
    }
  } catch {
    // ignore corrupted save
  }
  return createInitialGameState();
}

export default function App() {
  const [game, setGame] = useState<GameState>(loadState);
  const [tab, setTab] = useState<'main' | 'dex' | 'lineage'>('main');
  const [menu, setMenu] = useState<'none' | 'food' | 'music' | 'fly'>('none');
  const [overlay, setOverlay] = useState<'none' | 'debug' | 'settings'>('none');
  const [dancingMusic, setDancingMusic] = useState<MusicType | null>(null);
  const [message, setMessage] = useState<string>('拾った卵を温めています…');
  const [nameInput, setNameInput] = useState<string>('');
  const [speed60x, setSpeed60x] = useState<boolean>(false);
  const [forceNight, setForceNight] = useState<boolean | null>(null);

  const isNight = forceNight !== null ? forceNight : (new Date().getHours() >= 22 || new Date().getHours() < 7);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  }, [game]);

  useEffect(() => {
    const timer = setInterval(() => {
      const stepMs = speed60x ? 60 * 1000 : 1000;
      setGame(prev => advanceGameTime(prev, stepMs, isNight));
    }, 1000);
    return () => clearInterval(timer);
  }, [speed60x, isNight]);

  const currentSpecies = getSpeciesById(game.speciesId);
  const isWarning = game.zeroStatusMs >= WARNING_ZERO_MS && game.stage !== 'departed';
  const canFindPartner = game.stage === 'adult' && game.stageElapsedMs >= PARTNER_UNLOCK_MS;

  const handleConfirmName = () => {
    const finalName = nameInput.trim() || 'ピヨ';
    setGame(prev => ({ ...prev, name: finalName, needsNaming: false }));
    setNameInput('');
    setMessage(`${finalName}（${game.sex === 'male' ? 'オス' : 'メス'}）が誕生した！`);
  };

  const handleFeed = (food: FoodType) => {
    setGame(prev => ({
      ...prev,
      hunger: Math.min(100, prev.hunger + 25),
      zeroStatusMs: 0,
      care: {
        ...prev.care,
        foodCounts: { ...prev.care.foodCounts, [food]: prev.care.foodCounts[food] + 1 },
        nightCareCount: isNight ? prev.care.nightCareCount + 1 : prev.care.nightCareCount
      }
    }));
    const label = FOOD_OPTIONS.find(f => f.id === food)?.label;
    setMessage(`${label}を美味しそうに食べた！`);
    setMenu('none');
  };

  const handleMusic = (music: MusicType) => {
    setDancingMusic(music);
    setTimeout(() => setDancingMusic(null), 4000);
    setGame(prev => ({
      ...prev,
      mood: Math.min(100, prev.mood + 22),
      zeroStatusMs: 0,
      care: {
        ...prev.care,
        musicCounts: { ...prev.care.musicCounts, [music]: prev.care.musicCounts[music] + 1 },
        nightCareCount: isNight ? prev.care.nightCareCount + 1 : prev.care.nightCareCount
      }
    }));
    const label = MUSIC_OPTIONS.find(m => m.id === music)?.label;
    setMessage(`${label}に合わせてリズムよく踊っている！`);
    setMenu('none');
  };

  const handleFly = (where: 'indoor' | 'outdoor') => {
    setGame(prev => ({
      ...prev,
      mood: Math.min(100, prev.mood + 18),
      hunger: Math.max(0, prev.hunger - 6),
      zeroStatusMs: 0,
      care: {
        ...prev.care,
        affection: where === 'indoor' ? prev.care.affection + 2 : prev.care.affection,
        wildness: where === 'outdoor' ? prev.care.wildness + 2 : prev.care.wildness,
        nightCareCount: isNight ? prev.care.nightCareCount + 1 : prev.care.nightCareCount
      }
    }));
    setMessage(where === 'indoor' ? '部屋の中を嬉しそうに飛び回った！' : '外の風を感じて力強く羽ばたいた！');
    setMenu('none');
  };

  const handleClean = () => {
    setGame(prev => ({
      ...prev,
      cleanliness: 100,
      zeroStatusMs: 0
    }));
    setMessage('ケージをピカピカに掃除した！');
    setMenu('none');
  };

  const handlePet = () => {
    if (game.stage === 'egg') {
      setMessage('卵がほんのり温かい…');
      return;
    }
    if (game.stage === 'departed') return;
    setGame(prev => ({
      ...prev,
      mood: Math.min(100, prev.mood + 10),
      care: {
        ...prev.care,
        affection: prev.care.affection + 1,
        petCount: prev.care.petCount + 1
      }
    }));
    setMessage(`${game.name || 'ヒナ'}は気持ちよさそうに目を細めた！`);
  };

  const handleFindPartner = () => {
    if (!currentSpecies) return;
    const partnerName = PARTNER_NAMES[Math.floor(Math.random() * PARTNER_NAMES.length)];
    const newEntry = {
      generation: game.generation,
      name: game.name,
      speciesId: currentSpecies.id,
      speciesName: currentSpecies.name,
      sex: game.sex,
      partnerName,
      timestamp: Date.now()
    };
    const inherited = createInheritedCare(game.care);
    const pattern = getEggPatternForGroup(currentSpecies.group);
    setGame(createInitialGameState(game.generation + 1, inherited, pattern, game.dex, [newEntry, ...game.lineage]));
    setMessage(`${partnerName}と出会い、新しい卵（第${game.generation + 1}世代）が産まれた！`);
  };

  const handleNewWildEgg = () => {
    setGame(prev => createInitialGameState(1, undefined, 'plain', prev.dex, prev.lineage));
    setMessage('外で新しい卵を拾ってきた！');
    setOverlay('none');
    setMenu('none');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(game, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kotorigotchi-save-gen${game.generation}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setOverlay('none');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameState;
        setGame(parsed);
        setMessage('セーブデータを読み込みました！');
        setOverlay('none');
      } catch {
        setMessage('セーブデータの読み込みに失敗しました。');
      }
    };
    reader.readAsText(file);
  };

  const skipTime = (ms: number) => {
    setGame(prev => advanceGameTime(prev, ms, isNight));
  };

  const adults = BIRDS.filter(b => b.stage === 'adult');
  const stageLabel: Record<GameState['stage'], string> = {
    egg: '卵',
    chick: 'ヒナ',
    juvenile: '若鳥',
    adult: '成鳥',
    departed: '旅立ち'
  };

  const nextStageDuration =
    game.stage === 'egg' ? STAGE_DURATIONS_MS.egg :
    game.stage === 'chick' ? STAGE_DURATIONS_MS.chick :
    game.stage === 'juvenile' ? STAGE_DURATIONS_MS.juvenile :
    PARTNER_UNLOCK_MS;

  const progressPct = Math.min(100, Math.round((game.stageElapsedMs / nextStageDuration) * 100));

  return (
    <div className="h-[100dvh] w-full bg-slate-900 flex items-center justify-center sm:p-3 overflow-hidden">
      <div className="relative w-full max-w-md h-full sm:h-[min(780px,96dvh)] bg-white sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Compact Header */}
        <header className="shrink-0 bg-emerald-600 text-white px-3.5 py-2.5 flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <h1 className="font-bold text-base leading-none">ことりごっち</h1>
              <span className="text-[10px] text-emerald-100">第{game.generation}世代</span>
            </div>
            <p className="text-[11px] text-emerald-50 truncate mt-0.5">
              {stageLabel[game.stage]}
              {game.stage !== 'egg' && game.stage !== 'departed' && (
                <> ・ {game.name || 'ななし'} ({game.sex === 'male' ? '♂' : '♀'})</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setOverlay(overlay === 'debug' ? 'none' : 'debug')}
              className={`p-2 rounded-xl transition-colors ${overlay === 'debug' ? 'bg-amber-400 text-amber-950' : 'bg-emerald-700 hover:bg-emerald-800 text-white'}`}
              aria-label="時間デバッグ"
            >
              <Clock className="w-4 h-4" />
            </button>
            <button
              onClick={() => setOverlay(overlay === 'settings' ? 'none' : 'settings')}
              className={`p-2 rounded-xl transition-colors ${overlay === 'settings' ? 'bg-white text-emerald-700' : 'bg-emerald-700 hover:bg-emerald-800 text-white'}`}
              aria-label="設定"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Top Tabs */}
        <nav className="shrink-0 grid grid-cols-3 border-b bg-slate-50 text-xs font-semibold">
          <button
            onClick={() => { setTab('main'); setOverlay('none'); }}
            className={`py-2 flex items-center justify-center gap-1 ${tab === 'main' ? 'text-emerald-700 border-b-2 border-emerald-600 bg-white' : 'text-slate-500'}`}
          >
            <Home className="w-3.5 h-3.5" /> お世話
          </button>
          <button
            onClick={() => { setTab('dex'); setOverlay('none'); }}
            className={`py-2 flex items-center justify-center gap-1 ${tab === 'dex' ? 'text-emerald-700 border-b-2 border-emerald-600 bg-white' : 'text-slate-500'}`}
          >
            <BookOpen className="w-3.5 h-3.5" /> 鳥図鑑
          </button>
          <button
            onClick={() => { setTab('lineage'); setOverlay('none'); }}
            className={`py-2 flex items-center justify-center gap-1 ${tab === 'lineage' ? 'text-emerald-700 border-b-2 border-emerald-600 bg-white' : 'text-slate-500'}`}
          >
            <GitBranch className="w-3.5 h-3.5" /> 家系図
          </button>
        </nav>

        {/* Floating Debug Overlay */}
        {overlay === 'debug' && (
          <div className="absolute top-[52px] left-3 right-3 z-30 bg-amber-50/95 backdrop-blur border border-amber-300 rounded-2xl shadow-lg p-3 text-xs space-y-2">
            <div className="flex items-center justify-between font-bold text-amber-900">
              <span>デバッグ時間操作</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSpeed60x(v => !v)}
                  className={`px-2 py-0.5 rounded-lg ${speed60x ? 'bg-amber-600 text-white' : 'bg-amber-200 text-amber-900'}`}
                >
                  60倍速: {speed60x ? 'ON' : 'OFF'}
                </button>
                <button onClick={() => setOverlay('none')} className="p-0.5 text-amber-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => skipTime(15 * 60 * 1000)} className="px-2.5 py-1 bg-white border border-amber-200 rounded-lg">+15分</button>
              <button onClick={() => skipTime(12 * 60 * 60 * 1000)} className="px-2.5 py-1 bg-white border border-amber-200 rounded-lg">+12時間</button>
              <button onClick={() => skipTime(24 * 60 * 60 * 1000)} className="px-2.5 py-1 bg-white border border-amber-200 rounded-lg">+24時間</button>
              <button
                onClick={() => setForceNight(prev => prev === null ? true : prev === true ? false : null)}
                className="px-2.5 py-1 bg-white border border-amber-200 rounded-lg flex items-center gap-1"
              >
                {isNight ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                {forceNight === null ? '自動' : forceNight ? '強制:夜' : '強制:昼'}
              </button>
              <button
                onClick={() => setGame(prev => ({ ...prev, hunger: 0, zeroStatusMs: WARNING_ZERO_MS }))}
                className="px-2.5 py-1 bg-rose-100 text-rose-700 border border-rose-200 rounded-lg"
              >
                放置警告テスト
              </button>
            </div>
          </div>
        )}

        {/* Floating Settings Overlay */}
        {overlay === 'settings' && (
          <div className="absolute top-[52px] left-3 right-3 z-30 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl shadow-lg p-3 text-xs space-y-2">
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span>データ管理・設定</span>
              <button onClick={() => setOverlay('none')} className="p-0.5 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleExport}
                className="py-2 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> JSON保存
              </button>
              <label className="py-2 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> JSON読込
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
            </div>
            <button
              onClick={handleNewWildEgg}
              className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-semibold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> 外で新しい卵を拾い直す（血統リセット）
            </button>
          </div>
        )}

        {/* MAIN TAB: 1画面完結（スクロールなし） */}
        {tab === 'main' && (
          <main className="flex-1 min-h-0 flex flex-col p-3 gap-2.5 overflow-hidden">
            {/* Compact Status Bars */}
            {game.stage !== 'egg' && game.stage !== 'departed' && (
              <div className="shrink-0 grid grid-cols-3 gap-1.5 text-[11px]">
                {[
                  { label: '満腹度', value: game.hunger, color: 'bg-orange-400' },
                  { label: 'ごきげん', value: game.mood, color: 'bg-pink-400' },
                  { label: '清潔さ', value: game.cleanliness, color: 'bg-sky-400' }
                ].map(s => (
                  <div key={s.label} className="bg-slate-50 px-2 py-1.5 rounded-xl border border-slate-200">
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-500">{s.label}</span>
                      <span className="font-bold">{Math.round(s.value)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className={`h-full ${s.color} transition-all`} style={{ width: `${s.value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Flex Viewport (空きスペースに自動フィット) */}
            <div
              className={`relative flex-1 min-h-0 rounded-2xl p-3 flex flex-col justify-between border transition-colors ${
                isNight ? 'bg-slate-800 text-white border-slate-700' : 'bg-gradient-to-b from-sky-100 to-emerald-50 border-sky-100'
              }`}
            >
              <div className="shrink-0 flex justify-between items-center text-[11px] opacity-85">
                <span className="font-semibold">{currentSpecies ? currentSpecies.name : stageLabel[game.stage]}</span>
                <span>成長度 {progressPct}%</span>
              </div>

              {/* Bird SVG Container */}
              <div className="flex-1 min-h-0 flex items-center justify-center py-1">
                <BirdSvg
                  stage={game.stage}
                  speciesId={game.speciesId}
                  sex={game.sex}
                  eggPattern={game.eggPattern}
                  dancingMusic={dancingMusic}
                  isWarning={isWarning}
                  onClick={handlePet}
                />
              </div>

              <div className="shrink-0 text-center space-y-1">
                {isWarning && (
                  <p className="text-[11px] text-rose-500 font-bold">
                    窓の外を気にしている…早めにお世話をしよう！
                  </p>
                )}
                <p className={`text-[11px] px-3 py-1 rounded-full inline-block max-w-full truncate ${isNight ? 'bg-slate-700 text-slate-100' : 'bg-white/85 text-slate-700'}`}>
                  {game.stage === 'departed'
                    ? '羽根を1枚残して、広い空へ旅立ってしまった…'
                    : message}
                </p>
              </div>

              {/* Floating Submenu inside Viewport */}
              {menu !== 'none' && (
                <div className="absolute inset-x-2 bottom-2 z-20 bg-white/95 backdrop-blur rounded-xl shadow-lg border border-slate-200 p-2 text-slate-800">
                  <div className="flex justify-between items-center mb-1.5 px-1">
                    <span className="text-[11px] font-bold text-slate-500">
                      {menu === 'food' ? 'あげる餌を選ぶ' : menu === 'music' ? '聴かせる音楽を選ぶ' : '放鳥する場所を選ぶ'}
                    </span>
                    <button onClick={() => setMenu('none')} className="text-slate-400 hover:text-slate-600">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {menu === 'food' && (
                    <div className="flex flex-wrap gap-1.5">
                      {FOOD_OPTIONS.map(f => (
                        <button
                          key={f.id}
                          onClick={() => handleFeed(f.id)}
                          className="flex-1 min-w-[30%] py-1.5 px-2 bg-orange-50 hover:bg-orange-100 text-orange-900 rounded-lg text-xs font-semibold border border-orange-200"
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {menu === 'music' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {MUSIC_OPTIONS.map(m => (
                        <button
                          key={m.id}
                          onClick={() => handleMusic(m.id)}
                          className="py-1.5 px-2 bg-pink-50 hover:bg-pink-100 text-pink-900 rounded-lg text-xs font-semibold border border-pink-200"
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {menu === 'fly' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => handleFly('indoor')}
                        className="py-2 px-2 bg-sky-50 hover:bg-sky-100 text-sky-900 rounded-lg text-xs font-semibold border border-sky-200"
                      >
                        室内（なつきUP）
                      </button>
                      <button
                        onClick={() => handleFly('outdoor')}
                        className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-lg text-xs font-semibold border border-emerald-200"
                      >
                        屋外（野性味UP）
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Controls Area */}
            <div className="shrink-0 space-y-2">
              {game.needsNaming && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-2.5 space-y-2">
                  <p className="text-xs font-bold text-emerald-900">
                    卵が孵化したよ！（性別：{game.sex === 'male' ? 'オス ♂' : 'メス ♀'}）
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={e => setNameInput(e.target.value)}
                      placeholder="名前を入力（例: ピヨ）"
                      className="flex-1 px-2.5 py-1.5 text-xs border rounded-xl bg-white"
                    />
                    <button
                      onClick={handleConfirmName}
                      className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl"
                    >
                      決定
                    </button>
                  </div>
                </div>
              )}

              {game.stage === 'departed' && (
                <button
                  onClick={handleNewWildEgg}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-2xl flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" /> 新しい卵を拾いに行く
                </button>
              )}

              {canFindPartner && (
                <button
                  onClick={handleFindPartner}
                  className="w-full py-2.5 bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 shadow"
                >
                  <Heart className="w-4 h-4" /> パートナーを探して次の卵へ
                </button>
              )}

              {game.stage !== 'egg' && game.stage !== 'departed' && !game.needsNaming && (
                <div className="grid grid-cols-4 gap-1.5 text-[11px] font-semibold">
                  <button
                    onClick={() => setMenu(menu === 'food' ? 'none' : 'food')}
                    className={`py-2.5 rounded-xl border flex flex-col items-center gap-0.5 ${menu === 'food' ? 'bg-orange-50 border-orange-400 text-orange-700' : 'bg-white border-slate-200'}`}
                  >
                    <Utensils className="w-4 h-4" /> 餌
                  </button>
                  <button
                    onClick={() => setMenu(menu === 'music' ? 'none' : 'music')}
                    className={`py-2.5 rounded-xl border flex flex-col items-center gap-0.5 ${menu === 'music' ? 'bg-pink-50 border-pink-400 text-pink-700' : 'bg-white border-slate-200'}`}
                  >
                    <Music className="w-4 h-4" /> 音楽
                  </button>
                  <button
                    onClick={() => setMenu(menu === 'fly' ? 'none' : 'fly')}
                    className={`py-2.5 rounded-xl border flex flex-col items-center gap-0.5 ${menu === 'fly' ? 'bg-sky-50 border-sky-400 text-sky-700' : 'bg-white border-slate-200'}`}
                  >
                    <Wind className="w-4 h-4" /> 放鳥
                  </button>
                  <button
                    onClick={handleClean}
                    className="py-2.5 rounded-xl border border-slate-200 bg-white active:bg-slate-100 flex flex-col items-center gap-0.5"
                  >
                    <Sparkles className="w-4 h-4" /> 掃除
                  </button>
                </div>
              )}

              {game.stage === 'egg' && (
                <p className="text-[11px] text-center text-slate-400 py-1">
                  卵をタップして温めよう（右上の🕒から時間スキップ可）
                </p>
              )}
            </div>
          </main>
        )}

        {/* DEX TAB */}
        {tab === 'dex' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            <p className="text-xs text-slate-500">
              発見済み: <span className="font-bold text-slate-800">{Object.keys(game.dex).length} / {adults.length}</span> 種
            </p>
            <div className="grid grid-cols-2 gap-2">
              {adults.map(bird => {
                const rec = game.dex[bird.id];
                const found = Boolean(rec?.male || rec?.female);
                return (
                  <div key={bird.id} className={`p-2.5 rounded-xl border text-xs ${found ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                    <div className="font-bold flex items-center justify-between">
                      <span>{found ? bird.name : '？？？'}</span>
                      <span className="text-[10px]">
                        {rec?.male ? '♂' : '・'}{rec?.female ? '♀' : '・'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {found ? bird.description : 'まだ出会っていない鳥'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LINEAGE TAB */}
        {tab === 'lineage' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            {game.lineage.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">
                まだ次世代へつないだ記録がありません。<br />成鳥を育ててパートナーを見つけよう！
              </p>
            ) : (
              game.lineage.map((entry, idx) => (
                <div key={idx} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold">
                      第{entry.generation}世代：{entry.name}（{entry.speciesName} {entry.sex === 'male' ? '♂' : '♀'}）
                    </div>
                    <div className="text-slate-500 text-[11px]">パートナー：{entry.partnerName}</div>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(entry.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
