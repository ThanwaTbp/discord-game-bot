import "dotenv/config";
import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { data as playCommandData, execute as executePlayCommand } from "./commands/play.js";
import { handleLobbyInteraction, isLobbyInteraction } from "./interactions/lobby.js";

const { DISCORD_TOKEN } = process.env;

if (!DISCORD_TOKEN) {
  console.error("ขาด env variable กรุณาตั้งค่า DISCORD_TOKEN ในไฟล์ .env");
  process.exit(1);
}

// ใช้ intent เดียวคือ Guilds เพราะทำงานผ่าน slash command + component เท่านั้น
// ไม่จำเป็นต้องอ่าน message content
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const commands = new Map([[playCommandData.name, { data: playCommandData, execute: executePlayCommand }]]);

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot พร้อมทำงานแล้ว: ล็อกอินเป็น ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = commands.get(interaction.commandName);
      if (!command) return;
      await command.execute(interaction);
      return;
    }

    if (isLobbyInteraction(interaction)) {
      await handleLobbyInteraction(interaction);
      return;
    }
  } catch (error) {
    console.error("เกิดข้อผิดพลาดขณะจัดการ interaction:", error);

    const errorReply = { content: "เกิดข้อผิดพลาด ลองใหม่อีกครั้ง", flags: MessageFlags.Ephemeral };
    try {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorReply);
      } else {
        await interaction.reply(errorReply);
      }
    } catch (replyError) {
      console.error("ตอบกลับ error message ไม่สำเร็จ:", replyError);
    }
  }
});

client.login(DISCORD_TOKEN);
