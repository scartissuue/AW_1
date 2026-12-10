
//imports
import sqlite3 from "sqlite3";
import crypto from "crypto";

//models
import { Theme, Background, Template, Wrap, WrapPage } from "./models.mjs";

//initialize database
const db = new sqlite3.Database("db.sqlite", (err) => {
  if (err) console.error("DB open error:", err);
});

//AUTHENTICATION

//Get user by username
export const getUserByUsername = (username) => {
  return new Promise((resolve, reject) => {
    const sql = "SELECT * FROM users WHERE username = ?";
    db.get(sql, [username], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

//Get user by id
export const getUserById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = "SELECT id, username, name FROM users WHERE id = ?";
    db.get(sql, [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

// verifica password con scrypt (hash + salt)
//retrives user from the database by username and password

export const getUser = (username, password) => {
  return new Promise((resolve, reject) => {
    const sql = "SELECT * FROM users WHERE username = ?";
    db.get(sql, [username], (err, row) => {
      if (err) return reject(err);
      // If user not found, return false
      if (!row) return resolve(false);
      // If password is incorrect, return false

      const user = { id: row.id, username: row.username, name: row.name };

      // Hash the password with the user's salt
      crypto.scrypt(password, row.salt, 32, (err, hashedPassword) => {
        if (err) return reject(err);


      // If hashing fails, return false
      const storedHash = Buffer.from(row.hash, "hex");
      if (storedHash.length !== hashedPassword.length) return resolve(false);

      // Use timingSafeEqual to prevent timing attacks
      if (!crypto.timingSafeEqual(storedHash, hashedPassword)) return resolve(false);
        return resolve(user);
      });
    });
  });
};



/* DAOs FUNCTIONS */


// Get all themes
// Retrieves all themes from the database
export const getThemes = () => {
  return new Promise((resolve, reject) => {
    const sql = "SELECT id, name FROM themes ORDER BY id";
    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);
      const themes = rows.map((r) => new Theme(r.id, r.name));
      resolve(themes);
    });
  });
};




// function getPublicWraps
// Retrieves all public wraps with author name
export const getPublicWraps = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT w.id, w.authorId, u.name AS authorName, w.themeId, w.title, w.visibility, w.createdAt,
             w.derivedFromWrapId, w.derivedFromTitle, w.derivedFromAuthorName
      FROM wraps w
      JOIN users u ON u.id = w.authorId
      WHERE w.visibility = 'public'
      ORDER BY w.createdAt DESC
    `;
    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);
      const wraps = rows.map(
        (r) =>
          new Wrap(
            r.id,
            r.authorId,
            r.authorName,
            r.themeId,
            r.title,
            r.visibility,
            r.derivedFromWrapId,
            r.derivedFromTitle,
            r.derivedFromAuthorName,
            r.createdAt
          )
      );
      resolve(wraps);
    });
  });
};



// function getPrivateWrapsByAuthorId
// Retrieves private wraps for a specific user
export const getPrivateWrapsByAuthorId = (authorId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT w.id, w.authorId, u.name AS authorName, w.themeId, w.title, w.visibility, w.createdAt,
             w.derivedFromWrapId, w.derivedFromTitle, w.derivedFromAuthorName
      FROM wraps w
      JOIN users u ON u.id = w.authorId
      WHERE w.visibility='private' AND w.authorId=?
      ORDER BY w.createdAt DESC
    `;
    db.all(sql, [authorId], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);
      const wraps = rows.map(
        (r) =>
          new Wrap(
            r.id,
            r.authorId,
            r.authorName,
            r.themeId,
            r.title,
            r.visibility,
            r.derivedFromWrapId,
            r.derivedFromTitle,
            r.derivedFromAuthorName,
            r.createdAt
          )
      );
      resolve(wraps);
    });
  });
};



// function getTemplatesByTheme
// Retrieves templates by themeId
export const getTemplatesByTheme = (themeId) => {
  return new Promise((resolve, reject) => {
    const sql =
      "SELECT id, themeId, title, description FROM templates WHERE themeId = ? ORDER BY id";
    db.all(sql, [themeId], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);
      const templates = rows.map((r) => new Template(r.id, r.themeId, r.title, r.description));
      resolve(templates);
    });
  });
};


