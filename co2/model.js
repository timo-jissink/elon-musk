// CO2 calculator model v2, portable, no dependencies. All values g CO2e.
// Each value is commented with its source; "OWN" = own assumption or own derivation.
const DATA = {
  carLifeKm: 240000,                 // ICCT 2025
  gridLoss: 1.06,                    // ICCT 2025: 6% grid losses
  grid: {                            // g CO2e/kWh at the plug
    today:  { nl: 254 * 1.06, eu: 210 * 1.06, de: 330 * 1.06, solar: 36.7 },              // Ember 2025 via OWID (+6%); UNECE 2022 PV
    future: { nl: 254 * (12.1 / 23.1) * 1.06, eu: 88, de: 330 * (93.3 / 168.3) * 1.06, solar: 36.7 }, // OWN scaling with PBL KEV 2025 / UBA 2025; ICCT (JRC) EU 2030
  },
  roadPerVkm: { car: 15.0, bus: 74.6, moped: 1.24 },  // mobitool v2 (ecoinvent): 9.35 g/pkm x1.6; 5.33 x14; 1.13 x1.1
  petrol: { prodT: 7.2, maint: 5, total: 235 },       // ICCT 2025
  diesel: { prodT: 7.2, maint: 7, total: 234 },
  hybrid: { prodT: 7.2, maint: 5, total: 188 },
  bev:    { bodyT: 6.5, batKWh: 53.4, batToday: 72.8, batFuture: 52, kWhPerKm: 0.202, maint: 4 },
  emoped: { prodPerKm: 14.2 * 1.3, kWhPerKm: 13.6 * 1.3 / 452 },   // Schelte et al. 2021 (per vehicle-km, OWN conversion)
  train: {
    defaultOcc: 0.29,                          // CE Delft STREAM 2024: Dutch trains 29% of seats filled on average
    kWhPerSeatKm: (0.625 * 0.05 + 0.375 * 0.10) / 3.6, // STREAM Table 16/18: IC 0.05, stoptrein 0.10 MJ/seat-km; OWN weighting to 29%
    vehiclePerPkmAtAvg: 1.3,                   // mobitool: Swiss rail 0.82 build + 0.46 upkeep; UIC 2011: 1.0
    trackPerPkmAtAvg: 8.5,                     // UIC 2011 (ecoinvent): Germany 8.6, Switzerland 8.5 g/pkm
    stationsPerPkm: 14000e6 / 16.5e9,          // NS 2025: 14 kt buildings electricity / 16.5 bn pkm
  },
  bus: {
    defaultOcc: 8.11,                          // STREAM 2024 average people per Dutch bus
    zeShareToday: 0.53,                        // end 2025: 53% zero-emission (Mobiliteit.nl / CROW)
    dieselPerVkm: 132.8 * 8.11,                // STREAM 2024 diesel bus WTW
    eKWhPerVkm: 4.6 / 3.6,                     // STREAM 2024: 4.6 MJ/vkm battery bus
    batKWh: 325, lifeKm: 9 * 44000,            // ITF 2020
    vehiclePerVkm: (2.82 + 1.48) * 14,         // mobitool local bus build + upkeep
  },
  tram: {
    defaultOcc: 0.35,                          // STREAM 2024
    kWhPerSeatKm: 0.18 / 3.6,                  // STREAM 2024
    vehiclePerSeatKm: (1.25 + 1.17) * 0.26,    // mobitool tram at 26%
    trackPerSeatKm: 12.47 * 0.26,              // mobitool tram track at 26%
  },
  robotaxi: {
    cybercab: { bodyT: 6.5, batKWh: 47.6, batInt: 64, kWhPerKm: (47.6 / 449) * 1.10 }, // Tesla specs; OWN +10% charging loss
    euev:     { bodyT: 6.5, batKWh: 53.4, batInt: 52, kWhPerKm: 0.202 },
    avOverhead: 1.04, maint: 4,                // Gawron et al. 2018
  },
};

// o: { scenario, grid, occ, trainOcc, busOcc, tramOcc, emptyShare, rtLifeKm, rtVehicle }
function perPassengerKm(mode, o) {
  const fut = o.scenario !== 'today';
  const g = DATA.grid[fut ? 'future' : 'today'][o.grid];
  const occ = Math.max(1, o.occ), L = DATA.carLifeKm, road = DATA.roadPerVkm;
  if (mode === 'petrol' || mode === 'diesel' || mode === 'hybrid') {
    const d = DATA[mode], b = d.prodT * 1e6 / L;
    return { build: b / occ, energy: (d.total - b - d.maint) / occ, upkeep: d.maint / occ, infra: road.car / occ, empty: 0 };
  }
  if (mode === 'bev') {
    const d = DATA.bev, b = (d.bodyT * 1e6 + d.batKWh * (fut ? d.batFuture : d.batToday) * 1000) / L;
    return { build: b / occ, energy: d.kWhPerKm * g / occ, upkeep: d.maint / occ, infra: road.car / occ, empty: 0 };
  }
  if (mode === 'emoped') {
    const d = DATA.emoped;
    return { build: d.prodPerKm, energy: d.kWhPerKm * g, upkeep: 0, infra: road.moped, empty: 0 };
  }
  if (mode === 'train') {
    const t = DATA.train, r = t.defaultOcc / o.trainOcc;
    return { build: t.vehiclePerPkmAtAvg * r, energy: t.kWhPerSeatKm / o.trainOcc * g, upkeep: 0, infra: t.trackPerPkmAtAvg * r + t.stationsPerPkm, empty: 0 };
  }
  if (mode === 'tram') {
    const t = DATA.tram;
    return { build: t.vehiclePerSeatKm / o.tramOcc, energy: t.kWhPerSeatKm / o.tramOcc * g, upkeep: 0, infra: t.trackPerSeatKm / o.tramOcc, empty: 0 };
  }
  if (mode === 'bus') {
    const b = DATA.bus, ze = fut ? 1 : b.zeShareToday, n = o.busOcc;
    const energy = (1 - ze) * b.dieselPerVkm + ze * b.eKWhPerVkm * g;
    const battery = ze * b.batKWh * (fut ? 52 : 72.8) * 1000 / b.lifeKm;
    return { build: (b.vehiclePerVkm + battery) / n, energy: energy / n, upkeep: 0, infra: road.bus / n, empty: 0 };
  }
  // robotaxi
  const r = DATA.robotaxi, v = r[o.rtVehicle], occR = Math.min(occ, 2);
  const build = (v.bodyT * 1e6 + v.batKWh * v.batInt * 1000) / o.rtLifeKm * r.avOverhead;
  const energy = v.kWhPerKm * g * r.avOverhead;
  const base = (build + energy + r.maint + road.car) / occR;
  return { build: build / occR, energy: energy / occR, upkeep: r.maint / occR, infra: road.car / occR, empty: base * (1 / (1 - o.emptyShare) - 1) };
}
const total = (p) => p.build + p.energy + p.upkeep + p.infra + p.empty;
if (typeof module !== 'undefined') module.exports = { DATA, perPassengerKm, total };
