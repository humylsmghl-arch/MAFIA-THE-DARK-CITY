
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Player, Role, Phase, NightSubPhase, Message, GameState, GameMode, GameSettings, UserProfile 
} from './types';
import { AVATARS, SYSTEM_ID, AVATAR_DATA, generateDailyMissions, MAPS_DATA } from './constants';
import { getCPUMessage, getGameNarration, getCPUDecision } from './services/geminiService';
import { audioService } from './services/audioService';
import GameManager from './components/GameManager';
import PlayerCard from './components/PlayerCard';
import Lobby from './components/Lobby';
import RoleReveal from './components/RoleReveal';
import AHBadge from './components/AHBadge';
import Store from './components/Store';

const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [showStore, setShowStore] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isMuted, setIsMuted] = useState(audioService.getMuteState());
  const [inputMessage, setInputMessage] = useState('');
  
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('mafia_user_profile_pro_v3');
    if (saved) return JSON.parse(saved);
    
    return {
      name: '',
      age: 0,
      gender: 'Male',
      ahBalance: 0,
      unlockedAvatars: [AVATAR_DATA[0].url],
      missions: generateDailyMissions(),
      lastMissionRefresh: Date.now(),
      isAdFree: true,
      mafiaFriendsUnlocked: true,
      unlockedMaps: [MAPS_DATA[0].id],
      mapAdProgress: {}
    };
  });

  const [isProfileComplete, setIsProfileComplete] = useState(!!userProfile.name && userProfile.age > 0);
  const lastRewardedGameRef = useRef<string | null>(null);

  useEffect(() => {
    localStorage.setItem('mafia_user_profile_pro_v3', JSON.stringify(userProfile));
  }, [userProfile]);

  const [gameState, setGameState] = useState<GameState>({
    players: [],
    phase: Phase.LOBBY,
    dayNumber: 0,
    messages: [],
    nightActions: {},
    votes: {},
    settings: {
      playerCount: 8,
      narratorPersonality: 'Cinematic',
      dayTimerSeconds: 90,
      selectedMapId: 'map1'
    },
    cpuChatCounts: {}
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.messages]);

  const currentVoteCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(gameState.votes).forEach((targetId: string) => {
      counts[targetId] = (counts[targetId] || 0) + 1;
    });
    return counts;
  }, [gameState.votes]);

  const addMessage = useCallback((text: string, senderName: string = 'SYSTEM', senderId: string = SYSTEM_ID) => {
    const newMessage: Message = {
      id: Math.random().toString(36).substr(2, 9),
      senderId,
      senderName,
      text,
      timestamp: Date.now()
    };
    setGameState(prev => ({ ...prev, messages: [...prev.messages, newMessage] }));
  }, []);

  const checkWinConditions = useCallback((players: Player[]): 'Mafia' | 'Civilians' | null => {
    const alivePlayers = players.filter(p => p.isAlive);
    const mafia = alivePlayers.filter(p => p.role === Role.MAFIA);
    const civilians = alivePlayers.filter(p => p.role !== Role.MAFIA);

    if (mafia.length === 0) return 'Civilians';
    if (mafia.length >= civilians.length) return 'Mafia';
    return null;
  }, []);

  const resolveNight = useCallback(async (actions: GameState['nightActions']) => {
    const { mafiaTarget, doctorTarget } = actions;
    let killedId = null;
    let eventSummary = "";

    if (mafiaTarget && mafiaTarget !== doctorTarget) {
      killedId = mafiaTarget;
      audioService.play('kill');
      const victim = gameState.players.find(p => p.id === killedId);
      eventSummary = `The shadows moved last night. ${victim?.name} was brutally murdered by the Mafia.`;
    } else if (mafiaTarget && mafiaTarget === doctorTarget) {
      audioService.play('save');
      const victim = gameState.players.find(p => p.id === mafiaTarget);
      eventSummary = `The Mafia moved to strike ${victim?.name}, but the Doctor saved them just in time. No blood was spilled tonight.`;
    } else {
      eventSummary = "A heavy silence fell over the graveyard. The night was cold, but remarkably, no one was claimed by the darkness.";
    }

    const narration = await getGameNarration(eventSummary);
    addMessage(narration);

    const updatedPlayers = gameState.players.map(p => p.id === killedId ? { ...p, isAlive: false } : p);
    const winner = checkWinConditions(updatedPlayers);
    
    if (!winner) {
      setGameState(prev => ({ 
        ...prev, 
        players: updatedPlayers, 
        phase: Phase.DISCUSSION, 
        discussionTimer: 60, 
        nightActions: {}, 
        cpuChatCounts: {} 
      }));
      setIsChatOpen(true);
    } else {
      setGameState(prev => ({ ...prev, players: updatedPlayers, phase: Phase.GAME_OVER, winner }));
    }
  }, [gameState.players, addMessage, checkWinConditions]);

  const handleNightTransition = useCallback((currentActions?: GameState['nightActions']) => {
    setGameState(prev => {
      const actions = currentActions || prev.nightActions;
      if (prev.nightSubPhase === NightSubPhase.MAFIA_TURN) {
        return { ...prev, nightSubPhase: NightSubPhase.DOCTOR_TURN, nightTimer: 10 };
      } else if (prev.nightSubPhase === NightSubPhase.DOCTOR_TURN) {
        return { ...prev, nightSubPhase: NightSubPhase.DETECTIVE_TURN, nightTimer: 10 };
      } else if (prev.nightSubPhase === NightSubPhase.DETECTIVE_TURN) {
        // Night is over, resolve immediately
        setTimeout(() => resolveNight(actions), 0);
        return { ...prev, phase: Phase.DAY, nightSubPhase: undefined, nightTimer: undefined };
      }
      return prev;
    });
  }, [resolveNight]);

  const handleNightAction = useCallback((targetId: string) => {
    setGameState(prev => {
      const actions = { ...prev.nightActions };
      if (prev.nightSubPhase === NightSubPhase.MAFIA_TURN) actions.mafiaTarget = targetId;
      if (prev.nightSubPhase === NightSubPhase.DOCTOR_TURN) actions.doctorTarget = targetId;
      if (prev.nightSubPhase === NightSubPhase.DETECTIVE_TURN) actions.detectiveTarget = targetId;
      
      // Delay transition slightly for UX
      setTimeout(() => handleNightTransition(actions), 500);
      return { ...prev, nightActions: actions };
    });
  }, [handleNightTransition]);

  // Automated CPU Night Actions
  useEffect(() => {
    if (gameState.phase === Phase.NIGHT && gameState.nightSubPhase) {
      const currentPlayer = gameState.players.find(p => p.isSelf);
      const isOurTurn = 
        (gameState.nightSubPhase === NightSubPhase.MAFIA_TURN && currentPlayer?.role === Role.MAFIA) ||
        (gameState.nightSubPhase === NightSubPhase.DOCTOR_TURN && currentPlayer?.role === Role.DOCTOR) ||
        (gameState.nightSubPhase === NightSubPhase.DETECTIVE_TURN && currentPlayer?.role === Role.DETECTIVE);

      if (!isOurTurn || !currentPlayer?.isAlive) {
        const timer = setTimeout(async () => {
          const alivePlayers = gameState.players.filter(p => p.isAlive);
          let targetId = '';

          if (gameState.nightSubPhase === NightSubPhase.MAFIA_TURN) {
            // 80% chance for CPU Mafia to successfully kill someone
            if (Math.random() < 0.8) {
              const cpuMafia = alivePlayers.find(p => p.role === Role.MAFIA && p.isCPU);
              if (cpuMafia) {
                targetId = await getCPUDecision(cpuMafia, gameState, gameState.messages);
              }
            }
          } else if (gameState.nightSubPhase === NightSubPhase.DOCTOR_TURN) {
            // Low chance (approx 20%) for CPU Doctor to successfully save the right person
            if (Math.random() < 0.2) {
              const cpuDoc = alivePlayers.find(p => p.role === Role.DOCTOR && p.isCPU);
              if (cpuDoc) {
                targetId = await getCPUDecision(cpuDoc, gameState, gameState.messages);
              }
            } else {
              // Doctor chooses random or misses
              targetId = ''; 
            }
          } else if (gameState.nightSubPhase === NightSubPhase.DETECTIVE_TURN) {
            const cpuDet = alivePlayers.find(p => p.role === Role.DETECTIVE && p.isCPU);
            if (cpuDet) {
              targetId = await getCPUDecision(cpuDet, gameState, gameState.messages);
            }
          }

          handleNightAction(targetId);
        }, 2000);
        return () => clearTimeout(timer);
      }
    }
  }, [gameState.phase, gameState.nightSubPhase, gameState.players, handleNightAction]);

  const resolveVotes = useCallback(async () => {
    let eliminationMessage = "";
    
    setGameState(prev => {
      const finalVotes = { ...prev.votes };
      const alivePlayers = prev.players.filter(p => p.isAlive);

      alivePlayers.forEach(p => {
        if (p.isCPU && !finalVotes[p.id]) {
          const targets = alivePlayers.filter(t => t.id !== p.id);
          if (targets.length > 0) {
            const randomTarget = targets[Math.floor(Math.random() * targets.length)];
            finalVotes[p.id] = randomTarget.id;
          }
        }
      });

      const voteCounts: Record<string, number> = {};
      Object.values(finalVotes).forEach((targetId: string) => {
        voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
      });

      let maxVotes = 0;
      let eliminatedId: string | null = null;
      let tied = false;

      Object.entries(voteCounts).forEach(([id, count]) => {
        if (count > maxVotes) {
          maxVotes = count; eliminatedId = id; tied = false;
        } else if (count === maxVotes) tied = true;
      });

      if (tied && mode === GameMode.CPU) {
        const tiedIds = Object.entries(voteCounts)
          .filter(([_, count]) => count === maxVotes)
          .map(([id]) => id);
        eliminatedId = tiedIds[Math.floor(Math.random() * tiedIds.length)];
        tied = false;
      }

      let updatedPlayers = [...prev.players];
      if (eliminatedId && !tied) {
        const victim = prev.players.find(p => p.id === eliminatedId);
        updatedPlayers = prev.players.map(pl => pl.id === eliminatedId ? { ...pl, isAlive: false } : pl);
        audioService.play('vote');
        eliminationMessage = `The town's verdict is sealed in blood. ${victim?.name} was cast out into the eternal night. They were a ${victim?.role}.`;
      } else {
        eliminationMessage = "The town remains paralyzed by indecision. No consensus was reached, and the shadows grow longer as another day ends.";
      }

      setTimeout(() => addMessage(eliminationMessage), 100);

      const winner = checkWinConditions(updatedPlayers);
      if (!winner) {
        return {
          ...prev,
          players: updatedPlayers,
          phase: Phase.NIGHT,
          nightSubPhase: NightSubPhase.MAFIA_TURN,
          nightTimer: 10,
          dayNumber: prev.dayNumber + 1,
          votes: {},
          cpuChatCounts: {}
        };
      } else {
        return { ...prev, players: updatedPlayers, phase: Phase.GAME_OVER, winner };
      }
    });
  }, [checkWinConditions, addMessage, mode]);

  useEffect(() => {
    if (gameState.phase === Phase.DISCUSSION) {
      const cpuChatInterval = setInterval(() => {
        setGameState(current => {
          if (current.phase !== Phase.DISCUSSION) {
            clearInterval(cpuChatInterval);
            return current;
          }
          const aliveCPUs = current.players.filter(p => p.isAlive && p.isCPU);
          const cpuToTalk = aliveCPUs.find(cpu => (current.cpuChatCounts?.[cpu.id] || 0) < 5);
          
          if (cpuToTalk) {
            const count = current.cpuChatCounts?.[cpuToTalk.id] || 0;
            getCPUMessage(cpuToTalk, current, current.messages, count).then(text => addMessage(text, cpuToTalk.name, cpuToTalk.id));
            return {
              ...current,
              cpuChatCounts: { ...(current.cpuChatCounts || {}), [cpuToTalk.id]: count + 1 }
            };
          }
          return current;
        });
      }, 2500);
      return () => clearInterval(cpuChatInterval);
    }
  }, [gameState.phase, addMessage]);

  useEffect(() => {
    let interval: any;
    if (gameState.phase === Phase.NIGHT && gameState.nightTimer! > 0) {
      interval = setInterval(() => setGameState(prev => ({ ...prev, nightTimer: prev.nightTimer! - 1 })), 1000);
    } else if (gameState.phase === Phase.NIGHT && gameState.nightTimer === 0) {
      handleNightTransition();
    }
    
    if (gameState.phase === Phase.DISCUSSION && gameState.discussionTimer! > 0) {
      interval = setInterval(() => setGameState(prev => ({ ...prev, discussionTimer: prev.discussionTimer! - 1 })), 1000);
    } else if (gameState.phase === Phase.DISCUSSION && gameState.discussionTimer === 0) {
      addMessage("The time for talk has ended. The truth remains elusive, but a choice must be made. VOTING BEGINS NOW.");
      setGameState(prev => ({ ...prev, phase: Phase.VOTING, votingTimer: 20, discussionTimer: undefined }));
    }
    
    if (gameState.phase === Phase.VOTING && gameState.votingTimer! > 0) {
      interval = setInterval(() => setGameState(prev => ({ ...prev, votingTimer: prev.votingTimer! - 1 })), 1000);
    } else if (gameState.phase === Phase.VOTING && gameState.votingTimer === 0) resolveVotes();
    
    return () => clearInterval(interval);
  }, [gameState.phase, gameState.nightTimer, gameState.votingTimer, gameState.discussionTimer, handleNightTransition, resolveVotes, addMessage]);

  const handleLobbyStart = (settings: GameSettings, userName: string, participants: {name: string, avatar: string}[] = []) => {
    audioService.initialize();
    audioService.play('ui_click');
    const players: Player[] = [{ 
      id: 'me', name: userProfile.name || userName || 'Infiltrator', role: Role.CIVILIAN, isAlive: true, isCPU: false, avatar: userProfile.unlockedAvatars[0], isSelf: true, age: userProfile.age, gender: userProfile.gender
    }];
    participants.forEach((p, i) => players.push({ id: `human-${i}`, name: p.name, role: Role.CIVILIAN, isAlive: true, isCPU: false, avatar: p.avatar }));
    
    while (players.length < settings.playerCount) {
      const idx = players.length;
      players.push({ id: `cpu-${idx}`, name: `Resident ${idx}`, role: Role.CIVILIAN, isAlive: true, isCPU: true, avatar: AVATARS[idx % AVATARS.length] });
    }
    
    const pool: Role[] = [Role.MAFIA, Role.DOCTOR, Role.DETECTIVE];
    while (pool.length < settings.playerCount) pool.push(Role.CIVILIAN);
    const shuffledRoles = [...pool].sort(() => Math.random() - 0.5);
    players.forEach(p => { 
      const role = shuffledRoles.pop(); 
      if (role) p.role = role; 
    });
    setGameState(prev => ({ 
      ...prev, players, phase: Phase.ROLE_REVEAL, dayNumber: 1, settings, messages: [], nightActions: {}, votes: {}, cpuChatCounts: {}
    }));
  };

  const restartGame = () => {
    audioService.play('ui_click');
    lastRewardedGameRef.current = null;
    const currentPlayersCount = gameState.settings.playerCount;
    const pool: Role[] = [Role.MAFIA, Role.DOCTOR, Role.DETECTIVE];
    while (pool.length < currentPlayersCount) pool.push(Role.CIVILIAN);
    const shuffledRoles = [...pool].sort(() => Math.random() - 0.5);

    setGameState(prev => {
      const updatedPlayers = prev.players.map(p => {
        const role = shuffledRoles.pop();
        return { ...p, isAlive: true, role: role || Role.CIVILIAN };
      });

      return {
        ...prev,
        players: updatedPlayers,
        phase: Phase.ROLE_REVEAL,
        dayNumber: 1,
        messages: [],
        nightActions: {},
        votes: {},
        winner: undefined,
        cpuChatCounts: {}
      };
    });
  };

  const resetGame = () => {
    audioService.play('ui_click');
    setMode(null);
    lastRewardedGameRef.current = null;
    setGameState({ 
      players: [], phase: Phase.LOBBY, dayNumber: 0, messages: [], nightActions: {}, votes: {}, 
      settings: { playerCount: 8, narratorPersonality: 'Cinematic', dayTimerSeconds: 90, selectedMapId: 'map1' },
      cpuChatCounts: {}
    });
  };

  const toggleMute = () => {
    const newState = audioService.toggleMute();
    setIsMuted(newState);
  };

  const currentMap = MAPS_DATA.find(m => m.id === gameState.settings.selectedMapId) || MAPS_DATA[0];
  const currentPlayer = gameState.players.find(p => p.isSelf);

  const startHorrorAudio = () => {
    audioService.initialize();
    audioService.forcePlayBGM();
  };

  const handleAvatarPurchase = (avatarUrl: string, price: number) => {
    setUserProfile(prev => ({
      ...prev,
      ahBalance: prev.ahBalance - price,
      unlockedAvatars: [...prev.unlockedAvatars, avatarUrl]
    }));
  };

  const playHover = () => audioService.play('ui_hover');
  const playClick = () => audioService.play('ui_click');

  if (!mode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 overflow-hidden relative bg-[#010101] selection:bg-red-600/30" onClick={startHorrorAudio}>
        <div className="horror-bg-overlay"></div>
        <div className="fixed inset-0 pointer-events-none">
          <img src="https://images.unsplash.com/photo-1509248961158-e54f6934749c?q=80&w=1600" className="w-full h-full object-cover opacity-30 grayscale blur-[2px]" alt="graveyard" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/80"></div>
        </div>
        <div className="horror-specter">
          <div className="eye"><div className="blood-stream"></div><div className="blood-drip"></div></div>
          <div className="eye"><div className="blood-stream" style={{ animationDelay: '1s' }}></div><div className="blood-drip" style={{ animationDelay: '2.5s' }}></div></div>
        </div>
        <div className="fixed top-8 left-8 z-50"><AHBadge balance={userProfile.ahBalance} /></div>
        <div className="fixed top-8 right-8 z-50 flex items-center gap-4">
          <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); toggleMute(); playClick(); }} className="w-12 h-12 rounded-full bg-zinc-900/80 border border-zinc-800 flex items-center justify-center text-zinc-400">
            <i className={`fa-solid ${isMuted ? 'fa-volume-xmark' : 'fa-volume-high'}`}></i>
          </button>
          <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); setShowStore(true); playClick(); }} className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center text-white shadow-xl hover:scale-110 active:scale-95 transition-all">
            <i className="fa-solid fa-store text-2xl"></i>
          </button>
        </div>
        {showStore && <Store userProfile={userProfile} onPurchase={handleAvatarPurchase} onIAPPurchase={() => {}} onClose={() => { setShowStore(false); playClick(); }} />}
        <div className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center py-10 animate-in fade-in zoom-in duration-700">
          <div className="relative mb-10">
            <h1 className="text-7xl md:text-9xl font-black italic text-red-600 tracking-tighter uppercase drop-shadow-[0_0_30px_rgba(220,38,38,0.7)] scale-110">MAFIA</h1>
            <h2 className="text-4xl md:text-6xl font-black italic text-zinc-100 uppercase tracking-tighter mt-[-15px] drop-shadow-lg opacity-80">DARK CITY</h2>
            <p className="text-zinc-500 uppercase tracking-[0.5em] text-[10px] font-black mt-4 animate-pulse">Your Fate is Written in Blood</p>
          </div>
          {!isProfileComplete ? (
            <div className="w-full max-w-md bg-zinc-900/90 border-2 border-red-950 p-8 rounded-[3rem] backdrop-blur-3xl shadow-[0_0_100px_rgba(153,27,27,0.1)]">
              <h3 className="text-2xl font-serif italic text-white mb-6">Create Your Profile</h3>
              <div className="space-y-4 text-left">
                <div>
                  <label className="block text-[10px] uppercase font-black tracking-widest text-zinc-500 mb-2 ml-2">Codename</label>
                  <input type="text" placeholder="Who are you?" className="w-full bg-black border border-zinc-800 p-4 rounded-2xl focus:border-red-600 outline-none text-white transition-all font-bold" value={userProfile.name} onMouseEnter={playHover} onChange={(e) => setUserProfile({...userProfile, name: e.target.value})} />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-[10px] uppercase font-black tracking-widest text-zinc-500 mb-2 ml-2">Age</label>
                    <input type="number" placeholder="Years" onMouseEnter={playHover} className="w-full bg-black border border-zinc-800 p-4 rounded-2xl focus:border-red-600 outline-none text-white transition-all font-bold" value={userProfile.age || ''} onChange={(e) => setUserProfile({...userProfile, age: parseInt(e.target.value) || 0})} />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] uppercase font-black tracking-widest text-zinc-500 mb-2 ml-2">Gender</label>
                    <select onMouseEnter={playHover} className="w-full bg-black border border-zinc-800 p-4 rounded-2xl focus:border-red-600 outline-none text-white transition-all appearance-none font-bold" value={userProfile.gender} onChange={(e) => setUserProfile({...userProfile, gender: e.target.value as 'Male' | 'Female'})} >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>
                <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); playClick(); if(userProfile.name && userProfile.age > 0) setIsProfileComplete(true); }} className="w-full py-4 mt-4 bg-red-600 text-white font-black rounded-2xl uppercase tracking-widest hover:bg-red-700 transition-all active:scale-95 shadow-lg shadow-red-900/40" >Confirm Identity</button>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-sm space-y-4 mb-16 animate-in slide-in-from-bottom-6">
              <div className="p-4 bg-zinc-900/50 border border-red-950/40 rounded-3xl mb-4 flex items-center justify-between backdrop-blur-sm">
                <div className="text-left">
                   <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">Active Operative</p>
                   <p className="text-white font-serif italic text-lg">{userProfile.name}, {userProfile.gender} ({userProfile.age})</p>
                </div>
                <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); playClick(); setIsProfileComplete(false); }} className="text-[10px] text-red-600 font-bold hover:underline uppercase">Edit</button>
              </div>
              <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); playClick(); setMode(GameMode.FRIENDS); }} className="w-full py-5 bg-zinc-100 text-black rounded-2xl font-black hover:bg-white transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-95"><i className="fa-solid fa-users"></i> Play with Friends</button>
              <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); playClick(); setMode(GameMode.ONLINE); }} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black hover:bg-red-700 transition-all shadow-xl shadow-red-900/40 uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-95"><i className="fa-solid fa-globe"></i> Play Online</button>
              <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); playClick(); setMode(GameMode.CPU); }} className="w-full py-5 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-2xl font-black hover:bg-zinc-800 transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-95"><i className="fa-solid fa-microchip"></i> Play with CPU</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (gameState.phase === Phase.LOBBY && mode) return <Lobby mode={mode} userProfile={userProfile} onStart={handleLobbyStart} onCancel={() => { playClick(); setMode(null); }} onUpdateProfile={setUserProfile} />;
  if (gameState.phase === Phase.ROLE_REVEAL && currentPlayer) return <RoleReveal role={currentPlayer.role} onConfirm={() => { playClick(); setGameState(prev => ({ ...prev, phase: Phase.NIGHT, nightSubPhase: NightSubPhase.MAFIA_TURN, nightTimer: 10 })); }} />;

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-white font-sans overflow-hidden" onClick={startHorrorAudio}>
      <div className="horror-bg-overlay"></div>
      <div className="fixed inset-0 pointer-events-none">
         <img src={currentMap.thumbnail} className="w-full h-full object-cover opacity-30 grayscale scale-110 blur-sm" alt="bg" />
      </div>
      <header className="relative z-20 flex items-center justify-between p-6 border-b border-zinc-800/50 backdrop-blur-md bg-black/40">
        <div className="flex items-center gap-4">
           <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center shadow-lg"><i className="fa-solid fa-mask text-2xl"></i></div>
           <div><h1 className="text-xl font-serif italic font-bold">{currentMap.name}</h1><p className="text-[10px] text-red-500 font-black uppercase tracking-widest">Day {gameState.dayNumber} • {gameState.phase}</p></div>
        </div>
        <div className="flex items-center gap-4">
          <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); toggleMute(); playClick(); }} className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500"><i className={`fa-solid ${isMuted ? 'fa-volume-xmark' : 'fa-volume-high'}`}></i></button>
          <button onMouseEnter={playHover} onClick={(e) => { e.stopPropagation(); resetGame(); }} className="px-6 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-black uppercase tracking-widest text-zinc-400 hover:text-white transition-all">Quit</button>
        </div>
      </header>
      <main className="relative z-10 flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
             {gameState.players.map(p => (
               <PlayerCard 
                key={p.id} 
                player={p} 
                voteCount={gameState.phase === Phase.VOTING ? currentVoteCounts[p.id] : undefined}
                isTargeted={gameState.phase === Phase.VOTING && gameState.votes[currentPlayer?.id || ''] === p.id} 
                onClick={() => { if (gameState.phase === Phase.VOTING && currentPlayer?.isAlive && !gameState.votes[currentPlayer.id]) { playClick(); setGameState(prev => ({ ...prev, votes: { ...prev.votes, [currentPlayer!.id]: p.id } })); } }} 
              />
             ))}
           </div>
        </div>
        <aside className="w-full md:w-[450px] bg-black/80 backdrop-blur-2xl border-l border-zinc-800/50 flex flex-col shadow-2xl">
          <div className="p-6 border-b border-zinc-800/30">
            <GameManager gameState={gameState} handleNightAction={handleNightAction} handleSpeech={() => {}} addMessage={addMessage} handleNightTransition={handleNightTransition} />
          </div>
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className={`flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar ${!isChatOpen ? 'hidden' : ''}`}>
               {gameState.messages.map(m => (
                 <div key={m.id} className={`flex flex-col ${m.senderId === SYSTEM_ID ? 'items-center' : m.senderId === currentPlayer?.id ? 'items-end' : 'items-start'}`}>
                    <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500 mb-1">{m.senderName}</span>
                    <div className={`max-w-[85%] px-4 py-2 rounded-2xl text-xs ${m.senderId === SYSTEM_ID ? 'bg-zinc-900/50 border border-zinc-800 text-zinc-400 italic text-center' : m.senderId === currentPlayer?.id ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-100 border border-zinc-700'}`}>{m.text}</div>
                 </div>
               ))}
               <div ref={chatEndRef} />
            </div>
            {isChatOpen && gameState.phase === Phase.DISCUSSION && currentPlayer?.isAlive && (
              <div className="p-6 bg-black/40 border-t border-zinc-800/50">
                <div className="flex gap-3">
                  <input onMouseEnter={playHover} type="text" placeholder="Speak your truth..." className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 text-xs focus:border-red-600 outline-none" value={inputMessage} onChange={(e) => setInputMessage(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && inputMessage.trim()) { playClick(); addMessage(inputMessage, currentPlayer.name, currentPlayer.id); setInputMessage(''); } }} />
                  <button onClick={() => { if (inputMessage.trim()) { playClick(); addMessage(inputMessage, currentPlayer.name, currentPlayer.id); setInputMessage(''); } }} className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center hover:bg-red-700 transition-all"><i className="fa-solid fa-paper-plane"></i></button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>
      {gameState.phase === Phase.GAME_OVER && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/98 backdrop-blur-2xl animate-in fade-in">
           <div className="max-w-md w-full text-center space-y-8 p-12 rounded-[3.5rem] bg-zinc-900 border-2 border-red-900/50 shadow-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-t from-red-950/20 to-transparent"></div>
              <div className="relative z-10">
                <i className={`fa-solid ${gameState.winner === 'Mafia' ? 'fa-skull-crossbones text-red-600' : 'fa-trophy text-emerald-500'} text-8xl mb-4 drop-shadow-[0_0_20px_rgba(220,38,38,0.5)] animate-pulse`}></i>
                <h2 className="text-5xl font-serif italic font-bold mb-2 uppercase tracking-tighter">{gameState.winner ? `${gameState.winner} Victory` : 'Mutual Annihilation'}</h2>
                <p className="text-zinc-500 text-[10px] uppercase tracking-widest font-black mb-10">The city of chronicles has spoken.</p>
                <div className="space-y-4">
                  <button onClick={restartGame} onMouseEnter={playHover} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-red-700 transition-all shadow-xl shadow-red-900/30">Play Again</button>
                  <button onClick={resetGame} onMouseEnter={playHover} className="w-full py-5 bg-zinc-800 text-zinc-400 rounded-2xl font-black uppercase tracking-widest text-xs hover:text-white transition-all border border-zinc-700">Main Menu</button>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
