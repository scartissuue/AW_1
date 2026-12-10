//models

import { Theme, Background, Template, Wrap, WrapPage } from "../models.mjs";

// API server URL
export const SERVER_URL = import.meta.env.DEV ? "http://localhost:3001" : "";

/* AUTHENTICATION */
//Login the user
// POST /api/sessions


const logIn = async (credentials) => {
  const response = await fetch(`${SERVER_URL}/api/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(credentials), // send credentials to authenticate the user
  });

  if (response.ok) {
    // If the response is ok, parse the JSON and return the user object
    const user = await response.json();
    return user; // {id, username, name}

  } else {

    const ct = response.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const err = await response.json();
      throw new Error(err.error || "Errore login");
    } else {
      throw new Error(await response.text());
    }
  }
};



// GET user info
// GET /api/sessions/current
const getUserInfo = async () => {
  const response = await fetch(`${SERVER_URL}/api/sessions/current`, {
    credentials: "include",
  });

  if (response.ok) {
    // If the response is ok return the user object
    const user = await response.json();
    return user;

  } else {
    // If the response is not ok, throw an error
    const err = await response.json();
    throw new Error(err.error || "Errore nel recupero user info");
  }
};


//Logout the user
// DELETE /api/sessions/current

const logOut = async () => {
  const response = await fetch(`${SERVER_URL}/api/sessions/current`, {
    method: "DELETE",
    credentials: "include",
  });

  if (response.ok) 
    // If the response is ok, return null to indicate successful logout
    return null;

  else {
    // If the response is not ok, throw an error
    const err = await response.json();
    throw new Error(err.error || "Errore logout");
  }
};




/* THEMES / TEMPLATES / BACKGROUNDS */


//Get themes from the server
// GET /api/themes
const getThemes = async () => {
  const response = await fetch(`${SERVER_URL}/api/themes`, { credentials: "include" });
  if (response.ok) {
    const themes = await response.json();
    return themes.map((t) => new Theme(t.id, t.name));
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento temi");
  }
};

// GET templates by theme
const getTemplatesByTheme = async (themeId) => {
  const response = await fetch(`${SERVER_URL}/api/templates?themeId=${themeId}`, {
    credentials: "include",
  });

  if (response.ok) {
    const tpls = await response.json();
    return tpls.map((t) => new Template(t.id, t.themeId, t.title, t.description));
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento templates");
  }
};

// GET template pages
const getTemplatePages = async (templateId) => {
  const response = await fetch(`${SERVER_URL}/api/templates/${templateId}/pages`, {credentials: "include"});

  if (response.ok) {
    //  {id, templateId, pageIndex, backgroundId, t1,t2,t3}
    return await response.json();
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento pagine template");
  }
};

// GET Backgrounds by theme
const getBackgroundsByTheme = async (themeId) => {
  const response = await fetch(`${SERVER_URL}/api/backgrounds?themeId=${themeId}`, {credentials: "include"});

  if (response.ok) {
    const bgs = await response.json();
    return bgs.map((b) => new Background(b.id, b.themeId, b.imageKey, b.fieldsCount, b.layoutKey));
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento backgrounds");
  }
};



/*WRAPS */

// GET public wraps
const getPublicWraps = async () => {
  const response = await fetch(`${SERVER_URL}/api/wraps/public`, { credentials: "include" });

  if (response.ok) {
    const wraps = await response.json();
    return wraps.map(
      (w) =>
        new Wrap(
          w.id,
          w.authorId,
          w.authorName,
          w.themeId,
          w.title,
          w.visibility,
          w.derivedFromWrapId,
          w.derivedFromTitle,
          w.derivedFromAuthorName,
          w.createdAt
        )
    );
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento wraps pubblici");
  }
};

// GET /api/wraps/private
const getPrivateWraps = async () => {
  const response = await fetch(`${SERVER_URL}/api/wraps/private`, { credentials: "include" });

  if (response.ok) {
    const wraps = await response.json();
    return wraps.map( (w) => new Wrap( 
      w.id, 
      w.authorId, 
      w.authorName, 
      w.themeId, 
      w.title, 
      w.visibility, 
      w.derivedFromWrapId, 
      w.derivedFromTitle, 
      w.derivedFromAuthorName, 
      w.createdAt ) );
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento wraps privati");
  }
};


// GET a single wrap by id

const getWrap = async (id) => {
  const response = await fetch(`${SERVER_URL}/api/wraps/${id}`, { credentials: "include" });

  if (response.ok) {
    const data = await response.json();

  // Map wrap and pages
    const w = data.wrap;
    const pages = data.pages ?? [];

    return {
      wrap: new Wrap(
        w.id,
        w.authorId,
        w.authorName, 
        w.themeId,
        w.title,
        w.visibility,
        w.derivedFromWrapId,
        w.derivedFromTitle,
        w.derivedFromAuthorName,
        w.createdAt
      ),
      pages: pages.map(
        (p) =>
          new WrapPage(
            p.id,
            p.wrapId,
            p.pageIndex,
            p.backgroundId,
            p.t1,
            p.t2,
            p.t3,
            p.imageKey,
            p.fieldsCount,
            p.layoutKey
          )
      ),
    };
  } else {
    const err = await response.json();
    throw new Error(err.error || "Errore nel caricamento wrap");
  }
};

// POST Create a new wrap

const createWrap = async (wrapPayload) => {
  const response = await fetch(`${SERVER_URL}/api/wraps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(wrapPayload),
  });

  if (response.ok) {
    return await response.json(); // { id }
  } else {
    const ct = response.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const err = await response.json();
      throw new Error(err.error || "Errore creazione wrap");
    } else {
      throw new Error(await response.text());
    }
  }
};

export const API = {
  // auth
  logIn,
  getUserInfo,
  logOut,

  // data
  getThemes,
  getTemplatesByTheme,
  getTemplatePages,
  getBackgroundsByTheme,

  // wraps
  getPublicWraps,
  getPrivateWraps,
  getWrap,
  createWrap,
};





