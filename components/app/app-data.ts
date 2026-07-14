export const DIMENSIONS = {
  Energy: { c: 'var(--d-energy)', hex: '#b26b00' },
  Transport: { c: 'var(--d-transport)', hex: '#2e5e8c' },
  'Circular Economy': { c: 'var(--d-circular)', hex: '#3e7a4e' },
  Water: { c: 'var(--d-water)', hex: '#1e7a8c' },
  Digital: { c: 'var(--d-digital)', hex: '#5b4b8a' },
  Biodiversity: { c: 'var(--d-bio)', hex: '#6e7b2e' },
  Wellbeing: { c: 'var(--d-well)', hex: '#a24a6b' }
};

export const WEIGHTS = [
  { k: 'carbon', name: 'Carbon', w: 30, red: true },
  { k: 'cost', name: 'Cost', w: 25 },
  { k: 'sdg', name: 'SDG reach', w: 15 },
  { k: 'lockin', name: 'Lock-in avoidance', w: 15 },
  { k: 'data', name: 'Data quality', w: 15 }
];

export const SDG = {
  1: ['No Poverty', '#e5243b'],
  2: ['Zero Hunger', '#dda63a'],
  3: ['Good Health', '#4c9f38'],
  4: ['Quality Education', '#c5192d'],
  5: ['Gender Equality', '#ff3a21'],
  6: ['Clean Water', '#26bde2'],
  7: ['Clean Energy', '#fcc30b'],
  8: ['Decent Work', '#a21942'],
  9: ['Innovation', '#fd6925'],
  10: ['Reduced Inequality', '#dd1367'],
  11: ['Sustainable Cities', '#fd9d24'],
  12: ['Responsible Consumption', '#bf8b2e'],
  13: ['Climate Action', '#3f7e44'],
  14: ['Life Below Water', '#0a97d9'],
  15: ['Life on Land', '#56c02b'],
  16: ['Strong Institutions', '#00689d'],
  17: ['Partnerships', '#19486a']
};

export const MS_STAGES = [
  'Concept & scoping',
  'Baseline measurement',
  'Design & procurement',
  'Implementation',
  'Monitoring & verification'
];

export const MS_DONE = {
  concept: 1,
  ongoing: 3,
  finalized: 5
};

