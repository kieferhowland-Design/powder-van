import type { Place } from "../lib/types";

/**
 * Major North American ski areas for search. Coordinates are approximate (about 1 km), which is finer
 * than the forecast model's grid. `elev` is mid-mountain in meters, halfway between base and summit.
 * Anything not listed can still be added by name through place search.
 */
type Row = [id: string, name: string, region: string, lat: number, lon: number, elev: number];

const ROWS: Row[] = [
  // Wyoming / Montana / Idaho
  ["jackson", "Jackson Hole", "Wyoming", 43.587, -110.828, 2500],
  ["targhee", "Grand Targhee", "Wyoming", 43.789, -110.958, 2650],
  ["snowking", "Snow King", "Wyoming", 43.468, -110.758, 2150],
  ["bigsky", "Big Sky", "Montana", 45.284, -111.401, 2700],
  ["bridger", "Bridger Bowl", "Montana", 45.817, -110.898, 2300],
  ["whitefish", "Whitefish Mountain", "Montana", 48.486, -114.354, 1800],
  ["lostrail", "Lost Trail", "Montana", 45.693, -113.951, 2300],
  ["discovery", "Discovery Basin", "Montana", 46.249, -113.238, 2250],
  ["sunvalley", "Sun Valley", "Idaho", 43.675, -114.372, 2350],
  ["brundage", "Brundage", "Idaho", 45.005, -116.155, 2150],
  ["tamarack", "Tamarack", "Idaho", 44.672, -116.122, 1850],
  ["schweitzer", "Schweitzer", "Idaho", 48.368, -116.623, 1600],
  ["silvermtn", "Silver Mountain", "Idaho", 47.50, -116.09, 1500],
  ["bogus", "Bogus Basin", "Idaho", 43.764, -116.102, 1900],
  // Utah
  ["alta", "Alta", "Utah", 40.588, -111.638, 2950],
  ["snowbird", "Snowbird", "Utah", 40.581, -111.656, 2900],
  ["brighton", "Brighton", "Utah", 40.598, -111.583, 2800],
  ["solitude", "Solitude", "Utah", 40.620, -111.592, 2750],
  ["parkcity", "Park City", "Utah", 40.651, -111.508, 2500],
  ["deervalley", "Deer Valley", "Utah", 40.637, -111.478, 2500],
  ["powmow", "Powder Mountain", "Utah", 41.379, -111.781, 2550],
  ["snowbasin", "Snowbasin", "Utah", 41.216, -111.857, 2350],
  ["beaver", "Beaver Mountain", "Utah", 41.968, -111.541, 2350],
  ["sundance", "Sundance", "Utah", 40.392, -111.588, 2300],
  ["brianhead", "Brian Head", "Utah", 37.702, -112.850, 3100],
  ["eagle-point", "Eagle Point", "Utah", 38.320, -112.384, 3000],
  // Colorado
  ["steamboat", "Steamboat", "Colorado", 40.457, -106.804, 2700],
  ["vail", "Vail", "Colorado", 39.606, -106.355, 3000],
  ["beavercreek", "Beaver Creek", "Colorado", 39.604, -106.517, 3000],
  ["breck", "Breckenridge", "Colorado", 39.480, -106.067, 3300],
  ["keystone", "Keystone", "Colorado", 39.605, -105.954, 3200],
  ["abasin", "Arapahoe Basin", "Colorado", 39.642, -105.872, 3500],
  ["copper", "Copper Mountain", "Colorado", 39.502, -106.151, 3250],
  ["winterpark", "Winter Park", "Colorado", 39.887, -105.763, 3100],
  ["loveland", "Loveland", "Colorado", 39.680, -105.898, 3500],
  ["eldora", "Eldora", "Colorado", 39.937, -105.583, 3050],
  ["aspen", "Aspen Highlands", "Colorado", 39.182, -106.855, 3050],
  ["snowmass", "Snowmass", "Colorado", 39.209, -106.950, 3050],
  ["crested", "Crested Butte", "Colorado", 38.899, -106.965, 3100],
  ["telluride", "Telluride", "Colorado", 37.937, -107.846, 3250],
  ["purgatory", "Purgatory", "Colorado", 37.630, -107.814, 2950],
  ["wolfcreek", "Wolf Creek", "Colorado", 37.472, -106.793, 3300],
  ["monarch", "Monarch", "Colorado", 38.512, -106.332, 3500],
  ["silverton", "Silverton Mountain", "Colorado", 37.885, -107.666, 3550],
  ["powderhorn", "Powderhorn", "Colorado", 39.069, -108.150, 2750],
  // New Mexico / Arizona
  ["taos", "Taos Ski Valley", "New Mexico", 36.596, -105.454, 3250],
  ["angelfire", "Angel Fire", "New Mexico", 36.393, -105.285, 2950],
  ["santafe", "Ski Santa Fe", "New Mexico", 35.796, -105.804, 3350],
  ["snowbowl", "Arizona Snowbowl", "Arizona", 35.331, -111.711, 3100],
  // California / Nevada
  ["palisades", "Palisades Tahoe", "California", 39.197, -120.235, 2300],
  ["alpine", "Alpine Meadows", "California", 39.164, -120.239, 2250],
  ["kirkwood", "Kirkwood", "California", 38.685, -120.065, 2500],
  ["heavenly", "Heavenly", "California / Nevada", 38.935, -119.940, 2650],
  ["northstar", "Northstar", "California", 39.274, -120.121, 2350],
  ["sugarbowl", "Sugar Bowl", "California", 39.300, -120.334, 2250],
  ["mtrose", "Mt. Rose", "Nevada", 39.315, -119.885, 2700],
  ["mammoth", "Mammoth Mountain", "California", 37.651, -119.037, 3000],
  ["junemtn", "June Mountain", "California", 37.768, -119.090, 2650],
  ["bigbear", "Big Bear", "California", 34.236, -116.890, 2350],
  ["shasta", "Mt. Shasta Ski Park", "California", 41.316, -122.200, 1950],
  // Pacific Northwest
  ["baker", "Mt. Baker", "Washington", 48.857, -121.665, 1500],
  ["stevens", "Stevens Pass", "Washington", 47.745, -121.089, 1500],
  ["crystal", "Crystal Mountain", "Washington", 46.935, -121.475, 1800],
  ["snoqualmie", "Summit at Snoqualmie", "Washington", 47.424, -121.413, 1100],
  ["whitepass", "White Pass", "Washington", 46.637, -121.392, 1700],
  ["mission", "Mission Ridge", "Washington", 47.293, -120.400, 1750],
  ["49north", "49 Degrees North", "Washington", 48.303, -117.564, 1500],
  ["meadows", "Mt. Hood Meadows", "Oregon", 45.331, -121.665, 1900],
  ["timberline", "Timberline", "Oregon", 45.331, -121.711, 1950],
  ["bachelor", "Mt. Bachelor", "Oregon", 43.979, -121.689, 2350],
  ["anthony", "Anthony Lakes", "Oregon", 44.961, -118.233, 2350],
  // Alaska
  ["alyeska", "Alyeska", "Alaska", 60.970, -149.098, 600],
  // British Columbia
  ["whistler", "Whistler Blackcomb", "BC", 50.108, -122.948, 1600],
  ["revelstoke", "Revelstoke", "BC", 50.958, -118.163, 1900],
  ["kickinghorse", "Kicking Horse", "BC", 51.297, -117.048, 1800],
  ["fernie", "Fernie", "BC", 49.463, -115.087, 1600],
  ["red", "RED Mountain", "Rossland, BC", 49.103, -117.846, 1800],
  ["whitewater", "Whitewater", "Nelson, BC", 49.443, -117.144, 1950],
  ["sunpeaks", "Sun Peaks", "BC", 50.883, -119.887, 1900],
  ["silverstar", "Silver Star", "Vernon, BC", 50.359, -119.060, 1750],
  ["bigwhite", "Big White", "Kelowna, BC", 49.722, -118.929, 2000],
  ["panorama", "Panorama", "Invermere, BC", 50.460, -116.238, 2000],
  ["kimberley", "Kimberley", "BC", 49.682, -116.005, 1700],
  ["apex", "Apex Mountain", "Penticton, BC", 49.390, -119.904, 2000],
  ["mtwashington", "Mount Washington", "Vancouver Island, BC", 49.742, -125.297, 1400],
  ["cypress", "Cypress Mountain", "BC", 49.396, -123.204, 1250],
  ["baldface", "Baldface Lodge", "Nelson, BC", 49.67, -117.23, 2000],
  ["hudsonbay", "Hudson Bay Mountain", "Smithers, BC", 54.80, -127.27, 1500],
  // Alberta
  ["lakelouise", "Lake Louise", "Banff NP, AB", 51.441, -116.162, 2200],
  ["sunshine", "Sunshine Village", "Banff NP, AB", 51.078, -115.782, 2300],
  ["norquay", "Mt. Norquay", "Banff NP, AB", 51.203, -115.600, 1950],
  ["nakiska", "Nakiska", "Alberta", 50.943, -115.150, 1950],
  ["marmot", "Marmot Basin", "Jasper NP, AB", 52.800, -118.083, 2100],
  ["castle", "Castle Mountain", "Alberta", 49.317, -114.411, 1950],
  // Eastern Canada
  ["tremblant", "Tremblant", "Quebec", 46.210, -74.585, 600],
  ["montsaintanne", "Mont-Sainte-Anne", "Quebec", 47.075, -70.904, 450],
  ["massif", "Le Massif", "Quebec", 47.284, -70.596, 450],
  ["bluemtn", "Blue Mountain", "Ontario", 44.501, -80.316, 350],
  ["marblemtn", "Marble Mountain", "Newfoundland", 49.016, -57.840, 300],
  // Northeast US
  ["jay", "Jay Peak", "Vermont", 44.938, -72.505, 850],
  ["stowe", "Stowe", "Vermont", 44.530, -72.781, 850],
  ["sugarbush", "Sugarbush", "Vermont", 44.136, -72.894, 850],
  ["killington", "Killington", "Vermont", 43.626, -72.797, 850],
  ["madriver", "Mad River Glen", "Vermont", 44.202, -72.918, 800],
  ["smuggs", "Smugglers' Notch", "Vermont", 44.588, -72.790, 800],
  ["okemo", "Okemo", "Vermont", 43.402, -72.717, 750],
  ["stratton", "Stratton", "Vermont", 43.113, -72.908, 850],
  ["sugarloaf", "Sugarloaf", "Maine", 45.031, -70.313, 800],
  ["sundayriver", "Sunday River", "Maine", 44.473, -70.857, 600],
  ["saddleback", "Saddleback", "Maine", 44.936, -70.506, 900],
  ["cannon", "Cannon", "New Hampshire", 44.156, -71.699, 900],
  ["loon", "Loon Mountain", "New Hampshire", 44.036, -71.621, 650],
  ["wildcat", "Wildcat", "New Hampshire", 44.264, -71.240, 900],
  ["bretton", "Bretton Woods", "New Hampshire", 44.258, -71.441, 700],
  ["whiteface", "Whiteface", "New York", 44.366, -73.903, 900],
  ["gore", "Gore Mountain", "New York", 43.673, -74.006, 700],
  ["hunter", "Hunter Mountain", "New York", 42.202, -74.230, 800],
  // Midwest
  ["boyne", "Boyne Mountain", "Michigan", 45.164, -84.932, 300],
  ["bohemia", "Mount Bohemia", "Michigan", 47.392, -88.019, 350],
  ["lutsen", "Lutsen Mountains", "Minnesota", 47.664, -90.718, 450],
];

export const RESORTS: Place[] = ROWS.map(([id, name, region, lat, lon, elev]) => ({ id, name, region, lat, lon, elev }));

/** Case- and accent-insensitive search across name and region, best matches first. */
export function searchResorts(query: string, limit = 8): Place[] {
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return [];
  const scored: [number, Place][] = [];
  for (const r of RESORTS) {
    const n = norm(r.name), g = norm(r.region);
    const score = n.startsWith(q) ? 0 : n.split(/[\s.'-]+/).some(w => w.startsWith(q)) ? 1 : n.includes(q) ? 2 : g.includes(q) ? 3 : -1;
    if (score >= 0) scored.push([score, r]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).slice(0, limit).map(x => x[1]);
}
