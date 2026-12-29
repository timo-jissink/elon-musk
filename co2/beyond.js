// Beyond CO2: fine dust (PM), nitrogen oxides (NOx) and noise.
// Street emissions while driving, per vehicle-km unless marked per passenger-km.
// Main source: CE Delft, STREAM Personenvervoer 2024 (Feb 2025), Table 2 (g/vkm) and Table 1 (g/pkm), Dutch fleet 2022.
// "OWN" = own derivation or assumption.
const BEYOND = {
  petrol: { ex: 0.002, wear10: 0.022, nox: 0.14 },   // STREAM T2, benzine: PM2.5 exhaust 0.002, PM10 wear 0.022, NOx 0.14
  bev:    { ex: 0,     wear10: 0.016, nox: 0 },      // STREAM T2 retained for reference; EV wear is now derived below per part
  busDiesel: { ex: 0.064, wear10: 0.116, nox: 2.92 }, // STREAM T2, diesel city bus
  busElec:   { ex: 0,     wear10: 0.087, nox: 0 },    // STREAM T2 retained for reference; electric bus wear is now derived below
  train: { ex: 0.002, wear10: 0.014, nox: 0.057, occ: 0.29 }, // STREAM T1, average Dutch train per pkm (includes diesel regional trains)
  tram:  { ex: 0,     wear10: 0.033, nox: 0,     occ: 0.35 }, // STREAM T1, tram per pkm
  // Rail only: STREAM gives no split for trains and trams. OWN: about half of wear PM10 is PM2.5 (OECD 2020).
  wearPm25Share: 0.5,

  // EMEP/EEA guidebook 2023 (update 2026), Tables 3-4 to 3-9.
  // Share of total suspended wear particles (TSP) that is PM10 and PM2.5.
  size: {
    brake: { pm10: 0.98, pm25: 0.39 },
    tyre:  { pm10: 0.60, pm25: 0.42 },
    road:  { pm10: 0.50, pm25: 0.27 },
  },
  // TSP g/vkm, medium passenger car, ICE.
  carTsp: { brake: 0.0142, tyre: 0.0107, road: 0.0150 },
  // Heavy-duty / urban bus, EEA equations 3, 4, 6, 7 and Table 3-8.
  // OWN: two-axle city bus, half loaded (LF 0.5), used only to split the Dutch bus total.
  busTsp: {
    brake: 1.956 * (1 + 0.79 * 0.5) * 0.0142,
    tyre:  (2 / 2) * (1.41 + 1.38 * 0.5) * 0.0107,
    road:  0.0760,
  },

  // Default: EEA guidebook, 83% less brake wear for EVs. Yin et al. 2025: 75-87%.
  // High end: Woo et al., Wear (2026): on-road measurements, pure EVs 96-98% less brake wear particles than ICE cars.
  // OWN: 97% is the midpoint of that range; optional alternative.
  evBrakeCut: 0.83,
  guidebookBrakeCut: 0.83,
  onRoadBrakeCut: 0.97,
  busBrakeCut: 0.80,          // EEA: electric urban buses 80% less brake wear; same tyre and road wear as diesel buses

  // Tyre wear scales in proportion to vehicle weight: OECD 2020, Table 3.1, linear model; EEA (Oroumiyeh & Zhu 2021).
  petrolKg: 1564,             // EEA: average conventional European passenger car, 2022, incl. 37.5 kg (half a passenger)
  evWeight: 1.24,             // EEA: EVs are on average 24% heavier than their non-electric counterparts (Timmers & Achten 2016)
  // OWN derivation: Cybercab curb weight from EPA filing (3,113 lb), plus the same 37.5 kg half passenger.
  cybercabKg: 3113 * 0.45359237 + 37.5,

  // OWN assumption, modest: robotaxis drive smoother, 10% less tyre and brake wear.
  // EEA: smooth driving extends tyre life (no percentage). Liu et al. 2025: low-emission driving by people cut brake PM2.5 by 22.8%.
  smoothCut: 0.10,

  // OECD 2020 Table 3.6: car resuspension 0.0028 g PM2.5/vkm vs direct wear. Reported separately, not added to totals,
  // because no comparable figures were found for buses, trains and trams. OWN ratio uses OECD direct PM2.5 values.
  resusRatio: 0.0028 / (0.0029 + 0.0045 + 0.0041),

  // OECD 2020: non-exhaust PM2.5 of EVs vs petrol: light EV -11 to -13%, heavy long-range EV +3 to +8%.
  oecdEvPm25: { light: [-0.13, -0.11], heavy: [0.03, 0.08] },
};

