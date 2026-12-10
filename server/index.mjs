//imports 
import express from "express";
import morgan from "morgan";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

//authentication modules
import session from "express-session";
import passport from "passport";
import LocalStrategy from "passport-local";

//dao functions
import {
  getUser,
  getUserById,
  getThemes,
  getTemplatesByTheme,
  getTemplatePages,
  getBackgroundsByTheme,
  getPublicWraps,
  getPrivateWrapsByAuthorId,
  getWrapById,
  getWrapPages,
  createWrapWithPages,
  isBackgroundInTheme,
} from "./dao.mjs";

//initialize express app
const app = new express();
const port = process.env.PORT || 3001;

// middleware
app.use(morgan("dev")); // logging middleware
app.use(express.json()); // for parsing application/json

// static immagini 
app.use("/images", express.static(path.join(__dirname, "images")));

// CORS con cookie
app.use(
  cors({
    origin: ["http://localhost:5173"],
    optionsSuccessStatus: 200,
    credentials: true,
  })
);


/* AUTHENTICATION */


// Configure Passport  to use the local strategy for username/password authentication
passport.use(new LocalStrategy(async function verify(username, password, cb) {
  const user = await getUser(username, password);
  if (!user)
    return cb(null, false, 'Incorrect username or password.'); // if user not found, return false with error message
  return cb(null, user); // if user found, return user object
}));

// Serialize user information into the session
passport.serializeUser((user, cb) => cb(null, user.id));
// Deserialize user information from the session
passport.deserializeUser(async (id, cb) => {
  try {
    // Retrieve user information from the database
    const user = await getUserById(id);
    return cb(null, user);
  } catch (err) {
    return cb(err);
  }
});

app.use(session({
    secret: process.env.SESSION_SECRET || "a-very-secret-key",
    resave: false, // don't save session if unmodified
    saveUninitialized: false, // don't create session until something stored
    cookie: { httpOnly: true },
  })
);

// Initialize Passport.js
app.use(passport.initialize());
app.use(passport.session());





/*  AUTH ROUTES */

// Middleware: protects routes that require an authenticated session
const isLoggedIn = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next(); // user is authenticated, proceed to the next middleware or route handler
  }
  return res.status(401).json({ error: 'Not authorized.' }); // user is not authenticated
}

// Login: creates the session cookie if credentials are valid
app.post("/api/sessions", (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);

    if (!user) {
      return res.status(401).json({ error: info?.message || "Incorrect username or password." });
    }

    // req.login() actually stores the user in the session
    req.login(user, (err) => {
      if (err) return next(err);
      return res.status(201).json(user);
    });
  })(req, res, next);
});

// Returns current logged user (if any)
app.get("/api/sessions/current", (req, res) => {
  if (req.isAuthenticated()) return res.json(req.user);
  return res.status(401).json({ error: "Not authenticated" });
});

// Logout: clears the session on the server side
app.delete("/api/sessions/current", (req, res) => {
  req.logout(() => res.status(204).end());
});




/*  DATA ROUTES */
// retrieve all themes
app.get("/api/themes", async (req, res) => {
  try {
    res.json(await getThemes());
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});
// retrieve templates for a theme
app.get("/api/templates", async (req, res) => {
  const themeId = Number(req.query.themeId);
  if (!themeId) return res.status(400).json({ error: "themeId required" });
  res.json(await getTemplatesByTheme(themeId));
});
// retrieve template pages
app.get("/api/templates/:id/pages", async (req, res) => {
  const templateId = Number(req.params.id);
  res.json(await getTemplatePages(templateId));
});
// retrieve backgrounds for a theme
app.get("/api/backgrounds", async (req, res) => {
  const themeId = Number(req.query.themeId);
  if (!themeId) return res.status(400).json({ error: "themeId required" });
  res.json(await getBackgroundsByTheme(themeId));
});



/*  WRAPS ROUTES */

// Public: retrieve all wraps
app.get("/api/wraps/public", async (req, res) => {
  res.json(await getPublicWraps());
});

// Private: retrieve wraps for the logged-in user
app.get("/api/wraps/private", isLoggedIn, async (req, res) => {
  res.json(await getPrivateWrapsByAuthorId(req.user.id));
});

// viewer wrap: if public then ok, if private then only owner
app.get("/api/wraps/:id", async (req, res) => {
  const wrapId = Number(req.params.id);
  const wrap = await getWrapById(wrapId);
  if (!wrap) return res.status(404).json({ error: "Not found" });

  const isOwner = req.isAuthenticated() && req.user?.id === wrap.authorId;
  const isPublic = wrap.visibility === "public";
  if (!isPublic && !isOwner) return res.status(403).json({ error: "Forbidden" });

  const pages = await getWrapPages(wrapId);
  res.json({ wrap, pages });
});







/*  WRAPS ROUTES POST*/

// Protected: create a new wrap for the logged user
app.post("/api/wraps", isLoggedIn, async (req, res) => {
  try {
    const themeId = Number(req.body.themeId);
    const title = (req.body.title ?? "").trim();
    const visibility = req.body.visibility === "public" ? "public" : "private";
    const pages = Array.isArray(req.body.pages) ? req.body.pages : [];

    // Optional "derived from" info (used when cloning from another wrap)
    const derivedFromWrapId = req.body.derivedFromWrapId ?? null;
    const derivedFromTitle = req.body.derivedFromTitle ?? null;
    const derivedFromAuthorName = req.body.derivedFromAuthorName ?? null;

     // Basic validation
    if (!themeId) return res.status(400).json({ error: "themeId required" });
    if (!title) return res.status(400).json({ error: "title required" });
    if (pages.length < 3) return res.status(422).json({ error: "At least 3 pages required" });


    // Validate each page and ensure backgrounds belong to the selected theme
    for (const p of pages) {
      const pageIndex = Number(p.pageIndex);
      const backgroundId = Number(p.backgroundId);

      if (!Number.isInteger(pageIndex) || pageIndex < 0) {
        return res.status(422).json({ error: "Invalid pageIndex" });
      }
      if (!backgroundId) return res.status(422).json({ error: "Invalid backgroundId" });

      const ok = await isBackgroundInTheme(backgroundId, themeId);
      if (!ok) return res.status(422).json({ error: "Background not in theme" });
    }

    // Insert wrap + pages in a single DB transaction
    const id = await createWrapWithPages({ authorId: req.user.id, themeId, title, visibility, derivedFromWrapId, derivedFromTitle, derivedFromAuthorName,
      pages: pages.map((p) => ({
        pageIndex: Number(p.pageIndex),
        backgroundId: Number(p.backgroundId),
        t1: p.t1 ?? null,
        t2: p.t2 ?? null,
        t3: p.t3 ?? null,
  })),
});

    res.status(201).json({ id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});



const clientDist = path.join(__dirname, "../client/dist");
app.use(express.static(clientDist));
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});
// Activate the express server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
