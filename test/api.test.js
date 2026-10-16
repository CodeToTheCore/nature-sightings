const { test, before, after } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

// use a throwaway data file so tests never touch data/sightings.json
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sightings-"));
process.env.DATA_FILE = path.join(tmpDir, "sightings.json");
const app = require("../app");

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}/api`;
});

after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function request(method, url, body) {
  const response = await fetch(base + url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

test("starts with no sightings", async () => {
  const { status, data } = await request("GET", "/sightings");
  assert.strictEqual(status, 200);
  assert.deepStrictEqual(data.payload, []);
});

test("creates, reads, updates, and deletes a sighting", async () => {
  const created = await request("POST", "/sightings", { animal: "Heron", location: "Jamaica Bay", count: 2, date: "2025-03-15" });
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.data.payload.animal, "Heron");
  const id = created.data.payload.id;

  const shown = await request("GET", `/sightings/${id}`);
  assert.strictEqual(shown.data.payload.location, "Jamaica Bay");

  const updated = await request("PUT", `/sightings/${id}`, { animal: "Great blue heron", location: "Jamaica Bay", count: 3, date: "2025-03-15" });
  assert.strictEqual(updated.status, 200);
  assert.strictEqual(updated.data.payload.count, 3);

  const deleted = await request("DELETE", `/sightings/${id}`);
  assert.strictEqual(deleted.status, 200);
  assert.strictEqual((await request("GET", `/sightings/${id}`)).status, 404);
});

test("rejects a sighting without an animal or location", async () => {
  assert.strictEqual((await request("POST", "/sightings", { location: "Park" })).status, 400);
  assert.strictEqual((await request("POST", "/sightings", { animal: "Fox" })).status, 400);
  assert.strictEqual((await request("POST", "/sightings", { animal: "Fox", location: "Park", count: 0 })).status, 400);
});

test("searches by animal, location, or notes", async () => {
  await request("POST", "/sightings", { animal: "Raccoon", location: "Bronx", notes: "near the trash cans" });
  await request("POST", "/sightings", { animal: "Hawk", location: "Central Park" });
  assert.strictEqual((await request("GET", "/sightings?search=raccoon")).data.payload.length, 1);
  assert.strictEqual((await request("GET", "/sightings?search=central")).data.payload.length, 1);
  assert.strictEqual((await request("GET", "/sightings?search=trash")).data.payload.length, 1);
});

test("returns stats", async () => {
  const { data } = await request("GET", "/stats");
  assert.deepStrictEqual(data.payload, { sightings: 2, animals: 2, species: 2 });
});

test("404s on unknown ids and routes", async () => {
  assert.strictEqual((await request("PUT", "/sightings/999", { animal: "Fox", location: "Park" })).status, 404);
  assert.strictEqual((await request("DELETE", "/sightings/999")).status, 404);
  assert.strictEqual((await request("GET", "/nope")).status, 404);
});
