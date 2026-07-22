import "dotenv/config";
import { REST, Routes } from "discord.js";
import { data as playCommand } from "./commands/play.js";

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error("ขาด env variable กรุณาตั้งค่า DISCORD_TOKEN, CLIENT_ID, GUILD_ID ในไฟล์ .env");
  process.exit(1);
}

const commands = [playCommand.toJSON()];
const rest = new REST().setToken(DISCORD_TOKEN);

try {
  console.log(`กำลัง deploy ${commands.length} slash command(s) ไปที่ guild ${GUILD_ID}...`);

  const deployedCommands = await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), {
    body: commands,
  });

  console.log(`Deploy สำเร็จ ${deployedCommands.length} command(s)`);
} catch (error) {
  console.error("Deploy ล้มเหลว:", error);
  process.exit(1);
}
