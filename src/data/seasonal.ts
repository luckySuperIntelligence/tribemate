/** Seasonal collections shown on Home by calendar month (1–12). */
export type Season = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  colors: [string, string];
  months: number[];
  /** Assistant prompts that open the matching suggestions. */
  prompts: string[];
  /** Listing tags and event kinds that belong to this collection. */
  tags?: string[];
  eventKinds?: string[];
};

export const SEASONS: Season[] = [
  { id: 'winter', title: 'Winter warmers', subtitle: 'Jackets, heaters, desert camping and cosy cafés', icon: 'snow', colors: ['#2F7BFF', '#7C4DFF'], months: [12, 1, 2], prompts: ['Buy a winter jacket', 'Room heater second-hand', 'Desert camping this weekend'], tags: ['winter'], eventKinds: ['seasonal'] },
  { id: 'holidays', title: 'Christmas & New Year', subtitle: 'Carols, potlucks and family outings', icon: 'gift', colors: ['#F03E3E', '#FF8A00'], months: [12], prompts: ['Christmas events near me', 'Family restaurants for New Year'], eventKinds: ['festival'] },
  { id: 'jan-fest', title: 'Sankranti, Pongal & Republic Day', subtitle: 'Celebrations from home, here', icon: 'sunny', colors: ['#FF8A00', '#E8458B'], months: [1], prompts: ['Sankranti celebration', 'Indian events this month'], eventKinds: ['festival', 'cultural'] },
  { id: 'ramadan', title: 'Ramadan & Eid ready', subtitle: 'Groceries, iftar spots and gifts — dates follow the moon sighting', icon: 'moon', colors: ['#12B886', '#1E2A78'], months: [1, 2, 3], prompts: ['Dates and groceries near me', 'Family iftar restaurants'] },
  { id: 'summer', title: 'Beat the heat', subtitle: 'AC service, pools and indoor fun', icon: 'thermometer', colors: ['#FF5A3C', '#F59F00'], months: [5, 6, 7, 8], prompts: ['AC repair today', 'Indoor activities for kids', 'Gym with swimming pool'] },
  { id: 'school', title: 'Back to school', subtitle: 'Tutors, uniforms, school buses', icon: 'school', colors: ['#4C6EF5', '#0FA3A3'], months: [8, 9], prompts: ['Maths tutor nearby', 'School bags and uniforms'] },
];

export const seasonsNow = (d = new Date()) => SEASONS.filter((s) => s.months.includes(d.getMonth() + 1));
