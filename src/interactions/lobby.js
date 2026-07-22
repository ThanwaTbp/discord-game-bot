import { MessageFlags } from "discord.js";
import { buildLobbyComponents, buildLobbyEmbed } from "../ui/embed.js";

// เก็บ state ของ lobby ทั้งหมดไว้ใน memory คีย์ด้วย message id
// หมายเหตุ: ข้อมูลจะหายเมื่อ restart bot (ดูรายละเอียดใน README)
const lobbyStore = new Map();

/**
 * สร้าง lobby ใหม่แล้วเก็บลง store
 * @param {object} params
 * @param {string} params.messageId - id ของข้อความที่โพสต์ lobby
 * @param {string} params.hostId - id ของผู้ชวน (host)
 * @param {string} params.gameName - ชื่อเกมที่แสดงผล
 * @param {string} params.gameEmoji - อีโมจิของเกม
 * @param {number} params.gameColor - สี embed ของเกม
 * @param {string[]} params.invitedPlayerIds - รายชื่อ id ผู้ถูกเชิญเริ่มต้น
 */
export function createLobby({ messageId, hostId, gameName, gameEmoji, gameColor, invitedPlayerIds }) {
  const lobby = {
    messageId,
    hostId,
    gameName,
    gameEmoji,
    gameColor,
    invitedPlayerIds: new Set(invitedPlayerIds),
    joinedPlayerIds: new Set(),
    declinedPlayerIds: new Set(),
    isClosed: false,
    createdAt: Date.now(),
  };

  lobbyStore.set(messageId, lobby);
  return lobby;
}

export function getLobby(messageId) {
  return lobbyStore.get(messageId);
}

export function deleteLobby(messageId) {
  lobbyStore.delete(messageId);
}

/** เพิ่มผู้เล่นเข้าลิสต์ที่เข้าร่วมแล้ว (กันซ้ำด้วย Set) */
function joinLobby(lobby, playerId) {
  lobby.invitedPlayerIds.add(playerId);
  lobby.joinedPlayerIds.add(playerId);
  lobby.declinedPlayerIds.delete(playerId);
}

/** เอาผู้เล่นออกจากลิสต์เข้าร่วม แล้วใส่ในลิสต์ไม่ว่าง (ไม่ลบออกจากรายชื่อที่ถูกเชิญ) */
function declineLobby(lobby, playerId) {
  lobby.joinedPlayerIds.delete(playerId);
  lobby.declinedPlayerIds.add(playerId);
}

/** เพิ่มผู้ถูกเชิญใหม่จาก User Select Menu โดยไม่ให้ซ้ำ (Set จัดการให้อัตโนมัติ) */
function addInviteesToLobby(lobby, playerIds) {
  for (const playerId of playerIds) {
    lobby.invitedPlayerIds.add(playerId);
  }
}

/** ปิดรับ lobby ป้องกันไม่ให้มีการ join/decline/เพิ่มคนต่อ */
function closeLobby(lobby) {
  lobby.isClosed = true;
}

/**
 * จัดการปุ่ม "เข้าร่วม ✅"
 */
async function onJoin(interaction) {
  const lobby = getLobby(interaction.message.id);
  if (!lobby) {
    return interaction.reply({
      content: "ไม่พบข้อมูลห้องนี้แล้ว (อาจถูกลบหรือ bot เพิ่ง restart)",
      flags: MessageFlags.Ephemeral,
    });
  }

  if (lobby.isClosed) {
    return interaction.reply({
      content: "ห้องนี้ปิดรับผู้เล่นแล้ว",
      flags: MessageFlags.Ephemeral,
    });
  }

  joinLobby(lobby, interaction.user.id);
  await rerenderLobby(interaction, lobby);
}

/**
 * จัดการปุ่ม "ไม่ว่าง ❌"
 */
async function onDecline(interaction) {
  const lobby = getLobby(interaction.message.id);
  if (!lobby) {
    return interaction.reply({
      content: "ไม่พบข้อมูลห้องนี้แล้ว (อาจถูกลบหรือ bot เพิ่ง restart)",
      flags: MessageFlags.Ephemeral,
    });
  }

  if (lobby.isClosed) {
    return interaction.reply({
      content: "ห้องนี้ปิดรับผู้เล่นแล้ว",
      flags: MessageFlags.Ephemeral,
    });
  }

  declineLobby(lobby, interaction.user.id);
  await rerenderLobby(interaction, lobby);
}

/**
 * จัดการปุ่ม "ปิดรับ 🔒" (เฉพาะ host เท่านั้น)
 */
function getLobbyMessageIdFromCloseInteraction(interaction) {
  if (interaction.customId.startsWith("lobby_close:")) {
    return interaction.customId.slice("lobby_close:".length);
  }
  return interaction.message.id;
}

