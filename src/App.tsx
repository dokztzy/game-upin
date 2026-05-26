import React, { useState, useEffect } from 'react';
import { CardCharacter, SkillUpgrade, MatchStats } from './types';
import LobbyUI from './components/LobbyUI';
import PlayTable4D from './components/PlayTable4D';
import { sound } from './components/SoundManager';
import { 
  Trophy, 
  Coins, 
  ArrowRight, 
  AlertCircle,
  Activity,
  Sparkles,
  Award
} from 'lucide-react';

const INITIAL_CHARACTERS: CardCharacter[] = [
  {
    id: 'neo',
    name: 'Neo Voyager',
    codename: 'NEO',
    price: 0,
    unlocked: true,
    color: '#ec4899', // Pink
    avatarSymbol: '⚛️',
    abilityName: 'Void Peek',
    abilityDesc: 'Intip secara rahasia kartu teratas yang menanti di puncak tumpukan draw deck sebelum melakukan fasa pengambilan.',
    abilityCooldown: 1,
    speedMultiplier: 1.2
  },
  {
    id: 'chronos',
    name: 'Time Weaver',
    codename: 'TIME',
    price: 150,
    unlocked: false,
    color: '#06b6d4', // Cyan
    avatarSymbol: '⏳',
    abilityName: 'Time Loop',
    abilityDesc: 'Twist garis waktu tumpukan kartu ampas untuk menarik/memulihkan kartu discard kedua atau ketiga terdalam.',
    abilityCooldown: 1,
    speedMultiplier: 1.0
  },
  {
    id: 'nexus',
    name: 'Matrix Oracle',
    codename: 'NODE',
    price: 300,
    unlocked: false,
    color: '#a3e635', // Lime
    avatarSymbol: '📡',
    abilityName: 'Matrix Hack',
    abilityDesc: 'Meretas program tumpukan kartu guna menukarkan kartu sampah di tangan langsung dengan card draw acak.',
    abilityCooldown: 1,
    speedMultiplier: 1.1
  },
  {
    id: 'vortex',
    name: 'Quantum Void',
    codename: 'VOID',
    price: 600,
    unlocked: false,
    color: '#eab308', // Yellow
    avatarSymbol: '🌀',
    abilityName: 'Space Snatch',
    abilityDesc: 'Menciptakan gaya gravitasi magnetis guna mencuri paksa 1 kartu acak langsung dari tangan BOT musuh terkuat.',
    abilityCooldown: 1,
    speedMultiplier: 1.3
  }
];

const INITIAL_UPGRADES: SkillUpgrade[] = [
  {
    id: 'portalHook',
    name: 'Precision Portal Hook',
    description: 'Secara taktis melancarkan tumpukan deck dengan kompresi visual sehingga mempercepat laju rotasi deal kartu sebesar 25%.',
    price: 80,
    level: 0,
    maxLevel: 5,
    multiplier: 0.25
  },
  {
    id: 'shieldOptimizer',
    name: 'Cyber Shield Optimizer',
    description: 'Mikrokontroler tameng pertahanan yang otomatis mengurangi hasil sisa kalkulasi nilai kelipatan kartu di akhir ronde sebesar -10 XP.',
    price: 120,
    level: 0,
    maxLevel: 5,
    multiplier: 10
  },
  {
    id: 'deckSizer',
    name: 'Quantum Deck Sizer',
    description: 'Sensor magnetis deck yang meningkatkan peluang terdistribusinya kartu Glow khusus dengan aura visual +15% lebih melimpah.',
    price: 250,
    level: 0,
    maxLevel: 1,
    multiplier: 1.15
  }
];

