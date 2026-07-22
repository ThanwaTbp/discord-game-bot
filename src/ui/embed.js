import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  UserSelectMenuBuilder,
} from "discord.js";

/**
 * สร้าง embed แสดงสถานะห้องเชิญเล่นเกม
 * @param {object} lobby - lobby state จาก src/interactions/lobby.js
 * @param {import("discord.js").Client} client
 */
export function buildLobbyEmbed(lobby, client) {
  const hostUser = client.users.cache.get(lobby.hostId);
  const hostDisplayName = hostUser?.username ?? "ผู้ชวน";
  const hostAvatarUrl = hostUser?.displayAvatarURL({ size: 256 }) ?? undefined;

  const invitedMentions = formatMentionList(lobby.invitedPlayerIds);
  const joinedMentions = formatMentionList(lobby.joinedPlayerIds);
  const declinedMentions = formatMentionList(lobby.declinedPlayerIds ?? new Set());

  const embed = new EmbedBuilder()
    .setColor(lobby.gameColor)
    .setTitle(`${lobby.gameEmoji} ชวนเล่น ${lobby.gameName}!`)
    .setAuthor({ name: hostDisplayName, iconURL: hostAvatarUrl })
    .setThumbnail(hostAvatarUrl ?? null)
    .addFields(
      { name: "🎮 เกม", value: `${lobby.gameEmoji} ${lobby.gameName}`, inline: true },
      { name: "👑 ผู้ชวน", value: `<@${lobby.hostId}>`, inline: true },
      { name: "​", value: "​", inline: true },
      { name: "📨 ชวนไว้", value: invitedMentions, inline: false },
      {
        name: `✅ เข้าร่วมแล้ว (${lobby.joinedPlayerIds.size})`,
        value: joinedMentions,
        inline: false,
      },
      {
        name: `❌ ไม่ว่าง (${(lobby.declinedPlayerIds ?? new Set()).size})`,
        value: declinedMentions,
        inline: false,
      }
    )
    .setFooter({ text: lobby.isClosed ? "บาร์โฮสปิดรับแล้ว 🔒" : "กดปุ่มด้านล่างเพื่อตอบรับคำเชิญ" })
    .setTimestamp();

  return embed;
}

/** แปลง Set ของ user id ให้เป็นข้อความ mention คั่นด้วยขึ้นบรรทัดใหม่ หรือ "—" ถ้าไม่มี */
function formatMentionList(playerIdSet) {
  if (playerIdSet.size === 0) return "—";
  return [...playerIdSet].map((playerId) => `<@${playerId}>`).join("\n");
}

/**
 * สร้าง ActionRow ทั้งหมดของห้อง: User Select Menu + ปุ่ม เข้าร่วม/ไม่ว่าง (ไม่มีปิดรับ — host ใช้ ephemeral)
 * ถ้า lobby ปิดแล้วจะ disable ทุก component
 * @param {object} lobby
 */
export function buildLobbyComponents(lobby) {
  const isDisabled = lobby.isClosed;

  const addPlayersSelectMenu = new UserSelectMenuBuilder()
    .setCustomId("lobby_add_players")
    .setPlaceholder(isDisabled ? "ปิดรับแล้ว" : "เพิ่มเพื่อนที่จะชวน...")
    .setMinValues(0)
    .setMaxValues(25)
    .setDisabled(isDisabled);

  const joinButton = new ButtonBuilder()
    .setCustomId("lobby_join")
    .setLabel("เข้าร่วม ✅")
    .setStyle(ButtonStyle.Success)
    .setDisabled(isDisabled);

  const declineButton = new ButtonBuilder()
    .setCustomId("lobby_decline")
    .setLabel("ไม่ว่าง ❌")
    .setStyle(ButtonStyle.Danger)
    .setDisabled(isDisabled);

  const selectMenuRow = new ActionRowBuilder().addComponents(addPlayersSelectMenu);
  const buttonRow = new ActionRowBuilder().addComponents(joinButton, declineButton);

  return [selectMenuRow, buttonRow];
}

/**
 * ปุ่มปิดรับเฉพาะ host — ใส่ในข้อความ ephemeral หลัง /play (คนอื่นในช่องไม่เห็น)
 * @param {object} lobby
 */
export function buildHostCloseComponents(lobby) {
  if (lobby.isClosed) {
    return [];
  }

  const closeButton = new ButtonBuilder()
    .setCustomId(`lobby_close:${lobby.messageId}`)
    .setLabel("ปิดรับ 🔒")
    .setStyle(ButtonStyle.Secondary);

  return [new ActionRowBuilder().addComponents(closeButton)];
}