// function getTemplatePages
// Retrieves template pages by templateId
export const getTemplatePages = (templateId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT id, templateId, pageIndex, backgroundId, t1, t2, t3
      FROM template_pages
      WHERE templateId = ?
      ORDER BY pageIndex
    `;
    db.all(sql, [templateId], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);
      resolve(rows);
    });
  });
};



// function getBackgroundsByTheme
// Retrieves backgrounds by themeId
export const getBackgroundsByTheme = (themeId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT id, themeId, imageKey, fieldsCount, layoutKey
      FROM backgrounds
      WHERE themeId = ?
      ORDER BY id
    `;
    db.all(sql, [themeId], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);
      const bgs = rows.map((r) => new Background(r.id, r.themeId, r.imageKey, r.fieldsCount, r.layoutKey));
      resolve(bgs);
    });
  });
};


// function isBackgroundInTheme
// Checks if a background belongs to a specific theme
export const isBackgroundInTheme = (backgroundId, themeId) => {
  return new Promise((resolve, reject) => {
    const sql = "SELECT 1 FROM backgrounds WHERE id=? AND themeId=?";
    db.get(sql, [backgroundId, themeId], (err, row) => {
      if (err) reject(err);
      else resolve(!!row);
    });
  });
};


// function getWrapById
// Retrieves a wrap by its ID
export const getWrapById = (wrapId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT w.id, w.authorId, u.name AS authorName,
             w.themeId, w.title, w.visibility,
             w.derivedFromWrapId, w.derivedFromTitle, w.derivedFromAuthorName,
             w.createdAt
      FROM wraps w
      JOIN users u ON u.id = w.authorId
      WHERE w.id = ?
    `;
    db.get(sql, [wrapId], (err, row) => {
      if (err) return reject(err);
      else if (row === undefined) return resolve(undefined);

      const wrap = new Wrap(
        row.id,
        row.authorId,
        row.authorName,
        row.themeId,
        row.title,
        row.visibility,
        row.derivedFromWrapId,
        row.derivedFromTitle,
        row.derivedFromAuthorName,
        row.createdAt
      );
      resolve(wrap);
    });
  });
};


// function getWrapPages
// Retrieves wrap pages with background info
export const getWrapPages = (wrapId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT wp.id, wp.wrapId, wp.pageIndex, wp.backgroundId, wp.t1, wp.t2, wp.t3,
             b.imageKey, b.fieldsCount, b.layoutKey
      FROM wrap_pages wp
      JOIN backgrounds b ON b.id = wp.backgroundId
      WHERE wp.wrapId = ?
      ORDER BY wp.pageIndex
    `;
    db.all(sql, [wrapId], (err, rows) => {
      if (err) return reject(err);
      else if (rows.length === 0) return resolve([]);

      const pages = rows.map(
        (r) =>
          new WrapPage(
            r.id,
            r.wrapId,
            r.pageIndex,
            r.backgroundId,
            r.t1,
            r.t2,
            r.t3,
            r.imageKey,
            r.fieldsCount,
            r.layoutKey
          )
      );
      resolve(pages);
    });
  });
};




/* POST */
// function createWrapWithPages

export const createWrapWithPages = ({
  authorId,
  themeId,
  title,
  visibility = "private",
  derivedFromWrapId = null,
  derivedFromTitle = null,
  derivedFromAuthorName = null,
  pages = [],
}) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run("BEGIN TRANSACTION");

      const sqlWrap = `
        INSERT INTO wraps(authorId, themeId, title, visibility, derivedFromWrapId, derivedFromTitle, derivedFromAuthorName)
        VALUES(?,?,?,?,?,?,?)
      `;

      db.run(
        sqlWrap,
        [authorId, themeId, title, visibility, derivedFromWrapId, derivedFromTitle, derivedFromAuthorName],
        function (err) {
          if (err) {
            db.run("ROLLBACK");
            return reject(err);
          }

          const wrapId = this.lastID;

          // No pages? commit directly
          if (!pages || pages.length === 0) {
            return db.run("COMMIT", (err2) => {
              if (err2) return reject(err2);
              resolve(wrapId);
            });
          }

          const sqlPage = `
            INSERT INTO wrap_pages(wrapId, pageIndex, backgroundId, t1, t2, t3)
            VALUES(?,?,?,?,?,?)
          `;

          // Insert pages sequentially
          let pending = pages.length;
          let failed = false;

          pages.forEach((p) => {
            db.run(
              sqlPage,
              [wrapId, p.pageIndex, p.backgroundId, p.t1 ?? null, p.t2 ?? null, p.t3 ?? null],
              (err3) => {
                if (failed) return;

                if (err3) {
                  failed = true;
                  db.run("ROLLBACK");
                  return reject(err3);
                }

                pending -= 1;
                if (pending === 0) {
                  db.run("COMMIT", (err4) => {
                    if (err4) return reject(err4);
                    resolve(wrapId);
                  });
                }
              }
            );
          });
        }
      );
    });
  });
};




