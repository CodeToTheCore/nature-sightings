// Saves sightings to a JSON file so they survive a server restart.
const fs = require("fs");
const path = require("path");

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data", "sightings.json");

function readAll() {
  if (!fs.existsSync(DATA_FILE)) return [];
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeAll(sightings) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(sightings, null, 2) + "\n");
}

function nextId(sightings) {
  return sightings.reduce((max, s) => Math.max(max, s.id), 0) + 1;
}

module.exports = { readAll, writeAll, nextId };
