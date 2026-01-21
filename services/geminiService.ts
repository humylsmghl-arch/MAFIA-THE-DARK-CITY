
import { GoogleGenAI, Type } from "@google/genai";
import { Player, Role, Message, GameState } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getCPUDecision = async (
  cpuPlayer: Player,
  gameState: GameState,
  history: Message[],
  restrictedTargets?: string[]
): Promise<string> => {
  const alivePlayers = gameState.players.filter(p => p.isAlive && p.id !== cpuPlayer.id);
  const eligibleTargets = restrictedTargets 
    ? alivePlayers.filter(p => restrictedTargets.includes(p.id))
    : alivePlayers;
  
  const targetNames = eligibleTargets.map(p => `${p.name} (ID: ${p.id})`).join(", ");

  const prompt = `
    Role: ${cpuPlayer.role}. Goal: ${cpuPlayer.role === Role.MAFIA ? 'Eliminate town' : 'Find Mafia'}.
    Phase: ${gameState.phase}. Targets: ${targetNames}.
    Recent: ${history.slice(-3).map(m => m.text).join(". ")}
    Respond ONLY with the EXACT ID of your target. No other text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.1,
        maxOutputTokens: 5,
        thinkingConfig: { thinkingBudget: 0 }
      },
    });

    const result = response.text.trim();
    const target = eligibleTargets.find(p => result.includes(p.id))?.id || eligibleTargets[0].id;
    return target;
  } catch (error) {
    return eligibleTargets[0].id;
  }
};

export const getCPUMessage = async (
  cpuPlayer: Player,
  gameState: GameState,
  history: Message[],
  messageCount: number
): Promise<string> => {
  const others = gameState.players.filter(p => p.isAlive && p.id !== cpuPlayer.id);
  const playerDetails = others.map(p => `${p.name}`).join(", ");
  const recentHistory = history.slice(-15).map(m => `[${m.senderName}]: ${m.text}`).join("\n");
  
  // Choose a random personality archetype for the message
  const archetypes = [
    "Paranoid and stuttering",
    "Coldly logical and evidence-based",
    "Aggressive and finger-pointing",
    "Quiet, observational, and suspicious",
    "Over-defensive and anxious",
    "The 'team-leader' who wants everyone to coordinate",
    "A skeptic who doubts everyone's claims"
  ];
  const archetype = archetypes[Math.floor(Math.random() * archetypes.length)];

  const prompt = `
    Identity: ${cpuPlayer.name}. 
    Archetype: ${archetype}.
    Real Role: ${cpuPlayer.role} (KEEP THIS SECRET IF MAFIA, ACT LIKE A SCARED INNOCENT).
    Current Phase: Discussion. Day: ${gameState.dayNumber}.
    Message #${messageCount + 1} of 2.

    CRITICAL INSTRUCTIONS:
    1. DYNAMIC PERSONALITY: Use the specified archetype: "${archetype}".
    2. TWO LINES: You MUST generate EXACTLY TWO distinct sentences (lines) per message.
       - Line 1: A unique proof of innocence or defense explaining why you are NOT Mafia.
       - Line 2: A unique suspicion directed at another player from: ${playerDetails}.
    3. NO REPETITION: The lines MUST be new. Do not repeat arguments, logic, or phrasing used previously in this chat.
    4. HUMAN VIBES: Use natural language, hesitations (uh, ...), or strong emotions appropriate for your archetype.
    5. NO REVEALS: Do not reveal specific power roles like Doctor or Detective directly.
    
    Recent Chat History:
    ${recentHistory}
    
    Generate EXACTLY TWO lines of unique dialogue:
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.9,
        maxOutputTokens: 100,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text.trim().replace(/^["']|["']$/g, '');
  } catch (error) {
    return `Look, I've just been keeping my head down and trying to survive this nightmare. I don't like how ${others[0]?.name || 'someone'} is looking at me though.`;
  }
};

export const getGameNarration = async (events: string): Promise<string> => {
  const prompt = `You are a dark, cinematic horror narrator for a Mafia game. Summarize these night events into a chilling, atmospheric 1-2 sentence story. Mention the cold shadows and the graveyard setting. Outcome: ${events}`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        maxOutputTokens: 100,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text.trim();
  } catch (error) {
    return events;
  }
};
