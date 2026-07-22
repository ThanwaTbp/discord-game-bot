import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { CUSTOM_GAME_VALUE, GAMES, resolveGameInfo } from "../../config.js";
import { createLobby } from "../interactions/lobby.js";
import { buildHostCloseComponents, buildLobbyComponents, buildLobbyEmbed } from "../ui/embed.js";

// regex ดึง user id ทั้งหมดจากข้อความ mention ที่ผู้ใช้วางมา เช่น "<@123> <@!456>"
const MENTION_ID_REGEX = /<@!?(\d+)>/g;

export const data = new SlashCommandBuilder()
  .setName("play")
  .setDescription("ชวนเพื่อนเล่นเกม")
  .addStringOption((option) =>
    option
      .setName("game")
      .setDescription("เลือกเกมที่จะเล่น")
      .setRequired(true)
      .addChoices(
        ...GAMES.map((game) => ({ name: game.name, value: game.value })),
        { name: "อื่น ๆ (พิมพ์เอง)", value: CUSTOM_GAME_VALUE }
      )
  )
  .addStringOption((option) =>
    option
      .setName("custom_game")
      .setDescription('ชื่อเกม (ใช้ตอนเลือก "อื่น ๆ" เท่านั้น)')
      .setRequired(false)
  )
  .addStringOption((option) =>
    option
      .setName("players")
      .setDescription("วาง @mention เพื่อนที่จะชวน (วางได้หลายคน ไม่จำกัดจำนวน)")
      .setRequired(false)
  );

/** ดึง user id ทั้งหมดออกจากข้อความ mention ที่ผู้ใช้วางมา (กันซ้ำด้วย Set) */
function parseMentionedPlayerIds(rawPlayersText) {
  if (!rawPlayersText) return [];

  const mentionedPlayerIds = new Set();
  for (const match of rawPlayersText.matchAll(MENTION_ID_REGEX)) {
    mentionedPlayerIds.add(match[1]);
  }
  return [...mentionedPlayerIds];
}

export async function execute(interaction) {
  const gameValue = interaction.options.getString("game", true);
  const customGameName = interaction.options.getString("custom_game");
  const rawPlayersText = interaction.options.getString("players");

  const gameInfo = resolveGameInfo(gameValue, customGameName);
  const invitedPlayerIds = parseMentionedPlayerIds(rawPlayersText);

  // ต้อง mention ใน content เท่านั้นถึงจะ ping แจ้งเตือนจริง (mention ใน embed ไม่ ping)
  const pingContent = buildPingContent(invitedPlayerIds, gameInfo.name);

  // โพสต์ข้อความก่อนเพื่อให้ได้ message id มาใช้เป็นคีย์เก็บ state
  const replyMessage = await interaction.reply({
    content: pingContent,
    allowedMentions: { users: invitedPlayerIds },
    fetchReply: true,
  });

  const lobby = createLobby({
    messageId: replyMessage.id,
    hostId: interaction.user.id,
    gameName: gameInfo.name,
    gameEmoji: gameInfo.emoji,
    gameColor: gameInfo.color,
    invitedPlayerIds,
  });

  const embed = buildLobbyEmbed(lobby, interaction.client);
  const components = buildLobbyComponents(lobby);

  // ห้ามส่ง content ตรงนี้ (แม้แต่ "") เพราะจะลบ ping mention ที่ตอบกลับไปแล้วทิ้ง
  await interaction.editReply({ embeds: [embed], components });

  await interaction.followUp({
    content: "คุณเป็นผู้ชวน — กดปิดรับเมื่อไม่ต้องการรับคนเพิ่ม (ข้อความนี้เห็นเฉพาะคุณ)",
    components: buildHostCloseComponents(lobby),
    flags: MessageFlags.Ephemeral,
  });
}

/** สร้างข้อความ content สำหรับ ping ผู้ถูกเชิญจริง ๆ (mention ต้องอยู่ใน content ถึงจะแจ้งเตือน) */
function buildPingContent(invitedPlayerIds, gameName) {
  if (invitedPlayerIds.length === 0) {
    return `🎮 เปิดห้องชวนเล่น ${gameName}!`;
  }

  const pingText = invitedPlayerIds.map((playerId) => `<@${playerId}>`).join(" ");
  return `${pingText} 🎮 ชวนมาเล่น ${gameName}!`;
}