// Split a Dutch PM10 wear total using EEA shares, then convert each part to PM2.5.
function splitWear(wear10, tsp) {
  const B = BEYOND, keys = ['brake', 'tyre', 'road'];
  const sum10 = keys.reduce((s, k) => s + tsp[k] * B.size[k].pm10, 0);
  const out = { brake: 0, tyre: 0, road: 0, rail: 0 };
  keys.forEach(k => { out[k] = wear10 * tsp[k] * B.size[k].pm25 / sum10; });
  return out;
}

function wearParts(mode, o) {
  const B = BEYOND;
  if (mode === 'petrol') return splitWear(B.petrol.wear10, B.carTsp);
  if (mode === 'bus') {
    const ze = o.scenario === 'today' ? DATA.bus.zeShareToday : 1;
    const d = splitWear(B.busDiesel.wear10, B.busTsp);
    // Electric bus: road and tyre wear as diesel bus; brakes 80% less (EEA).
    return { brake: d.brake * (1 - ze * B.busBrakeCut), tyre: d.tyre, road: d.road, rail: 0 };
  }
  const p = splitWear(B.petrol.wear10, B.carTsp);
  // Road wear: same for all passenger cars (OECD 2020).
  const ev = { brake: p.brake * (1 - (o.brakeCut !== undefined ? o.brakeCut : B.evBrakeCut)), tyre: p.tyre * B.evWeight, road: p.road, rail: 0 };
  if (mode === 'bev') return ev;
  const tyre = o.rtVehicle === 'euev' ? ev.tyre : p.tyre * B.cybercabKg / B.petrolKg;
  const s = 1 - B.smoothCut;
  return { brake: ev.brake * s, tyre: tyre * s, road: ev.road, rail: 0 };
}

// returns grams per person for the yearly km, plus vehicle-km driven per passenger-km
function beyondYear(mode, o, km) {
  const occ = Math.max(1, o.occ), B = BEYOND;
  let ex, nox, vkmPerPkm;
  if (mode === 'petrol' || mode === 'bev') { ({ ex, nox } = B[mode]); vkmPerPkm = 1 / occ; }
  else if (mode === 'robotaxi') {
    ({ ex, nox } = B.bev);
    vkmPerPkm = 1 / Math.min(occ, 2) / (1 - o.emptyShare);   // empty km add wear too
    if (o.rebound) km = km * (1 + o.rebound);
  }
  else if (mode === 'bus') {
    const ze = o.scenario === 'today' ? DATA.bus.zeShareToday : 1;
    ex = (1 - ze) * B.busDiesel.ex; nox = (1 - ze) * B.busDiesel.nox;
    vkmPerPkm = 1 / o.busOcc;
  }
  else if (mode === 'train' || mode === 'tram') {
    const t = B[mode], r = t.occ / (mode === 'train' ? o.trainOcc : o.tramOcc);
    const rail10 = t.wear10 * r * km;
    return { ex: t.ex * r * km, wear10: rail10, parts: { brake: 0, tyre: 0, road: 0, rail: rail10 * B.wearPm25Share },
      wear: rail10 * B.wearPm25Share, resus: null, nox: t.nox * r * km, vkmPerPkm: null };
  }
  const f = vkmPerPkm * km, w = wearParts(mode, o), parts = {};
  let wear = 0, wear10 = 0;
  ['brake', 'tyre', 'road'].forEach(k => {
    parts[k] = w[k] * f; wear += parts[k]; wear10 += parts[k] * B.size[k].pm10 / B.size[k].pm25;
  });
  parts.rail = 0;
  // OECD: car resuspension is the same for petrol cars and light and heavy EVs.
  const petrol = splitWear(B.petrol.wear10, B.carTsp);
  const resus = mode === 'bus' ? null : (petrol.brake + petrol.tyre + petrol.road) * B.resusRatio * f;
  return { ex: ex * f, wear10, parts, wear, resus, nox: nox * f, vkmPerPkm };
}
if (typeof module !== 'undefined') module.exports.BEYOND = BEYOND, module.exports.beyondYear = beyondYear;