async function onClose(interaction) {
  const lobbyMessageId = getLobbyMessageIdFromCloseInteraction(interaction);
  const lobby = getLobby(lobbyMessageId);
  if (!lobby) {
    return interaction.reply({
      content: "ไม่พบข้อมูลห้องนี้แล้ว (อาจถูกลบหรือ bot เพิ่ง restart)",
      flags: MessageFlags.Ephemeral,
    });
  }

  if (interaction.user.id !== lobby.hostId) {
    return interaction.reply({
      content: "มีแค่ผู้ชวน (host) เท่านั้นที่ปิดรับห้องนี้ได้",
      flags: MessageFlags.Ephemeral,
    });
  }

  closeLobby(lobby);
  await syncLobbyMessage(interaction.client, interaction.channel, lobby);

  if (interaction.message.id === lobby.messageId) {
    await interaction.update({
      embeds: [buildLobbyEmbed(lobby, interaction.client)],
      components: buildLobbyComponents(lobby),
    });
    return;
  }

  await interaction.update({
    content: "🔒 ปิดรับห้องแล้ว",
    components: [],
  });
}

/**
 * จัดการ User Select Menu สำหรับเพิ่มผู้ถูกเชิญเพิ่มหลังโพสต์ห้องแล้ว
 */
async function onAddPlayers(interaction) {
  const lobby = getLobby(interaction.message.id);
  if (!lobby) {
    return interaction.reply({
      content: "ไม่พบข้อมูลห้องนี้แล้ว (อาจถูกลบหรือ bot เพิ่ง restart)",
      flags: MessageFlags.Ephemeral,
    });
  }

  if (lobby.isClosed) {
    return interaction.reply({
      content: "ห้องนี้ปิดรับผู้เล่นแล้ว",
      flags: MessageFlags.Ephemeral,
    });
  }

  // เช็คก่อนเพิ่มว่า id ไหนเป็นคนใหม่จริง ๆ (ยังไม่เคยถูกเชิญมาก่อน) เพื่อเอาไป ping เฉพาะคนใหม่
  const newlyInvitedPlayerIds = interaction.values.filter(
    (playerId) => !lobby.invitedPlayerIds.has(playerId)
  );

  addInviteesToLobby(lobby, interaction.values);
  await rerenderLobby(interaction, lobby);

  // ping เฉพาะคนที่เพิ่งถูกเพิ่มใหม่จริง ๆ (mention ต้องอยู่ใน content ถึงจะ ping แจ้งเตือน ไม่ใช่แค่ใน embed)
  if (newlyInvitedPlayerIds.length > 0) {
    const pingText = newlyInvitedPlayerIds.map((playerId) => `<@${playerId}>`).join(" ");
    await interaction.followUp({
      content: `${pingText} 🎮 ถูกชวนมาเล่น ${lobby.gameName}!`,
      allowedMentions: { users: newlyInvitedPlayerIds },
    });
  }
}

/** แก้ข้อความห้องใน channel ให้ตรง state ล่าสุด (ใช้ตอนปิดรับจาก ephemeral ของ host) */
async function syncLobbyMessage(client, channel, lobby) {
  const lobbyMessage = await channel.messages.fetch(lobby.messageId);
  await lobbyMessage.edit({
    embeds: [buildLobbyEmbed(lobby, client)],
    components: buildLobbyComponents(lobby),
  });
}

/** อัปเดตข้อความ embed + components ให้ตรงกับ state ล่าสุดของ lobby */
async function rerenderLobby(interaction, lobby) {
  const embed = buildLobbyEmbed(lobby, interaction.client);
  const components = buildLobbyComponents(lobby);
  await interaction.update({ embeds: [embed], components });
}

/**
 * เราเตอร์กลางสำหรับ component interaction ที่เกี่ยวกับ lobby
 * เรียกจาก src/index.js เมื่อได้รับ interactionCreate ที่เป็นปุ่ม/select menu ของ lobby
 */
export async function handleLobbyInteraction(interaction) {
  if (interaction.isButton()) {
    switch (interaction.customId) {
      case "lobby_join":
        return onJoin(interaction);
      case "lobby_decline":
        return onDecline(interaction);
      case "lobby_close":
        return onClose(interaction);
      default:
        if (interaction.customId.startsWith("lobby_close:")) {
          return onClose(interaction);
        }
        return;
    }
  }

  if (interaction.isUserSelectMenu() && interaction.customId === "lobby_add_players") {
    return onAddPlayers(interaction);
  }
}

export function isLobbyInteraction(interaction) {
  if (interaction.isButton()) {
    if (interaction.customId === "lobby_join" || interaction.customId === "lobby_decline") {
      return true;
    }
    if (interaction.customId === "lobby_close" || interaction.customId.startsWith("lobby_close:")) {
      return true;
    }
    return false;
  }
  if (interaction.isUserSelectMenu()) {
    return interaction.customId === "lobby_add_players";
  }
  return false;
}
