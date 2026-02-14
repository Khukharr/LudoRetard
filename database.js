const isWin = process.platform === "win32";
const path = require("path");
const fs = require("fs");
const { app } = require("electron");

let db;

function getArgValue(name) {
  const direct = `--${name}=`;
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === `--${name}`) return process.argv[i + 1];
    if (arg.startsWith(direct)) return arg.slice(direct.length);
  }
  return null;
}

function resolveAccdbPath() {
  const explicit = process.env.ACCDB_PATH || getArgValue("accdb");
  if (explicit) return path.resolve(explicit);

  const candidates = [];

  candidates.push("C:\\LudoPret\\tables\\DonneesLudo.accdb");

  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, "DonneesLudo.accdb"));
  }

  if (app && typeof app.getPath === "function") {
    candidates.push(path.join(app.getPath("userData"), "DonneesLudo.accdb"));
  }

  candidates.push(path.join(__dirname, "DonneesLudo.accdb"));
  candidates.push(path.join(process.cwd(), "DonneesLudo.accdb"));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  throw new Error(
    "DonneesLudo.accdb introuvable. " +
      "Definis ACCDB_PATH ou lance avec --accdb=CHEMIN."
  );
}

if (isWin) {
  const ADODB = require('node-adodb');
  const accdbPath = resolveAccdbPath();
  const connection = ADODB.open(
    `Provider=Microsoft.ACE.OLEDB.12.0;Data Source=${accdbPath};`
  );
  db = {
    query: (sql) => connection.query(sql)
  };
} else {

  const sqlite3 = require('sqlite3').verbose();
  const sqlitePath = path.join(__dirname, 'DonneesLudo.sqlite');
  const localDb = new sqlite3.Database(sqlitePath);

  db = {
    query: (sql) => {
      return new Promise((resolve, reject) => {
        localDb.all(sql, [], (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
    }
  };
}

const cache = Object.create(null);

async function loadData() {
  cache['tblInscrits'] = (await db.query('SELECT * FROM tblInscrits')).map(normalizeInscrits);
  cache['tblMouvements'] = (await db.query('SELECT * FROM tblMouvements')).map(normalizeMouvement);
}

const normalizeMouvement = row => ({
  id: Number(row.idMouvement),
  codeInscrit: String(row.CodeInscrit),
  dateSortie: parseDate(row.DateSortie),
  dateRetour: parseDate(row.DateRetour),
  rendu: toBool(row.Rendu),
  retard: toBool(row.Retard),
  prolonge: toBool(row.Prolonge),
  qteProlonge: Number(row.QteProlonge ?? 0),
  codeJeu: String(row.CodeJeu)
})

const normalizeInscrits = row => ({
  id: Number(row.idInscrit),
  codeInscrit: String(row.CodeInscrit),
  nom: String(row.NomInscrit),
  prenom: String(row.PrenomInscrit),
  telephone: String(row.Tel),
  email: String(row.Mail),
});

function parseDate(value) {
  if (!value) return null;
  return new Date(typeof value === "string" ? value.replace(" ", "T") : value);
}

function toBool(value) {
  return value === true || value === 1 || value === -1;
}

const tables = loadData();

exports.db = db;
exports.cache = cache;
