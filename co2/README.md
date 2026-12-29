# CO2 calculator (portable version)

- `index.html` + `model.js`: self-contained static calculator (no build, no network). Open index.html directly or copy both files into a site folder.
- `model.js`: all data and the formula, each value commented with its source. Same numbers as the Grok Bot Page version.
- `research/`: downloaded source PDFs/text (ICCT 2025, ITF 2020, IEA method) used for checking.

Embed idea for the Elon site: copy both files to `site/co2/` and link or <iframe> it from `content/sections/02-tesla-and-the-ev-push.html` (or 05-energy.html).
Data checked 25 Nov 2026. v2 (25 Nov, 02:30): train/tram/bus occupancy sliders, full lifecycle incl. rolling stock, track, stations and road infrastructure.

Site preview (29 Dec 2026): branch preview-co2-calculator, folder co2/ in timo-jissink/elon-musk. Adds beyond.js and the "Beyond CO2" panel (PM2.5 exhaust vs wear, NOx, noise). Beyond CO2 sources: OECD 2020 non-exhaust report, EMEP/EEA guidebook wear chapter, Dahl et al. DAS/DAGA 2025 (linked on the page).
PM2.5 split (29 Dec 2026): brakes, tyres and road wear; trains and trams remain combined rail wear. Resuspended road dust is shown separately for cars.

Review fixes (29 Dec 2026): shared English/Dutch UI in app.js; Dutch page at ../nl/co2/. Robotaxi defaults represent a mature network (projection): 22% empty km, Cybercab, 805,000 km Tesla design target. Early fleets (45%) are selectable. EV and robotaxi brake-dust reduction defaults to 83% (EEA); 97% (Woo 2026) is optional. Pages mark values as Data, Projection or Assumption.