export const PROJECTS = [
  { id: 'pv', name: 'Rooftop PV Retrofit — Main Building', dim: 'Energy', fac: 'Fak. VI · Planen Bauen Umwelt', bldg: 'Hauptgebäude (H)', lead: 'Dr. Anke Riedel', status: 'ongoing', co2e: 640, base: 1780, cost: 2100000, eur: 96, s: { carbon: 82, cost: 74, sdg: 58, lockin: 88, data: 90 }, sdgs: [7, 13, 11, 9], syn: [['chp', 'Shared campus grid; combined dispatch trims peak import'], ['hpc', 'Solar output can be scheduled against HPC compute windows'], ['led', 'Lower hall demand raises PV self-consumption ratio']], blurb: 'A 1.4 MWp array across the Hauptgebäude roof, feeding the campus grid and cutting imported grid electricity.', milestones: [{ stage: 'Concept & scoping', date: '2024-01-15' }, { stage: 'Baseline measurement', date: '2024-05-10' }, { stage: 'Design & procurement', date: '2024-11-01' }, { stage: 'Implementation', date: '2025-06-15' }, { stage: 'Monitoring & verification', date: '2026-01-10' }] },
  { id: 'chp', name: 'Campus CHP Modernisation', dim: 'Energy', fac: 'Fak. III · Prozesswissenschaften', bldg: 'Heizkraftwerk (EW)', lead: 'Prof. M. Hollstein', status: 'ongoing', co2e: 1850, base: 5200, cost: 4600000, eur: 71, s: { carbon: 90, cost: 80, sdg: 55, lockin: 62, data: 85 }, sdgs: [7, 13, 9], syn: [['pv', 'Shared campus grid; combined dispatch trims peak import'], ['cool', 'Waste heat feeds the server-room free-cooling loop']], blurb: 'Replacing the ageing combined heat-and-power unit with a high-efficiency, hydrogen-ready module.', milestones: [{ stage: 'Concept & scoping', date: '2023-09-01' }, { stage: 'Baseline measurement', date: '2024-02-15' }, { stage: 'Design & procurement', date: '2024-08-20' }, { stage: 'Implementation', date: '2025-03-01' }, { stage: 'Monitoring & verification', date: '2025-12-01' }] },
  { id: 'led', name: 'Lecture-Hall LED Conversion', dim: 'Energy', fac: 'Central Facility · ZUV', bldg: 'Campus-wide', lead: 'K. Sørensen', status: 'finalized', co2e: 210, base: 540, cost: 180000, eur: 19, s: { carbon: 58, cost: 95, sdg: 50, lockin: 80, data: 92 }, sdgs: [7, 13], syn: [['pv', 'Lower hall demand raises PV self-consumption ratio']], blurb: 'Full LED and presence-sensor rollout across 46 lecture halls and seminar rooms.', milestones: [{ stage: 'Concept & scoping', date: '2022-06-01' }, { stage: 'Baseline measurement', date: '2022-10-15' }, { stage: 'Design & procurement', date: '2023-03-01' }, { stage: 'Implementation', date: '2023-08-01' }, { stage: 'Monitoring & verification', date: '2024-01-15' }] },
  { id: 'bike', name: 'TU Rad — Campus Bike Logistics', dim: 'Transport', fac: 'Fak. V · Verkehrs- und Maschinensysteme', bldg: 'Marchstraße', lead: 'Dr. J. Peteranderl', status: 'ongoing', co2e: 95, base: 260, cost: 240000, eur: 138, s: { carbon: 40, cost: 58, sdg: 72, lockin: 70, data: 66 }, sdgs: [11, 13, 3], syn: [['fleet', 'Shared charging points and one campus mobility plan']], blurb: 'Cargo-bike fleet for internal mail, lab samples and small equipment moves, replacing short van trips.', milestones: [{ stage: 'Concept & scoping', date: '2024-03-01' }, { stage: 'Baseline measurement', date: '2024-06-15' }, { stage: 'Design & procurement', date: '2024-10-01' }, { stage: 'Implementation', date: '2025-02-15' }, { stage: 'Monitoring & verification', date: '2025-09-01' }] },
  { id: 'fleet', name: 'Electrified Fleet & Charging Hub', dim: 'Transport', fac: 'Central Facility · ZUV', bldg: 'Betriebshof', lead: 'T. Abadi', status: 'concept', co2e: 180, base: 430, cost: 890000, eur: 118, s: { carbon: 52, cost: 60, sdg: 64, lockin: 58, data: 54 }, sdgs: [11, 13, 7, 3], syn: [['bike', 'Shared charging points and one campus mobility plan']], blurb: 'Converting the operations fleet to electric with a shared, load-managed charging hub.', milestones: [{ stage: 'Concept & scoping', date: '2025-01-15' }, { stage: 'Baseline measurement', date: '2025-06-01' }, { stage: 'Design & procurement', date: '2025-12-01' }, { stage: 'Implementation', date: '2026-06-01' }, { stage: 'Monitoring & verification', date: '2027-01-01' }] },
  { id: 'reuse', name: 'Lab Consumables Reuse Network', dim: 'Circular Economy', fac: 'Fak. II · Mathematik & Naturwiss.', bldg: 'Chemiegebäude (C)', lead: 'Dr. L. Förster', status: 'ongoing', co2e: 130, base: 310, cost: 95000, eur: 42, s: { carbon: 48, cost: 90, sdg: 78, lockin: 74, data: 70 }, sdgs: [12, 13, 9], syn: [['furn', 'Common circular-procurement contracts and logistics']], blurb: 'A shared inventory that redistributes surplus reagents, glassware and kit between labs before purchase.', milestones: [{ stage: 'Concept & scoping', date: '2024-02-01' }, { stage: 'Baseline measurement', date: '2024-05-15' }, { stage: 'Design & procurement', date: '2024-09-01' }, { stage: 'Implementation', date: '2025-01-15' }, { stage: 'Monitoring & verification', date: '2025-08-01' }] },
  { id: 'furn', name: 'Furniture Circularity Pool', dim: 'Circular Economy', fac: 'Central Facility · ZUV', bldg: 'Erweiterungsbau (EB)', lead: 'R. Nowak', status: 'ongoing', co2e: 70, base: 190, cost: 60000, eur: 51, s: { carbon: 38, cost: 86, sdg: 75, lockin: 72, data: 68 }, sdgs: [12, 11, 13], syn: [['reuse', 'Common circular-procurement contracts and logistics']], blurb: 'Refurbish-and-redistribute pool for office and lab furniture across departments.', milestones: [{ stage: 'Concept & scoping', date: '2024-01-10' }, { stage: 'Baseline measurement', date: '2024-04-20' }, { stage: 'Design & procurement', date: '2024-08-15' }, { stage: 'Implementation', date: '2024-12-01' }, { stage: 'Monitoring & verification', date: '2025-06-15' }] },
  { id: 'water', name: 'Greywater Recovery — Chemistry Wing', dim: 'Water', fac: 'Fak. III · Prozesswissenschaften', bldg: 'Chemiegebäude (C)', lead: 'Prof. D. Meinhardt', status: 'concept', co2e: 45, base: 160, cost: 520000, eur: 214, s: { carbon: 30, cost: 44, sdg: 70, lockin: 66, data: 58 }, sdgs: [6, 12, 11], syn: [['meadow', 'Recovered water irrigates the converted campus meadow']], blurb: 'Capturing and treating lab cooling and rinse water for reuse, cutting fresh-water draw and pumping energy.', milestones: [{ stage: 'Concept & scoping', date: '2025-02-01' }, { stage: 'Baseline measurement', date: '2025-07-01' }, { stage: 'Design & procurement', date: '2026-01-01' }, { stage: 'Implementation', date: '2026-08-01' }, { stage: 'Monitoring & verification', date: '2027-03-01' }] },
  { id: 'hpc', name: 'Green Computing — HPC Scheduling', dim: 'Digital', fac: 'Fak. IV · Elektrotechnik & Informatik', bldg: 'Telefunken-Hochhaus (TEL)', lead: 'Dr. S. Varga', status: 'ongoing', co2e: 410, base: 1350, cost: 150000, eur: 21, s: { carbon: 72, cost: 94, sdg: 60, lockin: 82, data: 88 }, sdgs: [9, 13, 12], syn: [['pv', 'Solar output can be scheduled against HPC compute windows'], ['cool', 'Scheduling and free cooling compound server-room savings']], blurb: 'Carbon-aware job scheduling that shifts flexible HPC workloads to low-carbon grid windows.', milestones: [{ stage: 'Concept & scoping', date: '2023-11-01' }, { stage: 'Baseline measurement', date: '2024-03-01' }, { stage: 'Design & procurement', date: '2024-07-15' }, { stage: 'Implementation', date: '2024-12-01' }, { stage: 'Monitoring & verification', date: '2025-06-01' }] },
  { id: 'cool', name: 'Server-Room Free Cooling', dim: 'Digital', fac: 'Fak. IV · Elektrotechnik & Informatik', bldg: 'Telefunken-Hochhaus (TEL)', lead: 'M. Kaltenbach', status: 'finalized', co2e: 260, base: 720, cost: 430000, eur: 33, s: { carbon: 66, cost: 88, sdg: 54, lockin: 78, data: 90 }, sdgs: [9, 13, 7], syn: [['hpc', 'Scheduling and free cooling compound server-room savings'], ['chp', 'Waste heat feeds the server-room free-cooling loop']], blurb: 'Outside-air economiser cooling for the central server rooms, slashing mechanical-chiller runtime.', milestones: [{ stage: 'Concept & scoping', date: '2022-03-01' }, { stage: 'Baseline measurement', date: '2022-07-15' }, { stage: 'Design & procurement', date: '2022-12-01' }, { stage: 'Implementation', date: '2023-05-01' }, { stage: 'Monitoring & verification', date: '2023-11-01' }] },
  { id: 'meadow', name: 'Campus Meadow Conversion', dim: 'Biodiversity', fac: 'Fak. VI · Planen Bauen Umwelt', bldg: 'Campus grounds', lead: 'Dr. H. Brandt', status: 'ongoing', co2e: 18, base: 40, cost: 70000, eur: 96, s: { carbon: 22, cost: 78, sdg: 88, lockin: 84, data: 62 }, sdgs: [15, 11, 13, 3], syn: [['water', 'Recovered water irrigates the converted campus meadow'], ['daylight', 'Shared campus wellbeing and biodiversity co-benefits']], blurb: 'Converting mown lawn to native wildflower meadow — modest carbon, high biodiversity and wellbeing value.', milestones: [{ stage: 'Concept & scoping', date: '2024-04-01' }, { stage: 'Baseline measurement', date: '2024-07-01' }, { stage: 'Design & procurement', date: '2024-10-15' }, { stage: 'Implementation', date: '2025-03-01' }, { stage: 'Monitoring & verification', date: '2025-10-01' }] },
  { id: 'daylight', name: 'Daylight & Air-Quality Retrofit', dim: 'Wellbeing', fac: 'Fak. I · Geistes- & Bildungswiss.', bldg: 'Franklinstraße (FR)', lead: 'Prof. C. Weiss', status: 'concept', co2e: 55, base: 210, cost: 610000, eur: 168, s: { carbon: 34, cost: 48, sdg: 80, lockin: 60, data: 56 }, sdgs: [3, 11, 7], syn: [['meadow', 'Shared campus wellbeing and biodiversity co-benefits']], blurb: 'Glazing, ventilation and controls upgrade that cuts heating load while improving daylight and indoor air.', milestones: [{ stage: 'Concept & scoping', date: '2025-03-01' }, { stage: 'Baseline measurement', date: '2025-08-01' }, { stage: 'Design & procurement', date: '2026-02-01' }, { stage: 'Implementation', date: '2026-09-01' }, { stage: 'Monitoring & verification', date: '2027-04-01' }] }
];
