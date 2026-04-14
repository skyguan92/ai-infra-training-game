export const TILE_SIZE = 32;
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 640;
export const PLAYER_SPEED = 120;
export const NPC_INTERACT_DISTANCE = 48;

export interface NPCConfig {
  role: string;
  name: string;
  title: string;
  x: number;
  y: number;
  color: number;
}

export const NPC_CONFIGS: NPCConfig[] = [
  { role: 'tech_expert', name: 'Chen Wei', title: 'Tech Expert', x: 160, y: 200, color: 0x4488ff },
  { role: 'analyst', name: 'Zhang Yue', title: 'Analyst', x: 280, y: 200, color: 0xff8844 },
  { role: 'product_manager', name: 'Liu Fang', title: 'Product Mgr', x: 400, y: 200, color: 0x44ff88 },
  { role: 'account_manager', name: 'Zhao Ming', title: 'Account Mgr', x: 520, y: 200, color: 0xff44ff },
  { role: 'director', name: 'Wang Lei', title: 'Director', x: 640, y: 200, color: 0xffdd44 },
];

// Room definitions for the office
export const ROOMS = {
  teamRoom: { x: 50, y: 100, width: 400, height: 200, label: 'Team Room', color: 0x1a2a3a },
  researchLab: { x: 510, y: 100, width: 400, height: 200, label: 'Research Lab', color: 0x1a3a2a },
  meetingRoom: { x: 280, y: 370, width: 400, height: 200, label: 'Meeting Room', color: 0x2a1a3a },
};
