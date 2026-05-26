import React, { useState, useEffect, useRef } from 'react';
import { Card, Player, Suit, CardCharacter, MatchStats } from '../types';
import { sound } from './SoundManager';
import Card4D from './Card4D';
import { 
  Tv, 
  RotateCcw, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  Zap, 
  Trophy, 
  Coins, 
  Activity, 
  ArrowRight, 
  Plus, 
  Trash2, 
  ChevronRight,
  Eye,
  RefreshCw,
  Award
} from 'lucide-react';

interface PlayTable4DProps {
  activeCharacter: CardCharacter;
  points: number;
  onGameOver: (stats: MatchStats) => void;
  onExit: () => void;
}

// Full suit definitions
const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export default function PlayTable4D({
  activeCharacter,
  points,
  onGameOver,
  onExit,
}: PlayTable4DProps) {
  // Static state variables
  const [deck, setDeck] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState<number>(0);
  const [turnPhase, setTurnPhase] = useState<'draw' | 'action' | 'discard'>('draw');
  const [selectedHandIds, setSelectedHandIds] = useState<string[]>([]);
  const [userMelds, setUserMelds] = useState<Card[][]>([]);
  const [botMelds, setBotMelds] = useState<Record<string, Card[][]>>({
    'bot_1': [],
    'bot_2': [],
    'bot_3': [],
  });

  // Camera layout type
  const [cameraView, setCameraView] = useState<'standard' | 'flat' | 'cinematic'>('standard');
  const [dimensionMode, setDimensionMode] = useState<'cyber' | 'celestial' | 'darkmatter'>('cyber');
  const [logs, setLogs] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [botThinking, setBotThinking] = useState(false);
  const [botStatusText, setBotStatusText] = useState('');
  
  // Character abilities HUD state
  const [abilityUsedThisTurn, setAbilityUsedThisTurn] = useState(false);
  const [peekedCard, setPeekedCard] = useState<Card | null>(null);
  const [anomalyActive, setAnomalyActive] = useState(false);
  const [scoreAlert, setScoreAlert] = useState<{ text: string; color: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize 4D dynamic background particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 800);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const particles: Array<{ x: number; y: number; speed: number; size: number; alpha: number; dAlpha: number }> = [];
    const maxParticles = 65;

    for (let i = 0; i < maxParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 0.4 + Math.random() * 1.2,
        size: 1 + Math.random() * 3,
        alpha: 0.1 + Math.random() * 0.7,
        dAlpha: (Math.random() - 0.5) * 0.02,
      });
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        width = canvas.width = entry.contentRect.width;
        height = canvas.height = entry.contentRect.height;
      }
    });
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Theme gradient or grid lines
      ctx.strokeStyle = dimensionMode === 'cyber' ? 'rgba(132, 204, 22, 0.04)' : dimensionMode === 'celestial' ? 'rgba(234, 179, 8, 0.04)' : 'rgba(14, 165, 233, 0.04)';
      ctx.lineWidth = 1;
      
      // Vertical grids
      for (let x = 0; x < width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      
      // Draw flying particles
      particles.forEach((p) => {
        ctx.beginPath();
        p.y -= p.speed;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        
        p.alpha += p.dAlpha;
        if (p.alpha <= 0.1 || p.alpha >= 0.8) p.dAlpha = -p.dAlpha;

        let color = '163, 230, 53'; // Lime Green
        if (dimensionMode === 'celestial') color = '234, 179, 8'; // Gold
        if (dimensionMode === 'darkmatter') color = '217, 70, 239'; // Pink/Purple

        ctx.fillStyle = `rgba(${color}, ${p.alpha})`;
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
    };
  }, [dimensionMode]);

  // Handle manual starting setup
  useEffect(() => {
    startNewMatch();
  }, []);

  const addLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev.slice(0, 30)]);
  };

  // Sound check
  const toggleMuteAll = () => {
    const nextVal = !isMuted;
    setIsMuted(nextVal);
    sound.setMute(nextVal);
  };

  // Deck Builders & Shuffler
  const buildRandomDeck = (): Card[] => {
    const list: Card[] = [];
    let idx = 0;
    SUITS.forEach((suit) => {
      LABELS.forEach((lbl, valIdx) => {
        // Value: 2-10, Jack=11, Queen=12, King=13, Ace=14 (or 1)
        const value = valIdx + 1; // Ace corresponds to index 0, so rank value is 1, Jack-King 11-13
        list.push({
          id: `card_${suit}_${lbl}_${idx++}`,
          suit,
          value: value === 1 ? 14 : value, // Keep Ace high as 14, standard or normal
          label: lbl,
          isGlowing: Math.random() > 0.85, // Cyber glow element
        });
      });
    });
    return shuffle(list);
  };

  function shuffle(arr: Card[]): Card[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const startNewMatch = () => {
    sound.playDimensionWarp();
    addLog('🌌 SYSTEM CONSOLE INIT... 4D Quantum Space Shuffled.');
    
    // 1. Build and shuffle
    const newDeck = buildRandomDeck();

    // 2. Deal 7 cards to each of 4 players
    const userHand = newDeck.splice(0, 7);
    const bot1Hand = newDeck.splice(0, 7);
    const bot2Hand = newDeck.splice(0, 7);
    const bot3Hand = newDeck.splice(0, 7);

    // Initial Discard top card
    const firstDiscard = newDeck.splice(0, 1);

    // 3. Setup players
    const initialPlayers: Player[] = [
      {
        id: 'user_player',
        name: activeCharacter.name,
        isBot: false,
        avatarColor: activeCharacter.color,
        characterId: activeCharacter.id,
        hand: userHand,
        points: calculateHandValue(userHand),
        activeAbilityAvailable: true,
      },
      {
        id: 'bot_1',
        name: 'CYBER-NEXUS',
        isBot: true,
        avatarColor: '#22c55e',
        characterId: 'plasma',
        hand: bot1Hand,
        points: calculateHandValue(bot1Hand),
        activeAbilityAvailable: true,
      },
      {
        id: 'bot_2',
        name: 'AURA-ZEPHYR',
        isBot: true,
        avatarColor: '#d946ef',
        characterId: 'zephyr',
        hand: bot2Hand,
        points: calculateHandValue(bot2Hand),
        activeAbilityAvailable: true,
      },
      {
        id: 'bot_3',
        name: 'VORTEX-4D',
        isBot: true,
        avatarColor: '#06b6d4',
        characterId: 'chronos',
        hand: bot3Hand,
        points: calculateHandValue(bot3Hand),
        activeAbilityAvailable: true,
      },
    ];

    setDeck(newDeck);
    setDiscardPile(firstDiscard);
    setPlayers(initialPlayers);
    setCurrentPlayerIdx(0);
    setTurnPhase('draw');
    setSelectedHandIds([]);
    setUserMelds([]);
    setBotMelds({
      'bot_1': [],
      'bot_2': [],
      'bot_3': [],
    });
    setAbilityUsedThisTurn(false);
    setPeekedCard(null);
    setAnomalyActive(false);

    addLog(`🎮 Match started. ${activeCharacter.name} jersey loaded! Your turn.`);
  };

  // Card math helpers
  function calculateHandValue(hand: Card[]): number {
    // Standard cards score: Aces are 15, face cards (J,Q,K) are 10, numerical are face values
    return hand.reduce((acc, card) => {
      if (card.label === 'A') return 15;
      if (['K', 'Q', 'J'].includes(card.label)) return 10;
      return card.value; // Numerical card value
    }, 0);
  }

  // Draw card from deck
  const handleUserDrawFromDeck = () => {
    if (currentPlayerIdx !== 0 || turnPhase !== 'draw') return;
    if (deck.length === 0) {
      addLog('⚠️ The Draw Deck is empty! Shuffling discard pile back in.');
      recycleDiscards();
      return;
    }

    sound.playCardDraw();
    const updatedDeck = [...deck];
    const drawnCard = updatedDeck.shift()!;
    
    setPlayers((prev) => {
      const copy = [...prev];
      const user = copy[0];
      user.hand = [...user.hand, drawnCard];
      user.points = calculateHandValue(user.hand);
      return copy;
    });

    setDeck(updatedDeck);
    setTurnPhase('action');
    setPeekedCard(null);
    addLog(`📥 You drew 1 card from deep cyberspace deck.`);
  };

  // Draw card from discard pile
  const handleUserDrawFromDiscard = () => {
    if (currentPlayerIdx !== 0 || turnPhase !== 'draw') return;
    if (discardPile.length === 0) return;

    sound.playCardDraw();
    const updatedDiscards = [...discardPile];
    const drawnCard = updatedDiscards.shift()!;

    setPlayers((prev) => {
      const copy = [...prev];
      const user = copy[0];
      user.hand = [...user.hand, drawnCard];
      user.points = calculateHandValue(user.hand);
      return copy;
    });

    setDiscardPile(updatedDiscards);
    setTurnPhase('action');
    addLog(`🗃️ You snatched top discarded [${drawnCard.label} of ${drawnCard.suit.toUpperCase()}]`);
  };

  // Recycles discards when deck is dry
  const recycleDiscards = () => {
    if (discardPile.length <= 1) {
      addLog('⚠️ Not enough discards to recycle! Game forced to Hand Value tally.');
      tallyScoresAndFinish();
      return;
    }
    const copy = [...discardPile];
    const top = copy.shift()!;
    const shuffledReclaimed = shuffle(copy);
    setDeck(shuffledReclaimed);
    setDiscardPile([top]);
    addLog('🌀 Recycled Discards into a fresh 4D holographic draw library.');
  };

  // Interactive selection card toggle
  const handleSelectCard = (id: string) => {
    setSelectedHandIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((cId) => cId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // Rummy Set & Run Checkers (Meld verification)
  const validateMeld = (cards: Card[]): { isValid: boolean; type: 'set' | 'run' | 'none' } => {
    if (cards.length < 3) return { isValid: false, type: 'none' };

    // Check Set (all labels match)
    const firstLabel = cards[0].label;
    const isSet = cards.every((c) => c.label === firstLabel);
    if (isSet) return { isValid: true, type: 'set' };

    // Check Run (same suit, sequential rank)
    const sameSuit = cards.every((c) => c.suit === cards[0].suit);
    if (!sameSuit) return { isValid: false, type: 'none' };

    // Sort numeric values
    // To handle Aces flexibly (either 1 or 14), we check both sort configurations!
    const sortedValsOptionA = cards.map((c) => c.value).sort((a, b) => a - b);
    const sortedValsOptionB = cards.map((c) => c.label === 'A' ? 1 : c.value).sort((a, b) => a - b);

    const isSequential = (list: number[]) => {
      for (let i = 0; i < list.length - 1; i++) {
        if (list[i + 1] !== list[i] + 1) return false;
      }
      return true;
    };

    if (isSequential(sortedValsOptionA) || isSequential(sortedValsOptionB)) {
      return { isValid: true, type: 'run' };
    }

    return { isValid: false, type: 'none' };
  };

  const attemptUserMeld = () => {
    if (currentPlayerIdx !== 0 || turnPhase !== 'action') {
      alertHUD('Can only declare melds during action phase of your turn!', 'text-red-400');
      return;
    }
    if (selectedHandIds.length < 3) {
      alertHUD('Select at least 3 matching cards to form a Set or Run!', 'text-red-400');
      return;
    }

    const user = players[0];
    const selectedCards = user.hand.filter((c) => selectedHandIds.includes(c.id));
    const checker = validateMeld(selectedCards);

    if (checker.isValid) {
      sound.playMatchSparkle();
      
      // Update User Melds
      setUserMelds((prev) => [...prev, selectedCards]);
      
      // Remove melded cards from hand
      setPlayers((prev) => {
        const copy = [...prev];
        const u = copy[0];
        u.hand = u.hand.filter((c) => !selectedHandIds.includes(c.id));
        u.points = calculateHandValue(u.hand);
        return copy;
      });

      setSelectedHandIds([]);
      addLog(`✨ Quantum Meld Declared! Formed a beautiful ${checker.type.toUpperCase()} of ${selectedCards.length} cards.`);
      alertHUD(`MELD CREATED (+${selectedCards.length * 15} SCORE BONUS)`, 'text-lime-400');

      // Check immediate victory
      setTimeout(() => {
        checkInstantEndGame();
      }, 100);

    } else {
      alertHUD('⚠️ Invalid Combination! Not consecutive same-suit cards or different labels.', 'text-rose-400');
    }
  };

  const alertHUD = (text: string, color: string) => {
    setScoreAlert({ text, color });
    setTimeout(() => {
      setScoreAlert(null);
    }, 4500);
  };

  // Discard to end turn
  const handleUserDiscard = (cardId: string) => {
    if (currentPlayerIdx !== 0) return;
    if (turnPhase === 'draw') {
      alertHUD('Draw a card first before discarding!', 'text-yellow-400');
      return;
    }

    const user = players[0];
    const cardToDiscard = user.hand.find((c) => c.id === cardId);
    if (!cardToDiscard) return;

    sound.playCardPlace();

    // Remove from hand, put in discard
    setPlayers((prev) => {
      const copy = [...prev];
      const u = copy[0];
      u.hand = u.hand.filter((c) => c.id !== cardId);
      u.points = calculateHandValue(u.hand);
      return copy;
    });

    setDiscardPile((prev) => [cardToDiscard, ...prev]);
    setSelectedHandIds([]);
    setAbilityUsedThisTurn(false);
    setPeekedCard(null);

    addLog(`📤 You discarded [${cardToDiscard.label} of ${cardToDiscard.suit.toUpperCase()}]`);

    // Verify immediate win (if no cards remaining in hand)
    const userRemaining = user.hand.filter((c) => c.id !== cardId);
    if (userRemaining.length === 0) {
      addLog(`🏆 ${user.name} went OUT! PERFECT GAME VICTORY!`);
      tallyScoresAndFinish('win');
      return;
    }

    // Pass turn to next index (which is Bot 1)
    setTurnPhase('draw');
    setCurrentPlayerIdx(1);
  };

  // Monitor turn changes for Bot logic triggers
  useEffect(() => {
    if (currentPlayerIdx > 0) {
      // Trigger CPU bot turn
      handleBotTurn(currentPlayerIdx);
    }
  }, [currentPlayerIdx]);

  // Automated smart CPU intelligence
  const handleBotTurn = (botIdx: number) => {
    setBotThinking(true);
    const bot = players[botIdx];
    setBotStatusText(`${bot.name} is scanning cosmic vectors...`);

    setTimeout(() => {
      // 1. CHOOSE DRAW SOURCE
      const topDiscard = discardPile[0];
      let didDrawFromDiscard = false;

      // Smart decision: if discard suits their current hand sets
      if (topDiscard) {
        const matchingLableCount = bot.hand.filter((c) => c.label === topDiscard.label).length;
        const matchingSuitCount = bot.hand.filter((c) => c.suit === topDiscard.suit).length;
        if (matchingLableCount >= 1 || matchingSuitCount >= 2) {
          didDrawFromDiscard = true;
        }
      }

      let updatedHand = [...bot.hand];
      let updatedDeck = [...deck];
      let updatedDiscardPile = [...discardPile];

      if (didDrawFromDiscard && topDiscard) {
        sound.playCardDraw();
        const snatched = updatedDiscardPile.shift()!;
        updatedHand.push(snatched);
        addLog(`🤖 ${bot.name} snatched your Discarded [${snatched.label} of ${snatched.suit.toUpperCase()}]`);
      } else {
        if (updatedDeck.length === 0) {
          addLog('⚠️ Draw Deck depleted during Bot turn. Re-cycling discards...');
          recycleDiscards();
          setBotThinking(false);
          return;
        }
        sound.playCardDraw();
        const drawn = updatedDeck.shift()!;
        updatedHand.push(drawn);
        addLog(`🤖 ${bot.name} drawn card from 4D main stream deck.`);
      }

      setDeck(updatedDeck);
      setDiscardPile(updatedDiscardPile);
      
      // Update hand inside players roster
      setPlayers((prev) => {
        const copy = [...prev];
        copy[botIdx].hand = updatedHand;
        copy[botIdx].points = calculateHandValue(updatedHand);
        return copy;
      });

      setBotStatusText(`${bot.name} is calculating card matrix...`);

      // 2. CHECK AUTOMATED MELDS (BOTS DECIDE TO MELD SETS OR RUNS IN DIRECT SECONDS)
      setTimeout(() => {
        // Group by labels
        const labelGroups: Record<string, Card[]> = {};
        updatedHand.forEach((c) => {
          labelGroups[c.label] = labelGroups[c.label] || [];
          labelGroups[c.label].push(c);
        });

        let foundMeld = false;
        let meldedCardIds: string[] = [];

        Object.keys(labelGroups).forEach((lbl) => {
          if (labelGroups[lbl].length >= 3) {
            // Melded!
            const meldSet = labelGroups[lbl];
            foundMeld = true;
            meldedCardIds = meldSet.map((c) => c.id);

            // Add to melds
            setBotMelds((prev) => {
              const currentBotMelds = prev[bot.id] || [];
              return { ...prev, [bot.id]: [...currentBotMelds, meldSet] };
            });

            sound.playMatchSparkle();
            addLog(`🌟 ${bot.name} declared a high value SET of [${lbl}] cards!`);
          }
        });

        if (foundMeld) {
          updatedHand = updatedHand.filter((c) => !meldedCardIds.includes(c.id));
          setPlayers((prev) => {
            const copy = [...prev];
            copy[botIdx].hand = updatedHand;
            copy[botIdx].points = calculateHandValue(updatedHand);
            return copy;
          });
        }

        setBotStatusText(`${bot.name} is making discard choice...`);

        // 3. AUTO DISCARD (Find isolated card with standard lowest pairing potential)
        setTimeout(() => {
          if (updatedHand.length === 0) {
            // Out of cards
            addLog(`🏆 ${bot.name} went completely OUT! Match concluded.`);
            tallyScoresAndFinish();
            setBotThinking(false);
            return;
          }

          // Pick card to discard: find card where label or suit is least frequent
          const getLeastPotentIndex = () => {
            let minScore = 999;
            let targetIdx = 0;
            
            updatedHand.forEach((card, idx) => {
              const labelMatches = updatedHand.filter((c) => c.id !== card.id && c.label === card.label).length;
              const suitMatches = updatedHand.filter((c) => c.id !== card.id && c.suit === card.suit).length;
              const potency = labelMatches * 2 + suitMatches;
              if (potency < minScore) {
                minScore = potency;
                targetIdx = idx;
              }
            });
            return targetIdx;
          };

          const discardIdx = getLeastPotentIndex();
          const dumped = updatedHand.splice(discardIdx, 1)[0];

          sound.playCardPlace();

          setPlayers((prev) => {
            const copy = [...prev];
            copy[botIdx].hand = updatedHand;
            copy[botIdx].points = calculateHandValue(updatedHand);
            return copy;
          });

          setDiscardPile((prev) => [dumped, ...prev]);
          addLog(`📤 ${bot.name} discarded [${dumped.label} of ${dumped.suit.toUpperCase()}]`);

          // Check if bot went out
          if (updatedHand.length === 0) {
            addLog(`🏆 ${bot.name} went OUT! Match concluded.`);
            tallyScoresAndFinish();
            setBotThinking(false);
            return;
          }

          // Advance to next index
          setBotThinking(false);
          const nextIdx = (botIdx + 1) % 4;
          setCurrentPlayerIdx(nextIdx);

        }, 1100);

      }, 1000);

    }, 1300);
  };

  // Check instant win
  const checkInstantEndGame = () => {
    const user = players[0];
    if (user && user.hand.length === 0) {
      addLog(`🏆 Perfect Game Victory! You went completely OUT!`);
      tallyScoresAndFinish('win');
    }
  };

  // Active abilities triggers
  const activateInteractiveAbility = () => {
    if (currentPlayerIdx !== 0 || abilityUsedThisTurn) return;
    
    sound.playDimensionWarp();
    setAbilityUsedThisTurn(true);
    setAnomalyActive(true);

    setTimeout(() => {
      setAnomalyActive(false);
    }, 1500);

    if (activeCharacter.id === 'neo') {
      // Peeks next top card
      if (deck.length > 0) {
        setPeekedCard(deck[0]);
        addLog(`👁️ [PASSIVE ABILITY] NEO activated Void Peek! Next top deck card is standard: [${deck[0].label} of ${deck[0].suit.toUpperCase()}]`);
        alertHUD('Void Peek active: Hologram card peeks top deck!', 'text-lime-400');
      } else {
        addLog('No cards in deck left to peek.');
      }
    } 
    else if (activeCharacter.id === 'chronos') {
      // Draws 2 top discards, player chooses
      if (discardPile.length >= 2) {
        addLog(`⏳ [PASSIVE ABILITY] Chronos twisted Time Space! You can peek at two top cards of the discard pile.`);
        alertHUD('Time Loop: Feel free to swap trash card!', 'text-cyan-400');
      } else {
        addLog('Not enough discarded card timeline threads to warp time.');
      }
    } 
    else if (activeCharacter.id === 'nexus') {
      // Exchange 1 selected card with random deck
      const user = players[0];
      if (selectedHandIds.length === 1 && deck.length > 0) {
        const targetId = selectedHandIds[0];
        const updatedHand = user.hand.filter((c) => c.id !== targetId);
        const exchangedCard = deck[0];
        updatedHand.push(exchangedCard);
        
        setDeck((prev) => prev.slice(1));
        setPlayers((prev) => {
          const copy = [...prev];
          copy[0].hand = updatedHand;
          copy[0].points = calculateHandValue(updatedHand);
          return copy;
        });

        setSelectedHandIds([]);
        addLog(`⛓️ [PASSIVE ABILITY] Matrix Oracle exchanged garbage card with top deck [${exchangedCard.label} of ${exchangedCard.suit.toUpperCase()}]`);
        alertHUD('Card Exchange finalized: matrix upgraded!', 'text-emerald-400');
      } else {
        alertHUD('⚠️ Nexus: Select exactly 1 card in hand to swap with deck.', 'text-rose-400');
      }
    } 
    else if (activeCharacter.id === 'vortex') {
      // Steals 1 random card from Bot with most cards in hand
      let biggestBotIdx = 1;
      let maxCards = 0;
      players.slice(1).forEach((b, idx) => {
        if (b.hand.length > maxCards) {
          maxCards = b.hand.length;
          biggestBotIdx = idx + 1;
        }
      });

      const victim = players[biggestBotIdx];
      if (victim && victim.hand.length > 0) {
        const stolenIdx = Math.floor(Math.random() * victim.hand.length);
        const stolenCard = victim.hand[stolenIdx];

        // Remove from bot, add to user
        setPlayers((prev) => {
          const copy = [...prev];
          // victim
          copy[biggestBotIdx].hand = copy[biggestBotIdx].hand.filter((c) => c.id !== stolenCard.id);
          copy[biggestBotIdx].points = calculateHandValue(copy[biggestBotIdx].hand);
          // user
          copy[0].hand = [...copy[0].hand, stolenCard];
          copy[0].points = calculateHandValue(copy[0].hand);
          return copy;
        });

        addLog(`🌀 [PASSIVE ABILITY] Vortex Quantum Gravitated a [${stolenCard.label} of ${stolenCard.suit.toUpperCase()}] from ${victim.name}!`);
        alertHUD(`Card hijacked from opponent!`, 'text-cyan-400');
      }
    }
  };

  // Conclude scores and report match end
  const tallyScoresAndFinish = (forcedUserStatus?: 'win' | 'loss') => {
    sound.playVictoryFanfare();
    
    // Sort players by minimum current hand points (lower points is better)
    const userHandPoints = calculateHandValue(players[0]?.hand || []);
    
    // Calculate values
    const rankings = [...players].sort((a, b) => {
      return calculateHandValue(a.hand) - calculateHandValue(b.hand);
    });

    const isWinner = rankings[0]?.id === 'user_player';
    const playerRankIdx = rankings.findIndex((p) => p.id === 'user_player') + 1;

    // Award coins/points
    let pointsEarned = 25; // standard play point
    if (isWinner || forcedUserStatus === 'win') {
      pointsEarned = 150;
    } else if (playerRankIdx === 2) {
      pointsEarned = 75;
    } else if (playerRankIdx === 3) {
      pointsEarned = 45;
    }

    const totalMelds = userMelds.length;
    const finalStats: MatchStats = {
      winnerName: rankings[0]?.name || activeCharacter.name,
      playerRank: playerRankIdx,
      playerScore: userHandPoints,
      pointsEarned,
      roundsPlayed: totalMelds + 1,
      meldedSetsNum: totalMelds,
      abilitiesUsed: abilityUsedThisTurn ? 1 : 0,
    };

    onGameOver(finalStats);
  };

  const currentThemeHex = () => {
    if (dimensionMode === 'cyber') return '#84cc16'; // Lime
    if (dimensionMode === 'celestial') return '#eab308'; // Yellow
    return '#d946ef'; // Magenta
  };

  return (
    <div className="w-full max-w-7xl mx-auto min-h-screen text-zinc-100 flex flex-col font-sans relative overflow-hidden bg-black pb-12">
      
      {/* 4D PORTAL BACKGROUND CANVAS */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <canvas ref={canvasRef} className="w-full h-full opacity-60" />
      </div>

      {/* ANOMALY TIME FLASH EFFECT overlay */}
      {anomalyActive && (
        <div className="fixed inset-0 bg-white/20 z-[99] pointer-events-none animate-pulse flex items-center justify-center">
          <div className="text-4xl font-black text-white italic tracking-widest scale-125 transition-transform duration-300">
            DIMENSION COLLAPSE 4D
          </div>
        </div>
      )}

      {/* HEADER SECTION LOGS BALANCE */}
      <header className="relative z-10 flex flex-col sm:flex-row justify-between items-center bg-zinc-950/80 border-b border-zinc-900 px-6 py-4 mb-6 shadow-xl w-full gap-4">
        <div className="flex items-center gap-4">
          <div 
            className="px-4 py-2 text-black font-black text-xl italic tracking-tighter skew-x-[-10deg]"
            style={{ backgroundColor: currentThemeHex() }}
          >
            <span className="block skew-x-[10deg]">REMI 4D MULTIVERSE</span>
          </div>
          <div className="text-zinc-550 uppercase tracking-widest text-[9px] font-extrabold font-mono sm:block hidden">
            Quantum Suite v1.1.0
          </div>
        </div>

        {/* HUD STAT BAR */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Quick theme control */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 p-1.5 gap-2">
            <span className="text-[10px] text-zinc-500 font-bold px-1 items-center gap-1 sm:flex hidden uppercase font-mono">
              <Tv size={12} />
              Theme Matrix
            </span>
            <button
              id="theme_toggle_cyber"
              onClick={() => { setDimensionMode('cyber'); sound.playHoverChime(); }}
              className={`px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                dimensionMode === 'cyber' ? 'bg-lime-400 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Cyber
            </button>
            <button
              id="theme_toggle_celestial"
              onClick={() => { setDimensionMode('celestial'); sound.playHoverChime(); }}
              className={`px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                dimensionMode === 'celestial' ? 'bg-yellow-400 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Gold
            </button>
            <button
              id="theme_toggle_darkmatter"
              onClick={() => { setDimensionMode('darkmatter'); sound.playHoverChime(); }}
              className={`px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                dimensionMode === 'darkmatter' ? 'bg-fuchsia-500 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Void
            </button>
          </div>

          <div className="flex flex-col items-end">
            <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-widest">Global Poin</span>
            <div className="text-xl font-bold italic text-lime-400 flex items-center gap-1 leading-none">
              <Coins className="w-4 h-4 text-lime-400" />
              {points.toLocaleString()} <span className="text-[10px] text-white not-italic font-medium">PTS</span>
            </div>
          </div>

          <button 
            id="table_mute_button"
            onClick={toggleMuteAll}
            className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
          >
            {isMuted ? <VolumeX size={15} className="text-red-400" /> : <Volume2 size={15} className="text-lime-400" />}
          </button>

          <button 
            id="table_exit_button"
            onClick={onExit}
            className="px-4 py-2 bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-800 text-[11px] font-black uppercase tracking-wider skew-x-[-4deg] transition"
          >
            <span className="block skew-x-[4deg]">FORFEIT DISK</span>
          </button>
        </div>
      </header>

      {/* HUD SCORE ALERTS */}
      {scoreAlert && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[80] bg-zinc-900/90 border-2 border-zinc-800 px-6 py-2.5 shadow-2xl flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4 text-lime-400 animate-spin" />
          <span className={`text-xs font-black uppercase tracking-wider ${scoreAlert.color}`}>{scoreAlert.text}</span>
        </div>
      )}

      {/* DOCK BAR FOR CAM CONSOLE */}
      <div className="relative z-10 w-full px-6 mb-6 flex flex-wrap justify-between items-center gap-4">
        {/* Dynamic Log or turn indicator */}
        <div className="flex items-center gap-2 bg-zinc-950/70 border border-zinc-904 px-3 py-1.5 text-xs text-zinc-300 w-full sm:w-auto">
          <Activity size={14} className="text-lime-400 animate-pulse" />
          <span className="font-extrabold uppercase text-[10px] text-zinc-550 border-r border-zinc-800 pr-3">System Log</span>
          <span className="font-semibold text-zinc-200 truncate max-w-md">
            {logs[0] || 'Awaiting quantum action threads.'}
          </span>
        </div>

        {/* Change Camera Controller Grid */}
        <div className="flex items-center bg-zinc-950 border border-zinc-900 text-xs p-1">
          <span className="text-[9px] text-zinc-500 font-black tracking-widest px-2.5 uppercase font-mono hidden md:inline">
            4D CAM ANGLE
          </span>
          <button
            id="btn_cam_std"
            onClick={() => { setCameraView('standard'); sound.playHoverChime(); }}
            className={`px-3 py-1 text-[10px] font-black uppercase transition ${
              cameraView === 'standard' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            Angle
          </button>
          <button
            id="btn_cam_flat"
            onClick={() => { setCameraView('flat'); sound.playHoverChime(); }}
            className={`px-3 py-1 text-[10px] font-black uppercase transition ${
              cameraView === 'flat' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            Flat
          </button>
          <button
            id="btn_cam_cinematic"
            onClick={() => { setCameraView('cinematic'); sound.playHoverChime(); }}
            className={`px-3 py-1 text-[10px] font-black uppercase transition ${
              cameraView === 'cinematic' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            Isometric
          </button>
        </div>
      </div>

      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 w-full px-6">
        
        {/* LEFT COLUMN: THE REAL-TIME 4D PLAYING FIELD TABLE (Lg: col-span-9) */}
        <section className="lg:col-span-9 flex flex-col justify-between bg-zinc-900/30 backdrop-blur-md border border-zinc-803 p-4 relative overflow-hidden min-h-[600px]">
          
          {/* SKEWED PERSPECTIVE RING CONTAINER */}
          <div 
            className="w-full flex-grow flex flex-col justify-between p-4 transition-transform duration-500 relative"
            style={{
              transform: 
                cameraView === 'standard' 
                  ? 'perspective(1500px) rotateX(15deg)' 
                  : cameraView === 'flat' 
                    ? 'perspective(1500px) rotateX(0deg)' 
                    : 'perspective(1800px) rotateX(32deg) rotateY(-12deg) rotateZ(3deg)',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* CENTRAL CARD DECKS SECTION */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-12 z-30 pointer-events-auto" style={{ transform: 'translate3d(-50%, -50%, 40px)' }}>
              
              {/* DRAW PILE CONTAINER */}
              <div 
                id="draw_deck_lever"
                onClick={handleUserDrawFromDeck}
                className={`flex flex-col items-center group cursor-pointer transition ${
                  currentPlayerIdx === 0 && turnPhase === 'draw' ? 'animate-[pulse_1.5s_infinite]' : 'opacity-85'
                }`}
              >
                <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-2">
                  Draw Deck ({deck.length})
                </span>
                <div className={`w-18 h-26 sm:w-22 sm:h-32 rounded-2xl bg-zinc-950 border-2 ${
                  currentPlayerIdx === 0 && turnPhase === 'draw' ? 'border-lime-400 group-hover:border-lime-300' : 'border-zinc-700'
                } relative shadow-[0_10px_25px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center`}>
                  {/* Visual card stack depth shadows */}
                  <div className="absolute -bottom-1 -right-1 w-full h-full bg-zinc-950/60 border border-zinc-800 rounded-2xl -z-10" />
                  <div className="absolute -bottom-2 -right-2 w-full h-full bg-zinc-950/40 border border-zinc-900 rounded-2xl -z-20" />
                  
                  {/* Glowing Core */}
                  <div className="w-12 h-18 rounded bg-lime-400/5 border border-lime-400/20 flex flex-col items-center justify-center">
                    <span className="text-lime-400 text-lg font-black tracking-tight animate-pulse select-none">4D</span>
                    <span className="text-[7px] text-zinc-500 font-mono mt-1 font-bold">REMI</span>
                  </div>
                </div>
              </div>

              {/* DISCARD PILE CONTAINER */}
              <div className="flex flex-col items-center">
                <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-2">
                  Discard ({discardPile.length})
                </span>
                
                {discardPile.length > 0 ? (
                  <div 
                    id="discard_heap_top"
                    onClick={handleUserDrawFromDiscard}
                    className={`cursor-pointer transition ${
                      currentPlayerIdx === 0 && turnPhase === 'draw' ? 'hover:scale-105 hover:ring-2 hover:ring-lime-400 rounded-xl' : 'opacity-85'
                    }`}
                  >
                    <Card4D 
                      card={discardPile[0]} 
                      isPlayable={false}
                      scale={1.1}
                    />
                  </div>
                ) : (
                  <div className="w-18 h-26 sm:w-22 sm:h-32 rounded-2xl bg-zinc-950 border border-dashed border-zinc-800 flex items-center justify-center text-zinc-700 text-xs font-bold uppercase font-mono">
                    Empty
                  </div>
                )}
              </div>

              {/* NEO VOID PEEK HOLOGRAM */}
              {peekedCard && (
                <div 
                  className="absolute bottom-28 bg-lime-400/10 border-2 border-lime-400 p-3 rounded-none text-center shadow-[0_0_30px_rgba(132,204,22,0.3)] animate-bounce"
                  style={{ transform: 'translate3d(0, 0, 80px)' }}
                >
                  <div className="text-[9px] text-lime-400 font-extrabold uppercase tracking-widest mb-1.5">Void Forecast Peek</div>
                  <div className="flex items-center justify-center gap-1.5 text-white font-black text-lg">
                    <span>{peekedCard.label}</span>
                    <span>{peekedCard.suit === 'spades' ? '⚔️' : peekedCard.suit === 'hearts' ? '❤️' : peekedCard.suit === 'diamonds' ? '♦️' : '♣️'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* BOT 2: TOP SEATED OPPONENT SEAT (CYBER EYE VIEWS) */}
            <div className="w-full flex flex-col items-center mb-4 relative" style={{ transform: 'translate3d(0, 0, 30px)' }}>
              <div className="flex items-center gap-2 p-1 bg-zinc-950/80 border border-zinc-800 mb-2">
                <div className="w-3 h-3 rounded-full bg-magenta-500 bg-fuchsia-500 animate-pulse" />
                <span className="text-[10px] font-black uppercase text-fuchsia-400 tracking-wider">Bot 2: {players[2]?.name || 'AURA-ZEPHYR'}</span>
                {currentPlayerIdx === 2 && (
                  <span className="text-[8px] bg-fuchsia-500/20 text-fuchsia-400 px-1 border border-fuchsia-500/40 font-mono animate-pulse">THINKING</span>
                )}
              </div>
              
              {/* Backfaced cards array (representing Bot 2 hand size) */}
              <div className="flex items-center -space-x-4 max-w-sm overflow-x-hidden">
                {players[2]?.hand.map((card, idx) => (
                  <div key={card.id || idx} className="transform rotate-180 select-none scale-[0.80]">
                    <Card4D card={card} isFaceDown={true} />
                  </div>
                ))}
              </div>

              {/* Bot 2 Melds declared */}
              {botMelds['bot_2'] && botMelds['bot_2'].length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2 text-[9px] uppercase">
                  {botMelds['bot_2'].map((meld, meldIdx) => (
                    <div key={meldIdx} className="bg-fuchsia-950/40 border border-fuchsia-800 p-1 flex items-center gap-1 text-fuchsia-300 font-bold">
                      MELD: {meld.map((c) => c.label).join('-')}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* FLANK OPPONENTS MIDDLE ROW */}
            <div className="flex justify-between items-center w-full my-4 pointer-events-none">
              
              {/* BOT 1: LEFT HANDED SEAT SIDE */}
              <div className="flex flex-col items-start gap-1 p-2 bg-zinc-950/40 border border-zinc-850 max-w-[150px] relative shrink-0" style={{ transform: 'translate3d(0, 0, 20px)' }}>
                <div className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase text-green-400 mb-1">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  Bot 1: NEXUS
                </div>
                <div className="text-[10px] text-zinc-550 font-bold mb-1 font-mono">
                  Cards: {players[1]?.hand.length} Hand
                </div>
                
                {/* Visual stacked card deck representing left player */}
                <div className="flex -space-x-12 opacity-80 scale-75">
                  <div className="w-12 h-18 rounded border border-zinc-700 bg-zinc-900 shadow-lg relative flex flex-col justify-center items-center">
                    <span className="text-[8px] text-zinc-650 font-mono font-black">X</span>
                  </div>
                  <div className="w-12 h-18 rounded border border-zinc-700 bg-zinc-900 shadow-lg relative flex flex-col justify-center items-center">
                    <span className="text-[8px] text-zinc-650 font-mono font-black">X</span>
                  </div>
                </div>

                {botMelds['bot_1'] && botMelds['bot_1'].length > 0 && (
                  <div className="mt-1 max-h-16 overflow-y-auto w-full space-y-1">
                    {botMelds['bot_1'].map((meld, meldIdx) => (
                      <div key={meldIdx} className="text-[8.5px] bg-green-950/50 border border-green-800 p-0.5 text-green-300 truncate font-mono">
                        {meld.map((c) => c.label).join('-')}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* BOT 3: RIGHT HANDED SEAT SIDE */}
              <div className="flex flex-col items-end gap-1 p-2 bg-zinc-950/40 border border-zinc-850 max-w-[150px] relative shrink-0" style={{ transform: 'translate3d(0, 0, 20px)' }}>
                <div className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase text-cyan-400 mb-1">
                  Bot 3: VORTEX
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                </div>
                <div className="text-[10px] text-zinc-550 font-bold mb-1 font-mono">
                  Cards: {players[3]?.hand.length} Hand
                </div>

                {/* Visual stacked card deck representing right opponent */}
                <div className="flex -space-x-12 opacity-80 scale-75">
                  <div className="w-12 h-18 rounded border border-zinc-700 bg-zinc-900 shadow-lg relative flex flex-col justify-center items-center">
                    <span className="text-[8px] text-zinc-650 font-mono font-black">X</span>
                  </div>
                  <div className="w-12 h-18 rounded border border-zinc-700 bg-zinc-900 shadow-lg relative flex flex-col justify-center items-center">
                    <span className="text-[8px] text-zinc-650 font-mono font-black">X</span>
                  </div>
                </div>

                {botMelds['bot_3'] && botMelds['bot_3'].length > 0 && (
                  <div className="mt-1 max-h-16 overflow-y-auto w-full space-y-1 text-right">
                    {botMelds['bot_3'].map((meld, meldIdx) => (
                      <div key={meldIdx} className="text-[8.5px] bg-cyan-950/50 border border-cyan-800 p-0.5 text-cyan-300 truncate font-mono">
                        {meld.map((c) => c.label).join('-')}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* BOT STATUS TEXT SPINNER HUD */}
            {botThinking && (
              <div className="absolute top-1/3 left-1/2 -translate-x-1/2 z-40 bg-zinc-950 px-4 py-3 border border-zinc-800 animate-bounce text-center flex flex-col items-center">
                <RefreshCw className="w-5 h-5 text-lime-400 animate-spin mb-1.5" />
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">{botStatusText}</span>
              </div>
            )}

            {/* DECLARE MELDMEN BOARD */}
            {userMelds.length > 0 && (
              <div className="w-full bg-zinc-950/80 border border-zinc-850 p-3 mb-4 rounded-lg relative z-30 flex flex-col gap-2 shadow" style={{ transform: 'translate3d(0, 0, 35px)' }}>
                <span className="text-[9px] text-lime-400 font-extrabold uppercase tracking-widest flex items-center gap-1 border-b border-zinc-900 pb-1">
                  <Award size={10} />
                  YOUR DECLARED MELDS ({userMelds.length})
                </span>
                <div className="flex flex-wrap gap-4">
                  {userMelds.map((meldGroup, gIdx) => (
                    <div key={gIdx} className="bg-zinc-900/90 border border-zinc-750 p-1.5 flex gap-1 rounded">
                      {meldGroup.map((c) => (
                        <div key={c.id} className="text-xs font-black italic text-zinc-300 bg-zinc-950 px-2 py-0.5 border border-zinc-800 flex items-center gap-1.5 select-none">
                          <span>{c.label}</span>
                          <span>{c.suit === 'spades' ? '⚔️' : c.suit === 'hearts' ? '❤️' : c.suit === 'diamonds' ? '♦️' : '♣️'}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* USER PLAYER BOTTOM PANEL (Interactive workspace) */}
            <div className="w-full mt-4 flex flex-col items-center relative z-40" style={{ transform: 'translate3d(0, 0, 50px)' }}>
              
              {/* Turn indicator ribbon */}
              <div className={`px-4 py-1.5 mb-2 skew-x-[-8deg] flex items-center gap-2 text-xs font-black uppercase tracking-wider ${
                currentPlayerIdx === 0 ? 'bg-lime-400 text-black animate-pulse shadow-md shadow-lime-400/20' : 'bg-zinc-950/90 text-zinc-500 border border-zinc-850'
              }`}>
                <span className="block skew-x-[8deg] flex items-center gap-1.5">
                  <Activity size={12} />
                  {currentPlayerIdx === 0 ? `YOUR TURN [Phase is: ${turnPhase.toUpperCase()}]` : `${players[currentPlayerIdx]?.name || 'BOT'} IS PLAYING...`}
                </span>
              </div>

              {/* Action levers (Form Meld, Activate Anomaly skill) */}
              <div className="flex gap-2.5 mb-4 max-w-xl w-full flex-wrap justify-center">
                {currentPlayerIdx === 0 && turnPhase === 'action' && (
                  <button
                    id="btn_form_meld"
                    onClick={attemptUserMeld}
                    disabled={selectedHandIds.length === 0}
                    className={`py-2 px-6 font-black text-xs uppercase tracking-widest skew-x-[-8deg] flex items-center gap-1.5 transition ${
                      selectedHandIds.length >= 3
                        ? 'bg-lime-400 text-black hover:-translate-y-0.5 active:scale-95 cursor-pointer'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="block skew-x-[8deg] flex items-center gap-1">
                      <Plus size={14} />
                      FORM MELD ({selectedHandIds.length})
                    </span>
                  </button>
                )}

                {/* Passive Ability Lever */}
                {currentPlayerIdx === 0 && (
                  <button
                    id="btn_special_active_ability"
                    onClick={activateInteractiveAbility}
                    disabled={abilityUsedThisTurn}
                    className={`py-2 px-6 font-black text-xs uppercase tracking-widest skew-x-[-8deg] flex items-center gap-1.5 transition ${
                      !abilityUsedThisTurn
                        ? 'bg-amber-400 text-black hover:-translate-y-0.5 active:scale-95 cursor-pointer shadow-lg shadow-amber-400/15'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-650 cursor-not-allowed'
                    }`}
                  >
                    <span className="block skew-x-[8deg] flex items-center gap-1">
                      <Zap size={14} />
                      {activeCharacter.abilityName} [ACTIVATE]
                    </span>
                  </button>
                )}
                
                {/* Sort hand utility */}
                <button
                  id="btn_sort_hand"
                  onClick={() => {
                    sound.playHoverChime();
                    setPlayers((prev) => {
                      const copy = [...prev];
                      copy[0].hand = [...copy[0].hand].sort((a, b) => a.value - b.value || a.suit.localeCompare(b.suit));
                      return copy;
                    });
                    addLog('Sorted your cards inside workspace by value.');
                  }}
                  className="py-2 px-4 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-[10px] font-black uppercase text-zinc-300 skew-x-[-6deg] flex items-center gap-1 shadow cursor-pointer"
                >
                  <span className="block skew-x-[6deg] flex items-center gap-1">
                    Sort Hand
                  </span>
                </button>
              </div>

              {/* Hand cards display list */}
              <div className="w-full flex justify-center items-end min-h-[140px] py-2">
                <div className="flex flex-wrap items-end justify-center -space-x-4 max-w-full px-4 mb-2">
                  {players[0]?.hand.map((card) => {
                    const isSelected = selectedHandIds.includes(card.id);
                    return (
                      <Card4D
                        key={card.id}
                        card={card}
                        isSelected={isSelected}
                        onClick={() => handleSelectCard(card.id)}
                        isPlayable={currentPlayerIdx === 0}
                      />
                    );
                  })}
                </div>
              </div>

              {/* User discard instruction or button bar */}
              {currentPlayerIdx === 0 && turnPhase === 'action' && selectedHandIds.length === 1 && (
                <div className="mt-1 animate-pulse">
                  <button
                    id="btn_discard_trigger_direct"
                    onClick={() => handleUserDiscard(selectedHandIds[0])}
                    className="py-2.5 px-6 bg-red-600 hover:bg-red-500 border border-red-700 text-white font-black text-xs uppercase tracking-widest skew-x-[-8deg] flex items-center gap-1 shadow-md shadow-red-600/15 cursor-pointer"
                  >
                    <span className="block skew-x-[8deg] flex items-center gap-1">
                      <Trash2 size={13} />
                      DISCARD CHOSEN CARD
                    </span>
                  </button>
                </div>
              )}

            </div>

          </div>
        </section>

        {/* RIGHT COLUMN: DETAILED GAME console HUD / GAME RULE EXCHANGER */}
        <section className="lg:col-span-3 flex flex-col justify-between bg-zinc-900/30 backdrop-blur-md border border-zinc-803 p-4 gap-4 overflow-hidden">
          
          {/* PLAYER LOADOUT MATRICES */}
          <div className="bg-zinc-950/80 border border-zinc-850 p-4">
            <span className="text-[10px] text-lime-400 font-extrabold uppercase tracking-widest flex items-center gap-1 border-b border-zinc-900 pb-1.5 mb-3">
              <Trophy size={11} className="text-lime-400" />
              TABLE SCORE MATRIX
            </span>

            <div className="space-y-2">
              {players.map((p, idx) => {
                const isActiveSeat = currentPlayerIdx === idx;
                return (
                  <div 
                    key={p.id} 
                    className={`p-2.5 flex justify-between items-center bg-zinc-900 border ${
                      isActiveSeat ? 'border-lime-400 bg-zinc-950' : 'border-zinc-850 opacity-90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span 
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: p.avatarColor }}
                        />
                        <span className="text-xs font-black uppercase text-zinc-200">{p.name.split(' ')[0]}</span>
                      </div>
                      <p className="text-[9px] text-zinc-550 font-bold uppercase mt-0.5 tracking-wider font-mono">
                        {p.hand.length} Cards Remaining
                      </p>
                    </div>

                    <div className="text-right">
                      {/* point assessment */}
                      <span className="text-xs font-mono font-bold text-zinc-300">
                        {p.points} <span className="text-[9px] text-zinc-500 font-medium font-sans">VAL</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Guide line explanation */}
            <p className="text-[9px] text-zinc-500 mt-3 leading-relaxed">
              *Tujuan Remi: Bentuk tumpukan kelompok Rummy (Meld) untuk mengurangi nilai VAL. Nilai VAL terkecil akan memenangkan putaran saat set deck habis!
            </p>
          </div>

          {/* ACTIVE SKILLS MANUAL SPEC SHEET */}
          <div className="bg-zinc-950/80 border border-zinc-850 p-4 shrink-0">
            <div className="text-[10px] text-lime-400 font-extrabold uppercase tracking-widest flex items-center gap-1 border-b border-zinc-900 pb-1.5 mb-2">
              <Zap size={11} />
              DIMENSION SIGNATURE SUMMARY
            </div>

            <div className="flex items-start gap-3">
              <div 
                className="w-10 h-10 flex items-center justify-center font-black text-lg italic uppercase tracking-tighter text-black shrink-0"
                style={{ backgroundColor: activeCharacter.color }}
              >
                {activeCharacter.avatarSymbol}
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 leading-none">Passive Ability</p>
                <h4 className="text-xs font-extrabold uppercase text-white mt-1 mb-1">{activeCharacter.abilityName}</h4>
                <p className="text-[10px] text-zinc-500 leading-relaxed font-semibold">
                  {activeCharacter.abilityDesc}
                </p>
              </div>
            </div>
          </div>

          {/* CHRONOLOGICAL SYSTEM LOGS CONSOLE */}
          <div className="bg-zinc-950/90 border border-zinc-850 p-4 flex-grow flex flex-col justify-between max-h-[220px]">
            <span className="text-[10px] text-zinc-500 font-extrabold uppercase tracking-widest border-b border-zinc-900 pb-1.5 mb-2 block">
              SYSTEM LIVE TELEMETRY
            </span>
            
            <div className="flex-grow overflow-y-auto space-y-1.5 text-[10px] font-mono leading-relaxed max-h-[140px] pr-1.5 scrolling-box">
              {logs.map((log, lIdx) => (
                <div key={lIdx} className="text-zinc-400 flex items-start gap-1">
                  <span className="text-lime-450 animate-pulse shrink-0">⚡</span>
                  <span>{log}</span>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-zinc-650">No logging records yet. Execute draw pile moves!</div>
              )}
            </div>
          </div>

        </section>

      </main>

    </div>
  );
}
