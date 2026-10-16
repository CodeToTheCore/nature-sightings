// Front end for Nature Sightings. Talks to the Express API with fetch.
const form = document.querySelector("#sightingForm");
const list = document.querySelector("#sightings");
const searchInput = document.querySelector("#search");
const formError = document.querySelector("#formError");
const formTitle = document.querySelector("#formTitle");
const submitBtn = document.querySelector("#submitBtn");
const cancelBtn = document.querySelector("#cancelBtn");

let sightings = [];

// Small helper so every request handles errors the same way
async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data.payload;
}

async function loadStats() {
  const stats = await api("/stats");
  const dl = document.querySelector("#stats");
  dl.innerHTML = "";
  [["sightings", stats.sightings], ["animals counted", stats.animals], ["species", stats.species]].forEach(([label, value]) => {
    const div = document.createElement("div");
    div.innerHTML = `<dt>${label}</dt><dd>${value}</dd>`;
    dl.append(div);
  });
}

async function loadSightings() {
  const search = encodeURIComponent(searchInput.value);
  sightings = await api(`/sightings?search=${search}`);
  renderSightings();
}

function renderSightings() {
  list.innerHTML = "";
  if (sightings.length === 0) {
    list.innerHTML = `<li class="empty">${searchInput.value ? "No sightings match your search." : "No sightings yet. Log your first one!"}</li>`;
    return;
  }
  sightings.forEach((s) => {
    const li = document.createElement("li");
    li.className = "sighting";

    const title = document.createElement("h3");
    title.textContent = s.animal;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = `× ${s.count}`;
    title.append(count);

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${s.location} · ${new Date(s.date + "T00:00").toLocaleDateString()}`;

    li.append(title, meta);
    if (s.notes) {
      const notes = document.createElement("p");
      notes.className = "notes";
      notes.textContent = s.notes;
      li.append(notes);
    }

    const buttons = document.createElement("div");
    buttons.className = "buttons";
    const edit = document.createElement("button");
    edit.className = "link";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startEdit(s));
    const del = document.createElement("button");
    del.className = "danger";
    del.textContent = "Delete";
    del.addEventListener("click", () => deleteSighting(s));
    buttons.append(edit, del);
    li.append(buttons);

    list.append(li);
  });
}

function startEdit(s) {
  form.id.value = s.id;
  form.animal.value = s.animal;
  form.location.value = s.location;
  form.count.value = s.count;
  form.date.value = s.date;
  form.notes.value = s.notes;
  formTitle.textContent = "Edit sighting";
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  form.animal.focus();
}

function resetForm() {
  form.reset();
  form.id.value = "";
  form.date.value = new Date().toISOString().slice(0, 10);
  formTitle.textContent = "Log a sighting";
  submitBtn.textContent = "Add sighting";
  cancelBtn.hidden = true;
  formError.textContent = "";
}

async function deleteSighting(s) {
  if (!confirm(`Delete the ${s.animal} sighting?`)) return;
  await api(`/sightings/${s.id}`, { method: "DELETE" });
  if (form.id.value === String(s.id)) resetForm();
  refresh();
}

function refresh() {
  return Promise.all([loadSightings(), loadStats()]).catch((error) => {
    list.innerHTML = `<li class="empty">Could not load sightings: ${error.message}</li>`;
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.textContent = "";
  const body = {
    animal: form.animal.value,
    location: form.location.value,
    count: Number(form.count.value || 1),
    date: form.date.value,
    notes: form.notes.value,
  };
  const id = form.id.value;
  try {
    await api(id ? `/sightings/${id}` : "/sightings", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(body),
    });
    resetForm();
    refresh();
  } catch (error) {
    formError.textContent = error.message;
  }
});

cancelBtn.addEventListener("click", resetForm);

// wait until the user stops typing before searching
let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadSightings, 250);
});

resetForm();
refresh();
