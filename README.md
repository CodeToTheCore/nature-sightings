![nature-sightings banner](docs/banner.png)

# Nature Sightings

Log, edit, and search the wildlife you spot around the city. A full-stack app with an Express REST API and a vanilla JavaScript front end.

This started as my Pursuit L3 practice folder in March 2025 (AJAX forms, Fetch, DOM work, a one-route Express server, and a Python sightings script). In October 2026 I rebuilt it into a complete app with full CRUD, validation, search, stats, and tests.

## Features

- Log a sighting with animal, location, count, date, and notes
- Edit or delete any sighting
- Live search across animal, location, and notes
- Stats bar: total sightings, animals counted, and number of species
- Validation with clear error messages (for example, "animal is required")
- Data saved to a JSON file, so it survives a server restart
- Works on phones

## API

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/sightings?search=` | List sightings, newest first (search is optional) |
| GET | `/api/sightings/:id` | Get one sighting |
| POST | `/api/sightings` | Create a sighting (`animal` and `location` required) |
| PUT | `/api/sightings/:id` | Update a sighting |
| DELETE | `/api/sightings/:id` | Delete a sighting |
| GET | `/api/stats` | Totals for the stats bar |

## Built with

Node.js, Express, HTML, CSS Grid, JavaScript (fetch, async/await), and Node's built-in test runner

## Run it locally

```bash
npm install
npm start
```

Open http://localhost:3000.

Run the tests with `npm test`. They use a temporary data file and never touch your saved sightings.
