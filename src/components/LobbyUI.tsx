import React, { useState } from 'react';
import { CardCharacter, SkillUpgrade } from '../types';
import { sound } from './SoundManager';
import { 
  Trophy, 
  Check, 
  Lock, 
  Coins, 
  Zap, 
  Info,
  Volume2,
  VolumeX,
  Gamepad2,
  Tv,
  HelpCircle,
  TrendingDown,
  ArrowRight,
  TrendingUp,
  Sparkles
} from 'lucide-react';

interface LobbyUIProps {
  points: number;
  characters: CardCharacter[];
  activeCharacter: CardCharacter;
  skillUpgrades: SkillUpgrade[];
  onSelectCharacter: (id: string) => void;
  onUnlockCharacter: (id: string, price: number) => void;
  onUpgradeSkill: (id: string, price: number) => void;
  onStartMatch: () => void;
}

export default function LobbyUI({
  points,
  characters,
  activeCharacter,
  skillUpgrades,
  onSelectCharacter,
  onUnlockCharacter,
  onUpgradeSkill,
  onStartMatch,
}: LobbyUIProps) {
  const [activeTab, setActiveTab] = useState<'lobby' | 'characters' | 'skills' | 'guide'>('lobby');
  const [isMuted, setIsMuted] = useState(sound.getMute());

  const handleToggleMute = () => {
    const nextVal = !isMuted;
    setIsMuted(nextVal);
    sound.setMute(nextVal);
  };

  const handleSelectCharacter = (char: CardCharacter) => {
    if (char.unlocked) {
      onSelectCharacter(char.id);
      sound.playHoverChime();
    }
  };

  const handleUnlockCharacter = (char: CardCharacter) => {
    if (points >= char.price) {
      onUnlockCharacter(char.id, char.price);
      sound.playVictoryFanfare();
    } else {
      sound.playCardPlace(); // bzz crash sound
    }
  };

  const handleUpgradeSkill = (skill: SkillUpgrade) => {
    if (skill.level < skill.maxLevel && points >= skill.price) {
      onUpgradeSkill(skill.id, skill.price);
      sound.playVictoryFanfare();
    } else {
      sound.playCardPlace();
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto min-h-screen bg-black text-white flex flex-col font-sans p-4 sm:p-6 md:p-8 relative overflow-hidden">
      
      {/* 4D GRID ORBIT BACKDROP */}
      <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] pointer-events-none z-0 bg-[radial-gradient(#84cc16_1px,transparent_1px)] [background-size:16px_16px]" />
      <div className="absolute top-20 left-20 w-80 h-80 bg-lime-400/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyan-400/5 rounded-full blur-[160px] pointer-events-none" />

      {/* HEADER SECTION */}
      <header className="relative z-10 flex flex-col sm:flex-row justify-between items-center bg-zinc-950/70 backdrop-blur border border-zinc-900 rounded-2xl p-5 mb-8 gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="bg-lime-400 text-black px-4 py-1.5 skew-x-[-12deg] font-black text-2xl tracking-tighter shadow-lg shadow-lime-450/10">
            <span className="block skew-x-[12deg]">REMI 4D MULTIVERSE</span>
          </div>
          <div className="h-px w-16 bg-zinc-800 hidden sm:block"></div>
          <div className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold hidden sm:block">Dimension Deck v1.1.0</div>
        </div>

        {/* UTILS & POINT LEDGER */}
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-widest">Available Balance</span>
            <div className="text-2xl font-black italic text-lime-400 flex items-center gap-1.5 leading-none">
              <Coins className="w-5 h-5 text-lime-400 animate-pulse" />
              {points.toLocaleString()} <span className="text-xs text-white not-italic font-medium">PTS</span>
            </div>
          </div>

          <button 
            id="lobby_mute_toggle"
            onClick={handleToggleMute}
            className="p-3 bg-zinc-950 border border-zinc-850 rounded-xl hover:bg-zinc-800 transition cursor-pointer"
            title="Mute / Unmute"
          >
            {isMuted ? <VolumeX size={18} className="text-red-400" /> : <Volume2 size={18} className="text-lime-400" />}
          </button>
        </div>
      </header>

      {/* MENU ROUTING CONTROLLER TAB */}
      <nav className="relative z-10 flex flex-wrap gap-2 mb-8 bg-zinc-950/80 p-1.5 border border-zinc-900 max-w-2xl">
        <button
          id="btn_tab_dashboard"
          onClick={() => { setActiveTab('lobby'); sound.playHoverChime(); }}
          className={`flex-1 py-3 px-4 font-black text-xs uppercase tracking-wider transition cursor-pointer skew-x-[-8deg] ${
            activeTab === 'lobby' ? 'bg-lime-400 text-black font-extrabold shadow' : 'text-zinc-500 hover:text-white hover:bg-zinc-900/40'
          }`}
        >
          <span className="block skew-x-[8deg]">LAUNCH MATCH</span>
        </button>
        <button
          id="btn_tab_characters"
          onClick={() => { setActiveTab('characters'); sound.playHoverChime(); }}
          className={`flex-1 py-3 px-4 font-black text-xs uppercase tracking-wider transition cursor-pointer skew-x-[-8deg] ${
            activeTab === 'characters' ? 'bg-lime-400 text-black font-extrabold shadow' : 'text-zinc-500 hover:text-white hover:bg-zinc-900/40'
          }`}
        >
          <span className="block skew-x-[8deg]">4D DIMENSIONAL CHARACTERS</span>
        </button>
        <button
          id="btn_tab_skills"
          onClick={() => { setActiveTab('skills'); sound.playHoverChime(); }}
          className={`flex-1 py-3 px-4 font-black text-xs uppercase tracking-wider transition cursor-pointer skew-x-[-8deg] ${
            activeTab === 'skills' ? 'bg-lime-400 text-black font-extrabold shadow' : 'text-zinc-500 hover:text-white hover:bg-zinc-900/40'
          }`}
        >
          <span className="block skew-x-[8deg]">UPGRADES</span>
        </button>
        <button
          id="btn_tab_guide"
          onClick={() => { setActiveTab('guide'); sound.playHoverChime(); }}
          className={`flex-1 py-3 px-4 font-black text-xs uppercase tracking-wider transition cursor-pointer skew-x-[-8deg] ${
            activeTab === 'guide' ? 'bg-lime-400 text-black font-extrabold shadow' : 'text-zinc-500 hover:text-white hover:bg-zinc-900/40'
          }`}
        >
          <span className="block skew-x-[8deg]">HOW TO PLAY</span>
        </button>
      </nav>

      {/* RENDER CONTENT PANELS */}
      <main className="relative z-10 flex-grow">
        
        {/* TAB 1: MAIN LAUNCHER DASHBOARD */}
        {activeTab === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
            
            {/* HERO PLAYER COLUMN PREVIEW */}
            <div className="lg:col-span-5 bg-zinc-950/80 border border-zinc-900 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-36 h-36 bg-lime-400/5 rounded-full blur-[80px] pointer-events-none" />
              
              <div>
                <span className="px-3 py-1 bg-lime-400/10 text-lime-400 border border-lime-400/30 rounded-none text-[10px] font-black tracking-widest uppercase">
                  ACTIVE CHARACTER PROFILE
                </span>
                
                {/* 3D AVATAR GLOW HUD representation */}
                <div className="my-6 relative h-56 rounded-xl bg-gradient-to-b from-zinc-900 to-transparent border-l-4 border-lime-400 flex items-center justify-center overflow-hidden shadow-inner">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-lime-450/10 to-transparent pointer-events-none" />
                  
                  <div className="flex flex-col items-center select-none scale-110">
                    <div 
                      className="w-20 h-20 rounded-full border-4 border-white shadow-2xl flex items-center justify-center animate-pulse"
                      style={{ backgroundColor: activeCharacter.color }}
                    >
                      <span className="font-extrabold text-white text-3xl">{activeCharacter.avatarSymbol}</span>
                    </div>
                    {/* Shadow block */}
                    <div className="w-14 h-2 bg-black/50 blur-sm rounded-full mt-3" />
                  </div>
                </div>

                <h1 className="text-4xl font-black italic uppercase leading-none text-white tracking-tight">
                  {activeCharacter.name.split(' ')[0]} <br/>
                  <span className="text-lime-400">{activeCharacter.name.split(' ').slice(1).join(' ') || 'ANOMALY'}</span>
                </h1>
                
                <p className="text-xs text-zinc-500 mt-1 mb-6 uppercase tracking-wider font-extrabold">
                  Codename: {activeCharacter.codename} // Level Alpha
                </p>

                {/* SIGNATURE PASSIVE SKILLS PREVIEW */}
                <div className="mt-4 p-4 bg-zinc-900 border border-zinc-850 flex items-start gap-4">
                  <div 
                    className="w-12 h-12 flex items-center justify-center font-black text-xl italic text-black shrink-0 shadow-lg"
                    style={{ backgroundColor: activeCharacter.color }}
                  >
                    {activeCharacter.avatarSymbol}
                  </div>
                  <div>
                    <h4 className="text-[10px] uppercase font-black tracking-widest text-lime-400 mb-0.5">
                      Signature 4D Transgressor
                    </h4>
                    <p className="text-sm font-black uppercase italic text-white mb-1">
                      {activeCharacter.abilityName}
                    </p>
                    <p className="text-xs text-zinc-500 leading-relaxed font-semibold">
                      {activeCharacter.abilityDesc}
                    </p>
                  </div>
                </div>

              </div>
            </div>

            {/* ARENA OVERVIEW PANEL */}
            <div className="lg:col-span-7 bg-zinc-950/80 border border-zinc-900 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden">
              <div>
                <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white mb-2 leading-none">
                  KARTU REMI <span className="text-lime-400">MULTIVERSE 4D</span>
                </h2>
                <div className="h-1 w-20 bg-lime-400 mb-6" />
                
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed mb-6 font-bold uppercase tracking-wider">
                  Selamat datang di arena kartu remi masa depan. Mainkan game kartu klasik Remi (Rummy) 4 pemain melesat melintasi 3 BOT CPU super tangguh di atas meja digital 3D interaktif yang dapat diubah sudut pandang perspektifnya secara real-time!
                </p>

                {/* CARD METRIC MATRIX */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-zinc-900 border border-zinc-850 flex items-center gap-4">
                    <div className="p-2.5 bg-lime-400/10 border border-lime-400/20 text-lime-400">
                      <Gamepad2 size={22} />
                    </div>
                    <div>
                      <h4 className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Match Layout</h4>
                      <p className="text-sm font-black uppercase italic text-white">4 Seats Rummy Game</p>
                    </div>
                  </div>

                  <div className="p-4 bg-zinc-900 border border-zinc-850 flex items-center gap-4">
                    <div className="p-2.5 bg-white/10 border border-white/10 text-white">
                      <Tv size={22} />
                    </div>
                    <div>
                      <h4 className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Perspectives</h4>
                      <p className="text-sm font-black uppercase italic text-white">3-Way Camera Rotate</p>
                    </div>
                  </div>
                </div>

                {/* BRIEF CONTROLS BAR */}
                <div className="p-5 bg-zinc-900 border border-zinc-850 text-xs text-zinc-400">
                  <p className="font-black uppercase tracking-widest text-lime-400 mb-3 flex items-center gap-1.5">
                    <Info size={14} />
                    ALUR PERMAINAN UTAMA
                  </p>
                  <ul className="space-y-2.5 font-extrabold uppercase text-[11px]">
                    <li className="flex items-start gap-2"><span className="text-black font-mono bg-white px-1.5 py-0.5 font-black shrink-0">DRAW</span> Ambil 1 kartu dari Draw Deck, atau rebut kartu teratas Discard Pile.</li>
                    <li className="flex items-start gap-2"><span className="text-black font-mono bg-white px-1.5 py-0.5 font-black shrink-0">MELD</span> Pilih 3+ kartu bernilai sama (Set) atau se-seri suit sama (Run), klik Form Meld.</li>
                    <li className="flex items-start gap-2"><span className="text-black font-mono bg-white px-1.5 py-0.5 font-black shrink-0">DISCARD</span> Pilih 1 kartu sampah dari hand, lalu klik Discard untuk menutup putaran turn.</li>
                  </ul>
                </div>
              </div>

              {/* ACTION LAUNCH */}
              <div className="mt-8 flex justify-end">
                <button
                  id="btn_start_match_direct_cue"
                  onClick={onStartMatch}
                  className="w-full py-5 bg-lime-400 text-black font-black text-xl italic uppercase tracking-widest skew-x-[-12deg] hover:scale-[1.02] transition shadow-xl shadow-lime-400/10 flex items-center justify-center gap-3 cursor-pointer"
                >
                  <span className="block skew-x-[12deg] flex items-center gap-2">
                    MULAI GAME SEKARANG
                    <ArrowRight size={20} />
                  </span>
                </button>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: LOCK / UNLOCK 4D CHARACTERS */}
        {activeTab === 'characters' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
            {characters.map((char) => {
              const isActive = char.id === activeCharacter.id;
              const canUnlock = points >= char.price;

              return (
                <div 
                  key={char.id}
                  className={`group relative bg-zinc-950 border p-6 flex flex-col justify-between transition-all duration-300 relative overflow-hidden min-h-[400px] ${
                    isActive 
                      ? 'border-lime-400 bg-gradient-to-b from-zinc-950 to-zinc-900 ring-2 ring-lime-400/20' 
                      : char.unlocked 
                        ? 'border-zinc-850 hover:border-zinc-750' 
                        : 'border-zinc-900 opacity-70'
                  }`}
                >
                  {/* Lock indicators */}
                  <div className="flex justify-between items-start mb-6">
                    <div 
                      className="w-12 h-12 flex items-center justify-center font-black text-lg shadow-inner border border-zinc-850"
                      style={{ backgroundColor: `${char.color}20`, color: char.color }}
                    >
                      {char.avatarSymbol}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {isActive && (
                        <span className="flex items-center gap-1 text-[9px] bg-lime-400/20 text-lime-400 px-2 py-0.5 rounded-none font-black uppercase tracking-widest border border-lime-400/30">
                          ACTIVE
                        </span>
                      )}

                      {!char.unlocked && (
                        <span className="flex items-center gap-1 text-[9px] bg-zinc-900 border border-zinc-850 text-zinc-500 px-2.5 py-0.5 rounded-none font-black uppercase tracking-widest">
                          <Lock size={8} />
                          LOCKED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Character banner representation */}
                  <div className="h-28 bg-zinc-900/60 relative flex items-center justify-center overflow-hidden mb-4 border border-zinc-850">
                    <div 
                      className="w-14 h-14 rounded-full border-4 border-white shadow-2xl flex items-center justify-center transform group-hover:scale-110 transition duration-300"
                      style={{ backgroundColor: char.color }}
                    >
                      <span className="font-extrabold text-white text-2xl">{char.avatarSymbol}</span>
                    </div>
                  </div>

                  <div className="mb-6 mb-auto">
                    <h3 className="text-xl font-black italic uppercase tracking-tighter text-white mb-2 leading-none group-hover:text-lime-400 transition-colors">
                      {char.name}
                    </h3>
                    
                    {/* ABILITY DETAILS */}
                    <div className="mt-4 p-3 rounded-none bg-zinc-900 border border-zinc-850 text-[11px] text-zinc-300">
                      <p className="font-black text-lime-400 uppercase tracking-widest text-[8px] mb-1">
                        ⚡ {char.abilityName}
                      </p>
                      <p className="text-zinc-500 font-semibold leading-relaxed">
                        {char.abilityDesc}
                      </p>
                    </div>
                  </div>

                  {/* BOTTOM SELECTION ACTIONS */}
                  {char.unlocked ? (
                    <button
                      id={`btn_select_character_${char.id}`}
                      onClick={() => handleSelectCharacter(char)}
                      disabled={isActive}
                      className={`w-full py-3 text-xs font-black uppercase tracking-widest skew-x-[-8deg] transition duration-200 cursor-pointer ${
                        isActive 
                          ? 'bg-zinc-900 text-zinc-650 border border-zinc-800 cursor-not-allowed' 
                          : 'bg-white text-black hover:bg-lime-400 hover:text-black font-extrabold'
                      }`}
                    >
                      <span className="block skew-x-[8deg]">{isActive ? 'ACTIVE LOADOUT' : 'USE PLAYER'}</span>
                    </button>
                  ) : (
                    <button
                      id={`btn_unlock_character_${char.id}`}
                      onClick={() => handleUnlockCharacter(char)}
                      disabled={!canUnlock}
                      className={`w-full py-3 text-xs font-black uppercase tracking-widest skew-x-[-8deg] transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                        canUnlock 
                          ? 'bg-lime-400 text-black font-black hover:scale-[1.01] shadow-lg shadow-lime-400/10' 
                          : 'bg-zinc-900 border border-zinc-850 text-zinc-650 cursor-not-allowed'
                      }`}
                    >
                      <span className="block skew-x-[8deg] flex items-center gap-2">
                        <Coins size={12} />
                        UNLOCK {char.price} PTS
                      </span>
                    </button>
                  )}

                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: UPGRADE STATS AMPLIFIERS */}
        {activeTab === 'skills' && (
          <div className="max-w-3xl mx-auto space-y-4 animate-fade-in pb-12">
            <div className="bg-zinc-900/60 p-5 rounded-none border-l-4 border-lime-400 text-xs text-zinc-400 uppercase font-bold tracking-wider leading-relaxed">
              <span className="font-black text-lime-400 block mb-1">4D DECK COMPACTION AND AMPLIFIER STATS</span>
              Tingkatkan booster statistik kartu remi masa depan Anda untuk menikmati keunggulan kompresi kalkulasi nilai atau deteksi glitch glowing.
            </div>

            {skillUpgrades.map((skill) => {
              const isMaxed = skill.level >= skill.maxLevel;
              const canAfford = points >= skill.price && !isMaxed;

              return (
                <div 
                  key={skill.id}
                  className="bg-zinc-900/40 backdrop-blur-md rounded-none p-5 border border-zinc-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition hover:border-zinc-700"
                >
                  <div className="flex-grow">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black italic uppercase text-white tracking-tight">{skill.name}</h3>
                      <span className="px-2 py-0.5 bg-lime-400/10 text-lime-400 text-[9px] font-black uppercase tracking-widest">
                        LVL {skill.level}/{skill.maxLevel}
                      </span>
                    </div>
                    <p className="text-zinc-500 text-xs mt-1.5 max-w-lg leading-relaxed font-semibold">
                      {skill.description}
                    </p>
                  </div>

                  <div className="shrink-0 w-full sm:w-auto">
                    {isMaxed ? (
                      <span className="w-full sm:w-40 py-3 inline-block text-center rounded-none bg-zinc-950 text-lime-400 border border-zinc-850 font-black text-xs uppercase tracking-wider">
                        FULLY MAXED
                      </span>
                    ) : (
                      <button
                        id={`btn_upgrade_skill_${skill.id}`}
                        onClick={() => handleUpgradeSkill(skill)}
                        disabled={!canAfford}
                        className={`w-full sm:w-40 py-3 font-black text-xs uppercase tracking-widest skew-x-[-8deg] transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer ${
                          canAfford 
                            ? 'bg-lime-400 text-black hover:scale-[1.02] shadow-lg shadow-lime-400/10' 
                            : 'bg-zinc-950 border border-zinc-850 text-zinc-650 cursor-not-allowed'
                        }`}
                      >
                        <span className="block skew-x-[8deg] flex items-center gap-1.5">
                          <Coins size={12} />
                          BUY {skill.price} PTS
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: COMPLETE GAME DIRECTIONS */}
        {activeTab === 'guide' && (
          <div className="max-w-3xl mx-auto bg-zinc-950/80 border border-zinc-900 p-6 sm:p-8 space-y-6 animate-fade-in pb-12">
            <div>
              <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2 leading-none">
                GUIDE BOOK <span className="text-lime-400">PLAYBOOK REVOLUSI 4D</span>
              </h3>
              <div className="h-1 w-12 bg-lime-450 mb-4" />
              <p className="text-xs text-zinc-550 uppercase font-black tracking-widest font-mono">
                PANDUAN LENGKAP STRATEGI REMI MASA DEPAN (RUMMY TRADITIONAL & MODERN)
              </p>
            </div>

            <div className="space-y-4 text-xs text-zinc-400 leading-relaxed">
              <div>
                <h4 className="font-extrabold text-lime-400 uppercase tracking-widest mb-1 text-[11px]">⚔️ 1. STRUKTUR DECK DAN SUIT NANO</h4>
                <p className="font-bold">
                  Deck terdiri dari 52 kartu standar yang dinamai menggunakan model hyper-cybernetic dengan 4 faksi suit: Void Spades (⚔️), Nano Hearts (❤️), Matrix Diamonds (♦️), dan Gravity Clubs (♣️). Kartu Glow khusus dapat terdeteksi memancarkan anomali holographic.
                </p>
              </div>

              <div>
                <h4 className="font-extrabold text-lime-400 uppercase tracking-widest mb-1 text-[11px]">⚽ 2. METODE DEKLARASI MELD GAME (SET / RUN)</h4>
                <p className="font-bold">
                  Untuk mengurangi poin kartu sisa yang merugikan di tangan, Anda wajib membentuk kombinasi meld yang dideklarasikan ke atas meja digital:
                </p>
                <ul className="list-disc pl-5 mt-1.5 space-y-1 font-semibold">
                  <li><strong className="text-white">Forming SET:</strong> 3 atau 4 kartu dengan angka/label yang sama persis (misal: Jack Void, Jack Nano, Jack Matrix).</li>
                  <li><strong className="text-white">Forming RUN:</strong> 3 atau lebih kartu berurutan secara sequential dengan suit faksi yang sama persis (misal: 7 of Matrix, 8 of Matrix, 9 of Matrix). Ace bisa bertumpu rendah (nilai 1) atau tinggi (nilai 14).</li>
                </ul>
              </div>

              <div>
                <h4 className="font-extrabold text-lime-400 uppercase tracking-widest mb-1 text-[11px]">⚡ 3. SIGNATURE ANOMALY PASSIVES</h4>
                <p className="font-bold">
                  Setiap Agen Card-master memiliki skill dimensi instan yang dapat dieksekusi sekali setiap giliran saat giliran Anda:
                </p>
                <ul className="list-disc pl-5 mt-1.5 space-y-1 font-semibold">
                  <li><strong className="text-white">NEO (Void Peek):</strong> Menembus bayangan untuk mengintip kartu teratas yang akan di-draw dari dek.</li>
                  <li><strong className="text-white">CHRONOS (Time Inversion):</strong> Membuka tumpukan discard line lebih dalam guna melakukan draw alternatif yang dinamis.</li>
                  <li><strong className="text-white">NEXUS (Matrix Hack):</strong> Menukar 1 kartu ampas di tangan Anda langsung dengan kartu baru dari dek cyberspace.</li>
                  <li><strong className="text-white">VORTEX (Space Snatch):</strong> Melakukan manipulasi gravitasi untuk membongkar paksa 1 kartu dari genggaman BOT lawan terkuat.</li>
                </ul>
              </div>

              <div>
                <h4 className="font-extrabold text-lime-450 uppercase tracking-widest mb-1 text-[11px]">🎯 4. ATURAN PENILAIAN & KEMENANGAN</h4>
                <p className="font-bold">
                  Permainan selesai bila ada pemain yang berhasil melalukan meld atas semua kartunya dan menyisakan tepat 1 kartu untuk di-discard (Meld Out). 
                  Apabila deck habis sebelum ada yang meld out, maka nilai VAL kartu sisa di tangan masing-masing dihitung. Nilai terkecil keluar sebagai pemenang putaran match!
                </p>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="mt-12 text-center text-[10px] text-zinc-600 border-t border-zinc-900 pt-6">
        <p>© 2026 REMI 4D INTERACTIVE LABS. All rights reserved.</p>
        <p className="mt-1 text-zinc-700 font-bold uppercase tracking-widest">Procedural Oscillator Web Audio & Parallax CSS Space Shaders</p>
      </footer>

    </div>
  );
}
