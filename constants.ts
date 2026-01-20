
import { Role, MissionType, Mission, MapData } from './types';

export const ROLE_GOALS = {
  [Role.MAFIA]: "Eliminate non-Mafia players until you have equal or greater numbers.",
  [Role.DOCTOR]: "Protect players from Mafia attacks during the night.",
  [Role.DETECTIVE]: "Investigate players at night to reveal their allegiance.",
  [Role.CIVILIAN]: "Find and eliminate all Mafia members through voting during the day."
};

export const AVATAR_DATA = [
  { id: 'av1', url: 'https://picsum.photos/seed/p1/200', price: 0 },
  { id: 'av2', url: 'https://picsum.photos/seed/p2/200', price: 0 },
  { id: 'av3', url: 'https://picsum.photos/seed/p3/200', price: 100 },
  { id: 'av4', url: 'https://picsum.photos/seed/p4/200', price: 200 },
  { id: 'av5', url: 'https://picsum.photos/seed/p5/200', price: 300 },
  { id: 'av6', url: 'https://picsum.photos/seed/p6/200', price: 500 },
  { id: 'av7', url: 'https://picsum.photos/seed/p7/200', price: 800 },
  { id: 'av8', url: 'https://picsum.photos/seed/p8/200', price: 1000 },
  { id: 'av9', url: 'https://picsum.photos/seed/p9/200', price: 1500 },
  { id: 'av10', url: 'https://picsum.photos/seed/p10/200', price: 2500 },
];

export const MAPS_DATA: MapData[] = [
  { id: 'map1', name: 'Haunted Obsidian Castle', price: 0, adsRequired: 0, scariness: 'High', thumbnail: 'https://images.unsplash.com/photo-1519074063912-ad2fe3f5190a?q=80&w=1200' },
  { id: 'map2', name: 'Whispering Hollow', price: 2000, adsRequired: 5, scariness: 'Low', thumbnail: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?q=80&w=800' },
  { id: 'map3', name: 'Dead Man\'s Point', price: 2500, adsRequired: 6, scariness: 'Low', thumbnail: 'https://images.unsplash.com/photo-1505533321630-975218a5f66f?q=80&w=800' },
  { id: 'map4', name: 'Mansion of Shadows', price: 3000, adsRequired: 8, scariness: 'Medium', thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800' },
  { id: 'map5', name: 'Forgotten Asylum', price: 4000, adsRequired: 9, scariness: 'High', thumbnail: 'https://images.unsplash.com/photo-1516053303027-24bf5aa6cc1c?q=80&w=800' },
];

export const AVATARS = AVATAR_DATA.map(a => a.url);
export const SYSTEM_ID = 'SYSTEM';

export const MISSION_TEMPLATES = [
  { type: MissionType.WIN_GAME, description: "Secure victory for your side", goal: 1, reward: 100 },
  { type: MissionType.PLAY_GAME, description: "Complete matches in the dark city", goal: 3, reward: 50 },
  { type: MissionType.SURVIVE_NIGHT, description: "Live through the night as a Civilian", goal: 2, reward: 30 },
  { type: MissionType.VOTE_CORRECT, description: "Identify a Mafia member during voting", goal: 1, reward: 60 },
];

export const generateDailyMissions = (): Mission[] => {
  return MISSION_TEMPLATES.map((t, idx) => ({
    id: `mission-${Date.now()}-${idx}`,
    ...t,
    progress: 0,
    completed: false
  }));
};
