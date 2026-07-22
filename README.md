# Discord Game Bot — ชวนเพื่อนเล่นเกม

Discord bot สำหรับชวนเพื่อนเล่นเกม ใช้ slash command `/play` เลือกเกม + แท็กเพื่อน แล้ว bot จะโพสต์ embed ห้องเชิญพร้อมปุ่มให้กดเข้าร่วม/ไม่ว่าง แบบเรียลไทม์

## ฟีเจอร์หลัก

- `/play` เลือกเกมจากลิสต์ยอดนิยม (Valorant, Dota 2, RoV, LoL, CS2, Minecraft, Among Us, Genshin) หรือพิมพ์ชื่อเกมเอง
- แท็กเพื่อนได้ 2 ทาง: วาง `@mention` ในช่อง `players` (ไม่จำกัดจำนวน) และ/หรือใช้ User Select Menu หลังโพสต์ห้อง (สูงสุด 25 คนต่อครั้งตามข้อจำกัดของ Discord แต่กดเพิ่มได้เรื่อย ๆ)
- Embed สวยงาม สีตามเกม มีไอคอน แสดงผู้ชวน รายชื่อคนที่ถูกเชิญ และคนที่เข้าร่วมแล้วแบบเรียลไทม์
- ปุ่ม "เข้าร่วม ✅" / "ไม่ว่าง ❌" ให้ทุกคนกดได้ และปุ่ม "ปิดรับ 🔒" เฉพาะผู้ชวน (host) เท่านั้น

## ขั้นตอนติดตั้ง

### 1. สร้างแอปใน Discord Developer Portal

1. เข้า https://discord.com/developers/applications แล้วกด **New Application**
2. ไปที่แท็บ **Bot** → กด **Reset Token** เพื่อคัดลอก Bot Token (เก็บไว้ใช้เป็น `DISCORD_TOKEN`)
3. ไปที่แท็บ **General Information** → คัดลอก **Application ID** (ใช้เป็น `CLIENT_ID`)
4. หาไอดี Guild (server) ที่จะทดสอบ โดยเปิด Developer Mode ใน Discord (User Settings → Advanced) แล้วคลิกขวาที่ไอคอนเซิร์ฟเวอร์ → **Copy Server ID** (ใช้เป็น `GUILD_ID`)

### 2. เชิญ bot เข้าเซิร์ฟเวอร์

ไปที่แท็บ **OAuth2 → URL Generator** เลือก:

- **Scopes**: `bot`, `applications.commands`
- **Bot Permissions**: อย่างน้อย `Send Messages`, `Embed Links`, `Use Slash Commands`, `Read Message History`

คัดลอก URL ที่ได้แล้วเปิดในเบราว์เซอร์เพื่อเชิญ bot เข้าเซิร์ฟเวอร์ของคุณ

### 3. ตั้งค่า environment variables

```bash
cp .env.example .env
```

แก้ไฟล์ `.env` ใส่ค่า:

```
DISCORD_TOKEN=โทเคนบอทของคุณ
CLIENT_ID=application id ของบอท
GUILD_ID=id ของเซิร์ฟเวอร์ที่ใช้ทดสอบ
```

### 4. ติดตั้ง dependencies และรัน bot

```bash
npm install
npm run deploy   # ลงทะเบียน slash command /play กับ guild ที่กำหนด
npm start        # เริ่มรัน bot
```

หลังจากนั้นไปที่เซิร์ฟเวอร์ Discord แล้วพิมพ์ `/play` ได้เลย

## หมายเหตุสำคัญ

- **State ของห้อง (lobby) เก็บไว้ใน memory เท่านั้น** (`Map` ใน `src/interactions/lobby.js`) หากรีสตาร์ท bot ข้อมูลห้องที่เปิดไว้ทั้งหมดจะหายไป (ปุ่มในข้อความเก่าจะกดไม่ได้ผลจนกว่าจะเปิดห้องใหม่) หากต้องการ persistent state ให้พิจารณาเชื่อมต่อฐานข้อมูล เช่น SQLite/Redis เพิ่มเติมในอนาคต
- สำหรับรันแบบ 24/7 ในการใช้งานจริง แนะนำให้ deploy บน **Oracle Cloud Free Tier** (VM แบบ Always Free) แล้วใช้ process manager เช่น `pm2` หรือ `systemd` เพื่อคง bot ให้ทำงานตลอดเวลาและ auto-restart เมื่อ crash

## โครงสร้างโปรเจค

```
discord-game-bot/
  package.json
  .env.example
  .gitignore
  README.md
  config.js               # รายชื่อเกม + สี + ไอคอน
  src/
    index.js              # entry point, login และ route interaction
    deploy-commands.js    # ลงทะเบียน slash command
    commands/
      play.js             # คำสั่ง /play
    interactions/
      lobby.js            # เก็บ state ห้อง + จัดการปุ่ม/select menu
    ui/
      embed.js            # สร้าง embed และ components ของห้อง
```
