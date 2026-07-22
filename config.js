// รายชื่อเกมยอดนิยมที่ให้เลือกใน /play (name = แสดงผล, value = ค่าที่ส่งกลับมา)
// color เป็นเลขฐาน 16 (hex int) สำหรับใช้กับ EmbedBuilder.setColor()
export const GAMES = [
  { name: "Valorant", value: "valorant", emoji: "🔫", color: 0xff4655 },
  { name: "Rainbow Six Siege", value: "rainbow6", emoji: "🔫", color: 0xff4655 },
  { name: "Dota 2", value: "dota2", emoji: "🛡️", color: 0xa32423 },
  { name: "RoV (Arena of Valor)", value: "rov", emoji: "⚔️", color: 0xf2a900 },
  { name: "League of Legends", value: "lol", emoji: "🏆", color: 0x0ac8b9 },
  { name: "CS2", value: "cs2", emoji: "💣", color: 0xde9b35 },
  { name: "Minecraft", value: "minecraft", emoji: "⛏️", color: 0x62b52b },
  { name: "Among Us", value: "amongus", emoji: "🚀", color: 0xc51111 },
  { name: "Genshin Impact", value: "genshin", emoji: "⚡", color: 0x9ad2e0 },
];

// ตัวเลือกพิเศษสำหรับให้ผู้ใช้พิมพ์ชื่อเกมเอง (free-text)
export const CUSTOM_GAME_VALUE = "custom";

// สีเริ่มต้น ใช้ตอนหาสีของเกมไม่เจอ (เช่น custom game)
export const DEFAULT_COLOR = 0x5865f2;

// ไอคอนเริ่มต้นสำหรับเกมที่ผู้ใช้พิมพ์เอง
export const DEFAULT_EMOJI = "🎮";

/**
 * หาข้อมูลเกม (name/emoji/color) จาก value ที่เก็บไว้ใน lobby
 * ถ้าเป็น custom game จะคืนชื่อที่ผู้ใช้พิมพ์เองพร้อมสี/ไอคอนเริ่มต้น
 */
export function resolveGameInfo(gameValue, customGameName) {
  if (gameValue === CUSTOM_GAME_VALUE) {
    return {
      name: customGameName?.trim() || "เกมอื่น ๆ",
      emoji: DEFAULT_EMOJI,
      color: DEFAULT_COLOR,
    };
  }

  const matchedGame = GAMES.find((game) => game.value === gameValue);
  if (matchedGame) {
    return { name: matchedGame.name, emoji: matchedGame.emoji, color: matchedGame.color };
  }

  return { name: gameValue, emoji: DEFAULT_EMOJI, color: DEFAULT_COLOR };
}
