const {app, BrowserWindow, ipcMain} = require("electron");
const path = require("path");
const {db, cache} = require("./database");

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile("index.html");
};

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  app.quit();
});

ipcMain.handle("db:query", async (_event, sql) => {

  let membres = cache.tblInscrits;
  membres.sort((a, b) => a.id - b.id);

  const memberByCode = new Map();
  for (const m of membres) {
    if (!memberByCode.has(m.codeInscrit)) {
      memberByCode.set(m.codeInscrit, m.prenom + " " + m.nom);
    }
  }

  // on evalue juste les retards des emprunts 2026 et plus
  let retards = cache.tblMouvements.filter(m => m.dateSortie && m.dateSortie.getFullYear() > 2025);

  // la date de retour doit etre apres celle de sortie (certaine date de sortir sont dans le futur)
  retards = retards.filter(m => !m.dateRetour || m.dateRetour >= m.dateSortie);

  retards = retards.map(m => {
    return {
      prenom: memberByCode.get(m.codeInscrit),
      dateSortie: m.dateSortie,
      dateRetour: m.dateRetour ? m.dateRetour : returnDate(),
      rendu: m.rendu,
      prolonge: m.prolonge,
      qteProlonge: m.qteProlonge
    };
  });

  return retards;


  //if (typeof sql !== "string") throw new Error("SQL must be a string.");
  //return db.query(sql);
});

const returnDate = d => d ? d : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

