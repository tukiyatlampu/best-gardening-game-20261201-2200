// VERDANT HOLLOW — config.js
// One job: every number the game balances on. Crops, seasons, tools, quests,
// market prices. No logic here, only tables — sim.js reads them, render.js draws them.

export const GAME = {
  title: 'VERDANT HOLLOW',
  subtitle: '18 crops · 4 seasons · 24 plots · 8 tools · 12 quests',
  width: 1280,
  height: 800,
  startCoins: 120,
  daysPerSeason: 7,
  plotsPerTerrace: 6,
};

// Four named terraces, each its own palette, soil and crop home.
export const TERRACES = [
  { id: 'sunny', name: 'SUNNY TERRACE', soil: '#7a5230', bed: '#8d5f36', grass: '#79b34a', accent: '#f2c14e', blurb: 'Sun-lovers · +10% growth' },
  { id: 'herb', name: 'HERB NOOK', soil: '#5d4a33', bed: '#6f5a3e', grass: '#5da24f', accent: '#9be15d', blurb: 'Herbs & greens · +1 yield' },
  { id: 'orchard', name: 'ORCHARD ROW', soil: '#6b4a2f', bed: '#7d5738', grass: '#6fae4e', accent: '#e07840', blurb: 'Fruit & vines · +15% price' },
  { id: 'moonlit', name: 'MOONLIT POND', soil: '#4a3a4a', bed: '#584a58', grass: '#4f8f7b', accent: '#7fd4c1', blurb: 'Shade & fungi · night bloom' },
];

// Seasons in year order. affinity: crops whose season matches grow 1.5x and pay 1.5x.
export const SEASONS = [
  { id: 'spring', name: 'SPRING', color: '#8fd07a', sky: '#bfe8a8', days: 7 },
  { id: 'summer', name: 'SUMMER', color: '#f2c14e', sky: '#ffe9a8', days: 7 },
  { id: 'autumn', name: 'AUTUMN', color: '#e07840', sky: '#f7c489', days: 7 },
  { id: 'winter', name: 'WINTER', color: '#7fb8d4', sky: '#cfe8f2', days: 7 },
];

// Crop: id, name, emoji-free draw key, growDays, seedCost, basePrice, yield, season, terrace, colour.
// Tiers: FAST 2-3d (quick cash), MID 4-5d (steady), SLOW 6-9d (big payoff, festival bait).
export const CROPS = [
  { id: 'radish',    name: 'Radish',     days: 2, seed: 4,  price: 9,   yield: 3, season: 'spring', terrace: 'herb',    sprout: '#7ec850', ripe: '#e14b6a', shape: 'root' },
  { id: 'lettuce',   name: 'Lettuce',    days: 2, seed: 5,  price: 8,   yield: 3, season: 'spring', terrace: 'herb',    sprout: '#a8e063', ripe: '#5da24f', shape: 'leaf' },
  { id: 'chive',     name: 'Chive',      days: 3, seed: 6,  price: 12,  yield: 2, season: 'spring', terrace: 'herb',    sprout: '#6fbf5a', ripe: '#3f8f3a', shape: 'leaf' },
  { id: 'pea',       name: 'Pea Shoot',  days: 3, seed: 6,  price: 13,  yield: 3, season: 'spring', terrace: 'sunny',   sprout: '#8fd07a', ripe: '#4caf50', shape: 'vine' },
  { id: 'strawberry',name:'Strawberry', days: 3, seed: 9,  price: 16,  yield: 4, season: 'spring', terrace: 'orchard', sprout: '#5da24f', ripe: '#e83e5a', shape: 'berry' },
  { id: 'carrot',    name: 'Carrot',     days: 4, seed: 8,  price: 15,  yield: 3, season: 'autumn', terrace: 'sunny',   sprout: '#7ec850', ripe: '#ed7a2e', shape: 'root' },
  { id: 'tomato',    name: 'Tomato',     days: 4, seed: 10, price: 18,  yield: 4, season: 'summer', terrace: 'sunny',   sprout: '#5da24f', ripe: '#e23b2e', shape: 'fruit' },
  { id: 'corn',      name: 'Corn',       days: 5, seed: 11, price: 20,  yield: 3, season: 'summer', terrace: 'sunny',   sprout: '#8fd07a', ripe: '#f2c14e', shape: 'stalk' },
  { id: 'bean',      name: 'Runner Bean',days: 5, seed: 10, price: 19,  yield: 4, season: 'summer', terrace: 'orchard', sprout: '#6fbf5a', ripe: '#7a9e3f', shape: 'vine' },
  { id: 'sunflower', name: 'Sunflower',  days: 5, seed: 12, price: 22,  yield: 2, season: 'summer', terrace: 'sunny',   sprout: '#7ec850', ripe: '#f7b500', shape: 'flower' },
  { id: 'eggplant',  name: 'Eggplant',   days: 6, seed: 14, price: 26,  yield: 3, season: 'autumn', terrace: 'orchard', sprout: '#5da24f', ripe: '#6a3fa0', shape: 'fruit' },
  { id: 'lavender',  name: 'Lavender',   days: 6, seed: 13, price: 28,  yield: 2, season: 'summer', terrace: 'herb',    sprout: '#8a9ec7', ripe: '#8a5fc0', shape: 'flower' },
  { id: 'pumpkin',   name: 'Pumpkin',    days: 7, seed: 16, price: 34,  yield: 2, season: 'autumn', terrace: 'sunny',   sprout: '#5da24f', ripe: '#ed7a2e', shape: 'fruit' },
  { id: 'blueberry', name: 'Blueberry',  days: 7, seed: 18, price: 32,  yield: 4, season: 'autumn', terrace: 'orchard', sprout: '#4f7f3f', ripe: '#3f5fb0', shape: 'berry' },
  { id: 'melon',     name: 'Melon',      days: 8, seed: 20, price: 42,  yield: 2, season: 'summer', terrace: 'sunny',   sprout: '#5da24f', ripe: '#7ac74f', shape: 'fruit' },
  { id: 'grape',     name: 'Grapevine',  days: 8, seed: 22, price: 44,  yield: 3, season: 'autumn', terrace: 'orchard', sprout: '#4f7f3f', ripe: '#7a3fa0', shape: 'vine' },
  { id: 'apple',     name: 'Apple Tree', days: 9, seed: 26, price: 58,  yield: 3, season: 'autumn', terrace: 'orchard', sprout: '#4f7f3f', ripe: '#d42a2a', shape: 'tree' },
  { id: 'mooncap',   name: 'Mooncap',    days: 9, seed: 30, price: 90,  yield: 1, season: 'winter', terrace: 'moonlit', sprout: '#b8c7d4', ripe: '#d4e8f2', shape: 'shroom' },
];

