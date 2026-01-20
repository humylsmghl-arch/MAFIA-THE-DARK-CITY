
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
  
  const prompt = `
    Identity: ${cpuPlayer.name}. Role: ${cpuPlayer.role} (Keep this secret if Mafia).
    Current Phase: Discussion. Day: ${gameState.dayNumber}.
    This is your message #${messageCount + 1} of 5.
    
    STRICT INSTRUCTIONS:
    1. Generate ONE short horror-themed sentence (max 15 words).
    2. Explicitly defend yourself (state you are NOT Mafia/Innocent).
    3. Accuse someone from: ${playerDetails}.
    4. Be unique. Use chilling metaphors.
    
    Recent Chat:
    ${recentHistory}
    
    Write your unique message:
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.9,
        maxOutputTokens: 60,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text.trim().replace(/^["']|["']$/g, '');
  } catch (error) {
    return `${cpuPlayer.name} stares into the void, pointing a trembling finger at the shadows.`;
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
