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
    const prefix = memberByCode.has(m.codeInscrit) ? memberByCode.get(m.codeInscrit) + ' | ' : '';
    memberByCode.set(m.codeInscrit, prefix + m.prenom + " " + m.nom)
  }

  // on evalue juste les retards des emprunts 2026 et plus
  let retards = cache.tblMouvements.filter(m => m.dateSortie && m.dateSortie.getFullYear() > 2025);

  // la date de retour doit etre apres celle de sortie (certaine date de sortir sont dans le futur)
  retards = retards.filter(m => !m.dateRetour || m.dateRetour >= m.dateSortie);

  retards = retards.map(m => {
    const dateRetour = returnDate(m.dateRetour);
    const dateDebutRetard = addThreeWeeks(m.dateSortie);
    return {
      prenom: memberByCode.get(m.codeInscrit),
      dateSortie: m.dateSortie,
      dateDebutRetard: dateDebutRetard,
      dateFinRetard: dateRetour,
      jourRetard: countDays(dateDebutRetard, dateRetour),
      rendu: m.rendu,
      prolonge: m.prolonge,
      qteProlonge: m.qteProlonge
    };
  });

  retards = retards.filter(m => m.jourRetard > 0);

  return retards;

  //if (typeof sql !== "string") throw new Error("SQL must be a string.");
  //return db.query(sql);
});

const returnDate = d => d ? d : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

const addThreeWeeks = dStr => {
  const d = new Date(dStr);
  d.setUTCDate(d.getUTCDate() + 21);
  return d.toISOString();
}

const countDays = (dateSortie, dateRendu) => {
  let count = 0;
  let current = new Date(dateSortie);

  while (current < dateRendu) {
    const day = current.getUTCDay(); // 0=Sun ... 6=Sat
    count += day === 1 || day === 2 || day === 3 ? 0 : 1;
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return count;
}