// Tools: key, name, cost per use (0 = free), verb shown on the plot.
export const TOOLS = [
  { id: 'trowel',  key: '1', name: 'Trowel',       cost: 0, verb: 'Plant' },
  { id: 'can',     key: '2', name: 'Watering Can', cost: 0, verb: 'Water' },
  { id: 'hoe',     key: '3', name: 'Hoe',          cost: 0, verb: 'Till' },
  { id: 'shears',  key: '4', name: 'Shears',       cost: 0, verb: 'Harvest' },
  { id: 'compost', key: '5', name: 'Compost',      cost: 6, verb: 'Feed soil' },
  { id: 'fert',    key: '6', name: 'Fertiliser',   cost: 8, verb: 'Boost growth' },
  { id: 'spray',   key: '7', name: 'Bug Spray',    cost: 5, verb: 'Clear aphids' },
  { id: 'crow',    key: '8', name: 'Scarecrow',    cost: 15, verb: 'Guard plot' },
];

// Weather: id, name, effect on moisture, chance weight.
export const WEATHER = [
  { id: 'sunny',  name: 'Sunny',   moisture: -25, weight: 5 },
  { id: 'cloudy', name: 'Cloudy',  moisture: -15, weight: 3 },
  { id: 'rain',   name: 'Rain',    moisture: +60, weight: 2 },
  { id: 'storm',  name: 'Storm',   moisture: +80, weight: 1 },
];

// Quests in teaching order: name, goal text, check, reward coins.
export const QUESTS = [
  { id: 'q1',  name: 'First Sprout',    goal: 'Plant 3 seeds',            reward: 15 },
  { id: 'q2',  name: 'Water Wisdom',    goal: 'Water 6 plots in one day', reward: 15 },
  { id: 'q3',  name: 'First Harvest',   goal: 'Harvest 5 crops',          reward: 20 },
  { id: 'q4',  name: 'Market Day',      goal: 'Sell 10 crops at market',  reward: 25 },
  { id: 'q5',  name: 'Full Bed',        goal: 'Fill one terrace (6 plots)', reward: 25 },
  { id: 'q6',  name: 'Bee Friend',      goal: 'Keep bees happy 3 days',   reward: 30 },
  { id: 'q7',  name: 'Compost King',    goal: 'Compost 4 plots',          reward: 30 },
  { id: 'q8',  name: 'Aphid Patrol',    goal: 'Clear 3 aphid attacks',    reward: 35 },
  { id: 'q9',  name: 'Season Star',     goal: 'Harvest 4 in-season crops', reward: 40 },
  { id: 'q10', name: 'Orchardist',     goal: 'Harvest 3 fruit crops',     reward: 45 },
  { id: 'q11', name: 'Slow Gold',       goal: 'Harvest a 7+ day crop',     reward: 50 },
  { id: 'q12', name: 'Festival Ready',  goal: 'Score 500+ at Harvest Festival', reward: 80 },
];

export const FESTIVAL = {
  name: 'HARVEST FESTIVAL',
  // Points: variety x40 + in-season x25 + total yield x5 + quests done x30.
  varietyPts: 40, seasonPts: 25, yieldPts: 5, questPts: 30,
};

export function cropById(id) { return CROPS.find((c) => c.id === id); }
export function seasonById(id) { return SEASONS.find((s) => s.id === id); }
export function terraceById(id) { return TERRACES.find((t) => t.id === id); }
export function toolById(id) { return TOOLS.find((t) => t.id === id); }
