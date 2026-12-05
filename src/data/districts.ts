/**
 * Rwanda's 30 districts by province (Law N° 14/2017 on administrative
 * entities; same list as https://www.gov.rw and NISR).
 */
export const RWANDA_DISTRICTS: { province: string; districts: string[] }[] = [
  { province: 'City of Kigali', districts: ['Gasabo', 'Kicukiro', 'Nyarugenge'] },
  { province: 'Eastern Province', districts: ['Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana'] },
  { province: 'Northern Province', districts: ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'] },
  { province: 'Southern Province', districts: ['Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango'] },
  { province: 'Western Province', districts: ['Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'] },
];

export const ALL_DISTRICTS = RWANDA_DISTRICTS.flatMap((p) => p.districts);
