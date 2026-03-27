import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { google } from "googleapis";
import cookieParser from "cookie-parser";
import crypto from "crypto";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.APP_URL ? `${process.env.APP_URL}/auth/callback` : "http://localhost:3000/auth/callback"
  );

  // Auth Routes
  app.get("/api/auth/url", (req, res) => {
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: [
        "https://www.googleapis.com/auth/drive.file",
        "https://www.googleapis.com/auth/userinfo.profile",
        "https://www.googleapis.com/auth/userinfo.email",
      ],
      prompt: "consent",
    });
    res.json({ url });
  });

  app.get("/auth/callback", async (req, res) => {
    const { code } = req.query;
    try {
      const { tokens } = await oauth2Client.getToken(code as string);
      
      // In a real app, we'd store this in a database linked to a session
      // For this applet, we'll use a secure cookie to store the refresh token
      res.cookie("google_tokens", JSON.stringify(tokens), {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });

      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error("Auth error:", error);
      res.status(500).send("Authentication failed");
    }
  });

  app.get("/api/auth/status", (req, res) => {
    const tokens = req.cookies.google_tokens;
    res.json({ isAuthenticated: !!tokens });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie("google_tokens");
    res.json({ success: true });
  });

  // Drive API Routes
  const getDrive = (tokens: any) => {
    const client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    client.setCredentials(tokens);
    return google.drive({ version: "v3", auth: client });
  };

  app.get("/api/drive/files", async (req, res) => {
    const tokensStr = req.cookies.google_tokens;
    if (!tokensStr) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const drive = getDrive(JSON.parse(tokensStr));
      const response = await drive.files.list({
        q: "mimeType='application/json' and name contains 'aether_notes_'",
        fields: "files(id, name, modifiedTime)",
      });
      res.json(response.data.files);
    } catch (error) {
      res.status(500).json({ error: "Failed to list files" });
    }
  });

  app.get("/api/drive/file/:id", async (req, res) => {
    const tokensStr = req.cookies.google_tokens;
    if (!tokensStr) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const drive = getDrive(JSON.parse(tokensStr));
      const response = await drive.files.get({
        fileId: req.params.id,
        alt: "media",
      });
      res.json(response.data);
    } catch (error) {
      res.status(500).json({ error: "Failed to get file" });
    }
  });

  app.post("/api/drive/save", async (req, res) => {
    const tokensStr = req.cookies.google_tokens;
    if (!tokensStr) return res.status(401).json({ error: "Unauthorized" });
    
    const { id, name, content } = req.body;
    
    try {
      const drive = getDrive(JSON.parse(tokensStr));
      const media = {
        mimeType: "application/json",
        body: JSON.stringify(content),
      };

      if (id) {
        await drive.files.update({
          fileId: id,
          media: media,
        });
        res.json({ id });
      } else {
        const response = await drive.files.create({
          requestBody: {
            name: `aether_notes_${name}.json`,
            mimeType: "application/json",
          },
          media: media,
        });
        res.json({ id: response.data.id });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to save file" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
