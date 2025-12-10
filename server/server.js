const path = require("path");
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const livereload = require("livereload");
const connectLivereload = require("connect-livereload");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const app = express();
const PORT = process.env.PORT || 4000;
const SESSION_SECRET = process.env.SESSION_SECRET;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL ||
  `http://localhost:${PORT}/auth/google/callback`;
const IS_PROD = process.env.NODE_ENV === "production";
const publicPath = path.join(__dirname, "..");
const LR_PORT = process.env.LR_PORT || 35731;

if (!SESSION_SECRET || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  throw new Error(
    "Faltan variables de entorno: SESSION_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET."
  );
}

// Almacén sencillo en memoria (sustituir por DB real en producción)
const users = new Map();

// Detrás de proxy (nginx) en producción, habilita trust proxy para que secure funcione.
if (IS_PROD) {
  app.set("trust proxy", 1);
}

// Live reload solo en desarrollo
if (!IS_PROD) {
  const lrServer = livereload.createServer({
    port: LR_PORT,
    exts: ["html", "css", "js"],
    delay: 100,
  });
  lrServer.watch(publicPath);
  app.use(connectLivereload());
}

passport.use(
  new GoogleStrategy(
    {
      clientID: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      callbackURL: GOOGLE_CALLBACK_URL,
    },
    (accessToken, refreshToken, profile, done) => {
      const email = profile.emails?.[0]?.value || "";
      const user = {
        id: profile.id,
        name: profile.displayName,
        email,
        photo: profile.photos?.[0]?.value,
        provider: "google",
        updatedAt: Date.now(),
      };
      users.set(user.id, user);
      return done(null, user);
    }
  )
);

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => done(null, users.get(id) || false));

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 días
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.get(
  "/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/?auth=failed",
  }),
  (req, res) => {
    res.redirect("/");
  }
);

app.post("/auth/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.json({ ok: true });
    });
  });
});

app.get("/api/me", (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return res.json({ user: req.user });
  }
  return res.json({ user: null });
});

// Servir frontend estático
app.use(express.static(publicPath));

// Fallback a index.html para rutas del frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
});
