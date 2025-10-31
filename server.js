import express from "express";
import fetch from "node-fetch";
import sqlite3 from "sqlite3";
import { open } from "sqlite";

const app = express();
const PORT = 3000;

// Database setup
const db = await open({
  filename: "./database.db",
  driver: sqlite3.Database
});
await db.exec("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT, email TEXT)");

// Thông tin app Discord của bạn
const CLIENT_ID = "1432420350343385271";
const CLIENT_SECRET = "Mj8R7u4QXO0_QbxnnNF2wG7Zgpzen2sH";
const REDIRECT_URI = "http://localhost:3000/auth/discord/callback";

// Trang chủ
app.get("/", (req, res) => {
  res.send('<a href="/auth/discord">Login with Discord</a>');
});

// Bước 1: Redirect đến Discord
app.get("/auth/discord", (req, res) => {
  const url = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=identify%20email`;
  res.redirect(url);
});

// Bước 2: Discord redirect về /callback với code
app.get("/auth/discord/callback", async (req, res) => {
  const code = req.query.code;

  // Đổi code -> access_token
  const params = new URLSearchParams();
  params.append("client_id", CLIENT_ID);
  params.append("client_secret", CLIENT_SECRET);
  params.append("grant_type", "authorization_code");
  params.append("redirect_uri", REDIRECT_URI);
  params.append("code", code);

  const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    body: params,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  const tokenData = await tokenResponse.json();

  // Lấy thông tin user từ Discord
  const userResponse = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const userData = await userResponse.json();

  // Lưu vào database
  await db.run("INSERT OR REPLACE INTO users (id, username, email) VALUES (?, ?, ?)",
    [userData.id, userData.username, userData.email || null]);

  res.send(`<h1>Xin chào, ${userData.username}!</h1><p>Đăng nhập thành công 🎉</p>`);
});

app.listen(PORT, () => console.log(`✅ Server chạy tại http://localhost:${PORT}`));
