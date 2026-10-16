const express = require("express");
const path = require("path");
const { readAll, writeAll, nextId } = require("./store");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Checks a sighting from the request body. Returns an error message, or null if it's valid.
function validate(body) {
  const { animal, location, count, date } = body || {};
  if (!animal || !String(animal).trim()) return "animal is required";
  if (!location || !String(location).trim()) return "location is required";
  if (count !== undefined && (!Number.isInteger(Number(count)) || Number(count) < 1)) {
    return "count must be a whole number of 1 or more";
  }
  if (date !== undefined && date !== "" && Number.isNaN(Date.parse(date))) return "date must be a valid date";
  return null;
}

// Keeps only the fields we store, trimmed and in the right types
function clean(body) {
  return {
    animal: String(body.animal).trim(),
    location: String(body.location).trim(),
    count: body.count === undefined ? 1 : Number(body.count),
    date: body.date || new Date().toISOString().slice(0, 10),
    notes: body.notes ? String(body.notes).trim() : "",
  };
}

// Index: every sighting, newest first. ?search= matches animal, location, or notes.
app.get("/api/sightings", (req, res) => {
  let sightings = readAll();
  const search = (req.query.search || "").toLowerCase().trim();
  if (search) {
    sightings = sightings.filter((s) =>
      [s.animal, s.location, s.notes].some((field) => field.toLowerCase().includes(search))
    );
  }
  sightings.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  res.json({ payload: sightings });
});

// Show: one sighting by id
app.get("/api/sightings/:id", (req, res) => {
  const sighting = readAll().find((s) => s.id === Number(req.params.id));
  if (!sighting) return res.status(404).json({ error: "sighting not found" });
  res.json({ payload: sighting });
});

// Create: add a new sighting
app.post("/api/sightings", (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });
  const sightings = readAll();
  const sighting = { id: nextId(sightings), ...clean(req.body) };
  sightings.push(sighting);
  writeAll(sightings);
  res.status(201).json({ payload: sighting });
});

// Update: replace a sighting's details
app.put("/api/sightings/:id", (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });
  const sightings = readAll();
  const index = sightings.findIndex((s) => s.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "sighting not found" });
  sightings[index] = { id: sightings[index].id, ...clean(req.body) };
  writeAll(sightings);
  res.json({ payload: sightings[index] });
});

// Delete: remove a sighting
app.delete("/api/sightings/:id", (req, res) => {
  const sightings = readAll();
  const index = sightings.findIndex((s) => s.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "sighting not found" });
  const [deleted] = sightings.splice(index, 1);
  writeAll(sightings);
  res.json({ payload: deleted });
});

// Stats for the dashboard: total sightings, animals counted, and different species
app.get("/api/stats", (req, res) => {
  const sightings = readAll();
  const species = new Set(sightings.map((s) => s.animal.toLowerCase()));
  res.json({
    payload: {
      sightings: sightings.length,
      animals: sightings.reduce((sum, s) => sum + s.count, 0),
      species: species.size,
    },
  });
});

app.use("/api", (req, res) => res.status(404).json({ error: "route not found" }));

module.exports = app;