export default function App() {
  const [points, setPoints] = useState<number>(400); // Starter balance budget
  const [characters, setCharacters] = useState<CardCharacter[]>(INITIAL_CHARACTERS);
  const [activeCharacterId, setActiveCharacterId] = useState<string>('neo');
  const [skillUpgrades, setSkillUpgrades] = useState<SkillUpgrade[]>(INITIAL_UPGRADES);
  
  // App routing screens: 'lobby', 'match', 'result'
  const [currentScreen, setCurrentScreen] = useState<'lobby' | 'match' | 'result'>('lobby');
  const [lastMatchStats, setLastMatchStats] = useState<MatchStats | null>(null);

  // Load Saved Game State from localStore on mount
  useEffect(() => {
    try {
      const savedSave = localStorage.getItem('remi_4d_interactive_save_state');
      if (savedSave) {
        const parsed = JSON.parse(savedSave);
        if (typeof parsed.points === 'number') {
          setPoints(parsed.points);
        }
        if (Array.isArray(parsed.unlockedCharacterIds)) {
          setCharacters((prev) =>
            prev.map((c) => ({
              ...c,
              unlocked: parsed.unlockedCharacterIds.includes(c.id) || c.id === 'neo',
            }))
          );
        }
        if (parsed.activeCharacterId) {
          setActiveCharacterId(parsed.activeCharacterId);
        }
      }
    } catch (e) {
      console.error('Failed to restore offline save state.', e);
    }
  }, []);

  const saveToLocalStorage = (
    currentPoints: number,
    charArray: CardCharacter[],
    activeId: string
  ) => {
    try {
      const saveState = {
        points: currentPoints,
        unlockedCharacterIds: charArray.filter((c) => c.unlocked).map((c) => c.id),
        activeCharacterId: activeId,
      };
      localStorage.setItem('remi_4d_interactive_save_state', JSON.stringify(saveState));
    } catch (e) {
      console.error('Failed storing game records.', e);
    }
  };

  const activeCharacter = characters.find((c) => c.id === activeCharacterId) || characters[0];

  const handleSelectCharacter = (id: string) => {
    setActiveCharacterId(id);
    saveToLocalStorage(points, characters, id);
  };

  const handleUnlockCharacter = (id: string, price: number) => {
    if (points >= price) {
      const nextPoints = points - price;
      const nextChars = characters.map((c) => (c.id === id ? { ...c, unlocked: true } : c));
      setPoints(nextPoints);
      setCharacters(nextChars);
      saveToLocalStorage(nextPoints, nextChars, activeCharacterId);
    }
  };

  const handleUpgradeSkill = (id: string, price: number) => {
    if (points >= price) {
      const nextPoints = points - price;
      const nextUpgrades = skillUpgrades.map((skill) => {
        if (skill.id === id) {
          return { ...skill, level: skill.level + 1 };
        }
        return skill;
      });
      setPoints(nextPoints);
      setSkillUpgrades(nextUpgrades);
      
      // Update persistent storage
      const saveState = {
        points: nextPoints,
        unlockedCharacterIds: characters.filter((c) => c.unlocked).map((c) => c.id),
        activeCharacterId,
      };
      localStorage.setItem('remi_4d_interactive_save_state', JSON.stringify(saveState));
    }
  };

  const handleStartMatch = () => {
    setCurrentScreen('match');
  };

  const handleMatchFinished = (stats: MatchStats) => {
    setLastMatchStats(stats);
    const nextPoints = points + stats.pointsEarned;
    setPoints(nextPoints);
    setCurrentScreen('result');

    // Save
    saveToLocalStorage(nextPoints, characters, activeCharacterId);
  };

  const handleReturnToLobby = () => {
    sound.playHoverChime();
    setCurrentScreen('lobby');
  };

  return (
    <div className="w-full min-h-screen bg-black text-white relative">
      
      {/* SECTIONS: MAIN GAME LOBBY */}
      {currentScreen === 'lobby' && (
        <LobbyUI
          points={points}
          characters={characters}
          activeCharacter={activeCharacter}
          skillUpgrades={skillUpgrades}
          onSelectCharacter={handleSelectCharacter}
          onUnlockCharacter={handleUnlockCharacter}
          onUpgradeSkill={handleUpgradeSkill}
          onStartMatch={handleStartMatch}
        />
      )}

      {/* SECTIONS: ACTIVE 4D INTERACTIVE MATCH */}
      {currentScreen === 'match' && (
        <PlayTable4D
          activeCharacter={activeCharacter}
          points={points}
          onGameOver={handleMatchFinished}
          onExit={() => setCurrentScreen('lobby')}
        />
      )}

      {/* SECTIONS: DETAILED AWARD REWARDING MATCH RESULT SCREEN */}
      {currentScreen === 'result' && lastMatchStats && (
        <div className="w-full min-h-screen flex items-center justify-center p-4 bg-black animate-fade-in relative overflow-hidden">
          
          {/* Neon decorative grid elements */}
          <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none z-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[140px] sm:text-[240px] font-black italic tracking-tighter text-lime-400 uppercase select-none">
              DECKS OVER
            </div>
          </div>

          <div className="w-full max-w-xl bg-zinc-950/90 border border-zinc-900 rounded-2xl p-6 sm:p-8 text-center shadow-2xl relative z-10">
            <Trophy className="w-16 h-16 text-lime-400 mx-auto mb-4 animate-bounce" />

            <h1 className="text-4xl font-black italic uppercase tracking-tighter text-white mb-2 leading-none">
              {lastMatchStats.playerRank === 1 ? '🥇 VICTORY ACHIEVED!' : 'MATCH CONCLUDED'}
            </h1>
            
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-black mb-6">
              Official Match Chrono Metrics & Awards
            </p>

            {/* SCORE TIMELINE BOARD */}
            <div className="grid grid-cols-2 justify-center items-center gap-4 mb-6 bg-zinc-900 p-5 border border-zinc-850">
              <div className="text-center border-r border-zinc-800">
                <span className="text-[10px] uppercase font-black text-zinc-500 block mb-1 tracking-wider">YOUR FINAL VAL</span>
                <span className="text-4xl font-black italic text-lime-400">{lastMatchStats.playerScore} <span className="text-xs text-white not-italic font-medium">PTS</span></span>
              </div>
              <div className="text-center">
                <span className="text-[10px] uppercase font-black text-zinc-500 block mb-1 tracking-wider">WINNER AGENT</span>
                <span className="text-sm font-black uppercase italic text-zinc-100 truncate block">{lastMatchStats.winnerName}</span>
              </div>
            </div>

            {/* STATS MATRIX LIST */}
            <div className="space-y-3.5 text-xs text-zinc-400 font-bold uppercase tracking-wider mb-8">
              
              <div className="p-4 bg-zinc-900 border border-zinc-850 flex justify-between items-center">
                <span className="text-zinc-500 font-bold tracking-widest text-[9px]">
                  YOUR BOARD STANDING
                </span>
                <span className={`font-black text-xs px-2.5 py-0.5 ${
                  lastMatchStats.playerRank === 1 
                    ? 'bg-lime-400 text-black' 
                    : 'bg-zinc-800 text-zinc-400'
                }`}>
                  RANK {lastMatchStats.playerRank} OUT OF 4
                </span>
              </div>

              <div className="p-4 bg-zinc-950 border border-zinc-900 flex justify-between items-center">
                <span className="text-zinc-500 font-bold tracking-widest text-[9px]">
                  DECLARED REMI MELDS
                </span>
                <span className="text-white font-black italic">
                  +{lastMatchStats.meldedSetsNum} Melds Formed
                </span>
              </div>

              <div className="p-4 bg-zinc-950 border border-zinc-900 flex justify-between items-center">
                <span className="text-zinc-500 font-bold tracking-widest text-[9px]">
                  ANOMALY PASSIVES SPENT
                </span>
                <span className="text-zinc-300 font-black italic">
                  {lastMatchStats.abilitiesUsed} TIMES ACTIVATED
                </span>
              </div>

              <div className="p-5 bg-lime-400 text-black flex justify-between items-center skew-x-[-4deg] shadow-lg shadow-lime-450/10">
                <span className="font-black flex items-center gap-2 tracking-widest text-xs skew-x-[4deg]">
                  <Coins className="w-5 h-5 animate-pulse" />
                  TOTAL REWARDS POIN
                </span>
                <span className="font-black text-2xl italic tracking-tighter skew-x-[4deg]">
                  +{lastMatchStats.pointsEarned} PTS
                </span>
              </div>

            </div>

            {/* EXIT CUE */}
            <button
              id="btn_result_return_to_lobby"
              onClick={handleReturnToLobby}
              className="w-full py-4 bg-white text-black font-black text-base uppercase tracking-widest hover:bg-lime-400 hover:text-black hover:scale-[1.01] transition-all cursor-pointer flex items-center justify-center gap-2 shadow"
            >
              Back to Club House Lobby
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
