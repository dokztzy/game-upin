import React, { useState } from 'react';
import { Card, Suit } from '../types';
import { sound } from './SoundManager';

interface Card4DProps {
  card: Card;
  onClick?: () => void;
  isSelected?: boolean;
  isPlayable?: boolean;
  isFaceDown?: boolean;
  scale?: number;
  key?: React.Key;
}

export default function Card4D({
  card,
  onClick,
  isSelected = false,
  isPlayable = true,
  isFaceDown = false,
  scale = 1,
}: Card4DProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  // Compute 4D Interactive Tilt on screen mouse movement
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isFaceDown) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2); // Rank -1 to 1
    const y = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2); // Rank -1 to 1
    setTilt({ x: x * 22, y: -y * 22 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setIsHovered(false);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    sound.playHoverChime();
  };

  const suitEmojiMap: Record<Suit, string> = {
    spades: '⚔️', // Void Spades
    hearts: '❤️', // Nano Hearts
    diamonds: '♦️', // Matrix Diamonds
    clubs: '♣️', // Gravity Clubs
  };

  const suitStyles: Record<Suit, { border: string; bg: string; text: string; shadow: string; name: string }> = {
    spades: {
      border: 'border-fuchsia-500/50 hover:border-fuchsia-400',
      bg: 'bg-zinc-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-fuchsia-950/40 via-zinc-950 to-zinc-950',
      text: 'text-fuchsia-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]',
      shadow: 'shadow-[0_0_15px_rgba(217,70,239,0.15)] hover:shadow-[0_0_25px_rgba(217,70,239,0.45)]',
      name: 'VOID'
    },
    hearts: {
      border: 'border-rose-500/50 hover:border-rose-400',
      bg: 'bg-zinc-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-950/40 via-zinc-950 to-zinc-950',
      text: 'text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]',
      shadow: 'shadow-[0_0_15px_rgba(244,63,94,0.15)] hover:shadow-[0_0_25px_rgba(244,63,94,0.45)]',
      name: 'NANO'
    },
    diamonds: {
      border: 'border-lime-500/50 hover:border-lime-450',
      bg: 'bg-zinc-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-950/40 via-zinc-950 to-zinc-950',
      text: 'text-lime-400 drop-shadow-[0_0_8px_rgba(163,230,53,0.6)]',
      shadow: 'shadow-[0_0_15px_rgba(163,230,53,0.15)] hover:shadow-[0_0_25px_rgba(163,230,53,0.45)]',
      name: 'MATRIX'
    },
    clubs: {
      border: 'border-cyan-500/50 hover:border-cyan-400',
      bg: 'bg-zinc-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/40 via-zinc-950 to-zinc-950',
      text: 'text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]',
      shadow: 'shadow-[0_0_15px_rgba(6,182,212,0.15)] hover:shadow-[0_0_25px_rgba(6,182,212,0.45)]',
      name: 'GRAVITY'
    },
  };

  const style = suitStyles[card.suit];

  if (isFaceDown) {
    return (
      <div
        id={`card_facedown_${card.id}`}
        className="w-16 h-24 sm:w-20 sm:h-30 rounded-xl bg-zinc-900 border-2 border-zinc-700/60 flex items-center justify-center relative overflow-hidden shrink-0 shadow-[0_4px_10px_rgba(0,0,0,0.5)] transition-transform duration-300"
        style={{ transform: `scale(${scale})` }}
      >
        {/* Hologram Cardback Core */}
        <div className="absolute inset-2 border border-lime-400/20 rounded-lg flex flex-col items-center justify-center bg-[repeating-linear-gradient(45deg,_#18181b,_#18181b_4px,_#27272a_4px,_#27272a_8px)]">
          <div className="text-lime-400 text-lg opacity-40 animate-pulse font-mono tracking-tighter">4D</div>
          <div className="absolute top-1 right-1 text-[8px] text-zinc-650 font-black">X-X</div>
        </div>
      </div>
    );
  }

  return (
    <div
      id={`card_4d_${card.id}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      onClick={isPlayable ? onClick : undefined}
      className={`relative w-16 h-24 sm:w-20 sm:h-30 rounded-xl border-2 ${style.border} ${style.bg} ${style.shadow} ${
        isSelected ? 'ring-2 ring-lime-400 -translate-y-4 scale-105' : 'hover:-translate-y-2'
      } cursor-pointer select-none transition-all duration-150 shrink-0 flex flex-col justify-between p-2 pb-1.5 overflow-hidden`}
      style={{
        transform: `perspective(400px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg) scale(${scale})`,
        zIndex: isSelected || isHovered ? 50 : 10,
      }}
    >
      {/* 4D Neon Grid Lines overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,_transparent_1px),_linear-gradient(90deg,_rgba(255,255,255,0.03)_1px,_transparent_1px)] bg-[size:10px_10px] pointer-events-none opacity-40" />

      {/* Hologram Flare */}
      {card.isGlowing && (
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white to-transparent animate-[pulse_1.5s_infinite] opacity-60 pointer-events-none" />
      )}

      {/* Top Header Card Info */}
      <div className="flex justify-between items-center relative z-20">
        <span className={`text-sm sm:text-base font-black italic select-none leading-none ${style.text}`}>
          {card.label}
        </span>
        <span className="text-xs sm:text-sm leading-none">{suitEmojiMap[card.suit]}</span>
      </div>

      {/* Middle Core Dimensional Sigil */}
      <div className="flex flex-col items-center justify-center my-auto relative z-20">
        <span className={`${card.label === 'A' || card.label === 'K' || card.label === 'Q' || card.label === 'J' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} leading-none filter drop-shadow-[0_0_6px_rgba(255,255,255,0.4)] animate-bounce`}>
          {suitEmojiMap[card.suit]}
        </span>
        <span className="text-[7px] sm:text-[9px] text-zinc-500 font-bold uppercase tracking-widest mt-1 opacity-80 font-mono">
          {style.name}
        </span>
      </div>

      {/* Card Value Score HUD */}
      <div className="flex justify-between items-end relative z-20">
        <span className="text-[8px] sm:text-[9px] text-zinc-500 font-black font-mono">
          EVAL: {card.value}
        </span>
        <span className={`text-xs font-black italic leading-none select-none ${style.text}`}>
          {card.label}
        </span>
      </div>
    </div>
  );
}
