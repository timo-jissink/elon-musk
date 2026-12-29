// Beyond CO2: fine dust (PM), nitrogen oxides (NOx) and noise.
// Street emissions while driving, per vehicle-km unless marked per passenger-km.
// Main source: CE Delft, STREAM Personenvervoer 2024 (Feb 2025), Table 2 (g/vkm) and Table 1 (g/pkm), Dutch fleet 2022.
// "OWN" = own derivation or assumption.
const BEYOND = {
  petrol: { ex: 0.002, wear10: 0.022, nox: 0.14 },   // STREAM T2, benzine: PM2.5 exhaust 0.002, PM10 wear 0.022, NOx 0.14
  bev:    { ex: 0,     wear10: 0.016, nox: 0 },      // STREAM T2: PM10 wear 0.016 (STREAM assumes 25% less wear for EVs, regen. braking, TNO 2015)
  busDiesel: { ex: 0.064, wear10: 0.116, nox: 2.92 }, // STREAM T2, diesel city bus
  busElec:   { ex: 0,     wear10: 0.087, nox: 0 },    // STREAM T2, battery city bus
  train: { ex: 0.002, wear10: 0.014, nox: 0.057, occ: 0.29 }, // STREAM T1, average Dutch train per pkm (includes diesel regional trains)
  tram:  { ex: 0,     wear10: 0.033, nox: 0,     occ: 0.35 }, // STREAM T1, tram per pkm
  // Share of wear PM10 that is PM2.5. OWN: about half, from OECD 2020 Table 3.6/3.7
  // (petrol car non-exhaust PM2.5 0.0121-0.0165 vs PM10 0.0296 g/vkm) and EEA guidebook (brake wear: less than half of PM10 is PM2.5).
  wearPm25Share: 0.5,
  // OECD 2020: non-exhaust PM2.5 of EVs vs petrol: light EV -11 to -13%, heavy long-range EV +3 to +8%.
  oecdEvPm25: { light: [-0.13, -0.11], heavy: [0.03, 0.08] },
};

// returns grams per person for the yearly km, plus vehicle-km driven per passenger-km
function beyondYear(mode, o, km) {
  const occ = Math.max(1, o.occ), B = BEYOND;
  let ex, wear10, nox, vkmPerPkm;
  if (mode === 'petrol') { ({ ex, wear10, nox } = B.petrol); vkmPerPkm = 1 / occ; }
  else if (mode === 'bev') { ({ ex, wear10, nox } = B.bev); vkmPerPkm = 1 / occ; }
  else if (mode === 'robotaxi') {
    ({ ex, wear10, nox } = B.bev);
    vkmPerPkm = 1 / Math.min(occ, 2) / (1 - o.emptyShare);   // empty km add wear too
    if (o.rebound) km = km * (1 + o.rebound);
  }
  else if (mode === 'bus') {
    const ze = o.scenario === 'today' ? DATA.bus.zeShareToday : 1;
    ex = (1 - ze) * B.busDiesel.ex; wear10 = (1 - ze) * B.busDiesel.wear10 + ze * B.busElec.wear10; nox = (1 - ze) * B.busDiesel.nox;
    vkmPerPkm = 1 / o.busOcc;
  }
  else if (mode === 'train' || mode === 'tram') {
    const t = B[mode], r = t.occ / (mode === 'train' ? o.trainOcc : o.tramOcc);
    return { ex: t.ex * r * km, wear10: t.wear10 * r * km, nox: t.nox * r * km, vkmPerPkm: null };
  }
  return { ex: ex * vkmPerPkm * km, wear10: wear10 * vkmPerPkm * km, nox: nox * vkmPerPkm * km, vkmPerPkm };
}
if (typeof module !== 'undefined') module.exports.BEYOND = BEYOND, module.exports.beyondYear = beyondYear;
