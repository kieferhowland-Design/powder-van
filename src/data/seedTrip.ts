import type { Trip } from "../lib/types";

/** The original 9-resort route. Prices and policies as posted on each site, Nov 2026. */
export const SEED_TRIP: Trip = {
  "id": "winter-van-route",
  "name": "Winter Van Route",
  "stops": [
    {
      "id": "jackson",
      "name": "Jackson Hole",
      "region": "Wyoming",
      "lat": 43.587,
      "lon": -110.828,
      "elev": 2500,
      "details": {
        "status": "no",
        "statusText": "No overnight in Teton Village lots",
        "sleep": {
          "tag": "ok",
          "name": "Colter Bay winter lot",
          "details": "Grand Teton NP · $5 a night, Dec 1–Apr 15 · pay at the Moran Entrance · 1 hr+ to Teton Village",
          "mapQuery": "Colter Bay Visitor Center Grand Teton"
        },
        "amenities": {
          "power": "None",
          "water": "Fill in Jackson before you go",
          "shower": "Heated restroom only (reported)",
          "generator": "Ask a ranger",
          "dump": "Dump in Jackson first",
          "gym": "No Planet Fitness found in Jackson"
        },
        "options": [
          {
            "tag": "ok",
            "name": "Colter Bay winter lot",
            "details": "$5 a night. In winter it's the only legal place to sleep in your van inside Grand Teton.",
            "mapQuery": "Colter Bay Visitor Center Grand Teton"
          },
          {
            "tag": "rep",
            "name": "Albertsons, Jackson",
            "details": "iOverlander users call it the one lot in town that tolerates winter nights. Not official. Leave early.",
            "mapQuery": "Albertsons Jackson WY"
          },
          {
            "tag": "pay",
            "name": "Fireside Resort, Wilson",
            "details": "Paid backup 10 min from the resort, with winter electric, showers and water. 307-733-1177.",
            "mapQuery": "Fireside Resort Jackson Hole Wilson WY"
          },
          {
            "tag": "no",
            "name": "Town of Jackson streets",
            "details": "Overnight street parking is illegal, and police enforce it. One report says they came by at 3:30 am."
          }
        ],
        "notes": [
          "Sleeping in a vehicle in Grand Teton is only allowed in campsites, which in winter means the Colter Bay lot.",
          "Teton Pass closes in storms. Leave margin on travel days.",
          "Grand Targhee sells Lot 2 van camping for $39–50 if you ride there."
        ],
        "source": "curated"
      }
    },
    {
      "id": "bigsky",
      "name": "Big Sky",
      "region": "Montana",
      "lat": 45.284,
      "lon": -111.401,
      "elev": 2700,
      "details": {
        "status": "no",
        "statusText": "Resort bans camping on all its property",
        "sleep": {
          "tag": "rep",
          "name": "Hwy 191 snowmobile staging area",
          "details": "A couple miles south of the Hwy 64 (Big Sky) turnoff · reported by skiers, not official",
          "mapQuery": "snowmobile trailhead US-191 Big Sky MT"
        },
        "amenities": {
          "power": "None",
          "water": "Fill in Jackson or Bozeman first",
          "shower": "Planet Fitness, Bozeman",
          "generator": "Not posted",
          "dump": "Bozeman or West Yellowstone",
          "gym": "Bozeman · 1475 N 19th Ave · about 1 hr"
        },
        "options": [
          {
            "tag": "rep",
            "name": "Hwy 191 snowmobile staging area",
            "details": "Skiers report sleeping here. No services. Check for posted signs before you settle in.",
            "mapQuery": "snowmobile trailhead US-191 Big Sky MT"
          },
          {
            "tag": "rep",
            "name": "Pullout on Hwy 64",
            "details": "Reported just before the turn to Mountain Village. Park well off the road for plows.",
            "mapQuery": "Big Sky Mountain Village MT"
          },
          {
            "tag": "rep",
            "name": "Bozeman, about 1 hr away",
            "details": "One iOverlander user says Bozeman allows overnight parking on public property. The Walmart has posted no-overnight signs.",
            "mapQuery": "Bozeman MT"
          },
          {
            "tag": "pay",
            "name": "Hipcamp host",
            "details": "For example Beehive Basin Basecamp, about 4 mi from the resort, room for 1 van.",
            "mapQuery": "Beehive Basin Trailhead Big Sky MT"
          },
          {
            "tag": "no",
            "name": "Any Big Sky Resort lot",
            "details": "Banned, including Madison Base and Pony Express. Town Center bans visitors overnight too."
          }
        ],
        "notes": [
          "Forum regulars rate Big Sky the toughest resort on the route for sleeping over.",
          "Most Gallatin Canyon campgrounds are closed in winter."
        ],
        "source": "curated"
      }
    },
    {
      "id": "red",
      "name": "RED Mountain",
      "region": "Rossland, BC",
      "lat": 49.103,
      "lon": -117.846,
      "elev": 1800,
      "details": {
        "status": "yes",
        "statusText": "Lower lot · listed as free",
        "sleep": {
          "tag": "ok",
          "name": "RED lower lot",
          "details": "Free per the resort's page · permit from the attendant after 3 pm · 14 nights max",
          "mapQuery": "RED Mountain Resort Rossland BC"
        },
        "amenities": {
          "power": "None",
          "water": "None listed. Fill in Trail or Rossland",
          "shower": "Not listed. Ask about the day lodge",
          "generator": "Not posted. Ask the attendant",
          "dump": "None listed",
          "gym": "No Planet Fitness nearby"
        },
        "options": [
          {
            "tag": "ok",
            "name": "RED lower lot",
            "details": "Free and official. The best deal on the whole route.",
            "mapQuery": "RED Mountain Resort Rossland BC"
          },
          {
            "tag": "rep",
            "name": "Walmart, Trail",
            "details": "Mixed reports: one RVer was told yes, another got an emphatic no. Ask at customer service.",
            "mapQuery": "Walmart Trail BC"
          },
          {
            "tag": "mem",
            "name": "Harvest Hosts farm, Rossland",
            "details": "No nightly fee if you have a Harvest Hosts membership.",
            "mapQuery": "Rossland BC"
          }
        ],
        "notes": [
          "An older resort page said $30 CAD a night, card or debit only. Have a card ready.",
          "First stop after the border. Restock groceries here."
        ],
        "source": "curated"
      }
    },
    {
      "id": "sunpeaks",
      "name": "Sun Peaks",
      "region": "BC",
      "lat": 50.883,
      "lon": -119.887,
      "elev": 1900,
      "details": {
        "status": "yes",
        "statusText": "Lot P5 · $22.50 CAD + tax",
        "sleep": {
          "tag": "pay",
          "name": "Sun Peaks Lot P5",
          "details": "$22.50 CAD + tax · book online · check-in 1 pm, out 11 am · 14 nights max",
          "mapQuery": "Sun Peaks Resort Parking Lot 5",
          "phone": "250-578-5474"
        },
        "amenities": {
          "power": "None",
          "water": "None listed in winter. Fill in Kamloops",
          "shower": "Alpine Fitness, 3200 Village Way · $5",
          "generator": "9 am–9 pm only · inverter OK",
          "dump": "Closed in ski season",
          "gym": "Kamloops · 945 Columbia St W"
        },
        "options": [
          {
            "tag": "pay",
            "name": "Lot P5",
            "details": "The cheapest legal option on the mountain. Worth paying for.",
            "mapQuery": "Sun Peaks Resort Parking Lot 5"
          },
          {
            "tag": "rep",
            "name": "BC Recreation Sites",
            "details": "The resort suggests McGillivray Lake (10 min east) and Heffley Lake (10 min west). Nobody reports whether they're plowed in winter.",
            "mapQuery": "McGillivray Lake Recreation Site BC"
          },
          {
            "tag": "rep",
            "name": "Costco, Kamloops",
            "details": "iOverlander users report overnight parking allowed. Walmart Kamloops posts a 3-hour limit.",
            "mapQuery": "Costco Kamloops BC"
          },
          {
            "tag": "no",
            "name": "Any road in Sun Peaks",
            "details": "No parking on any road in the municipality from Nov 1 to Apr 30."
          }
        ],
        "notes": [
          "Quiet hours are 11 pm to 8 am.",
          "Washrooms are at the East Village Centre. The code comes in your booking email."
        ],
        "source": "curated"
      }
    },
    {
      "id": "silverstar",
      "name": "Silver Star",
      "region": "Vernon, BC",
      "lat": 50.359,
      "lon": -119.06,
      "elev": 1750,
      "details": {
        "status": "call",
        "statusText": "Unclear. Call before you go",
        "sleep": {
          "tag": "rep",
          "name": "Morphet Meadows dog park",
          "details": "Buchanan Rd, Vernon · no 'no overnight' signs, pit toilet, quiet (iOverlander)",
          "mapQuery": "Morphet Meadows Dog Park Vernon BC"
        },
        "amenities": {
          "power": "None",
          "water": "Ask when you call SilverStar",
          "shower": "Village showers · $15 card (confirm for winter)",
          "generator": "Not posted",
          "dump": "Ask when you call",
          "gym": "Vernon · 4506 27th St"
        },
        "options": [
          {
            "tag": "rep",
            "name": "Morphet Meadows dog park",
            "details": "Flat lot, no posted overnight ban. Dog walkers show up in the morning.",
            "mapQuery": "Morphet Meadows Dog Park Vernon BC"
          },
          {
            "tag": "rep",
            "name": "SilverStar snowshoe parking",
            "details": "A lot away from the resort. One report saw no signs, another saw no-camping signs. Look before you stay.",
            "mapQuery": "SilverStar Mountain Resort Vernon"
          },
          {
            "tag": "mem",
            "name": "Boondockers Welcome host, Silver Star Rd",
            "details": "10 min out of Vernon toward the hill, rigs under 25 ft. Your 144 fits.",
            "mapQuery": "Silver Star Road Vernon BC"
          },
          {
            "tag": "pay",
            "name": "Upper BX Creek Campground",
            "details": "$32, if it's open and plowed in winter.",
            "mapQuery": "Upper BX Creek Campground SilverStar"
          }
        ],
        "notes": [
          "A recent guide says there's no overnight RV parking at SilverStar in winter.",
          "Vernon is about 22 km below the resort."
        ],
        "source": "curated"
      }
    },
    {
      "id": "revelstoke",
      "name": "Revelstoke",
      "region": "BC",
      "lat": 50.958,
      "lon": -118.163,
      "elev": 1900,
      "details": {
        "status": "no",
        "statusText": "Resort now bans overnight parking",
        "sleep": {
          "tag": "rep",
          "name": "Revelstoke rest area, Hwy 1",
          "details": "Free · iOverlander users call it legal · pit toilets · truck and train noise",
          "mapQuery": "Revelstoke rest area Trans-Canada Highway"
        },
        "amenities": {
          "power": "None",
          "water": "City station, end of Powerhouse Rd",
          "shower": "Boulder Mountain (paid) or rec centre",
          "generator": "Not posted",
          "dump": "City station, end of Powerhouse Rd",
          "gym": "No Planet Fitness nearby"
        },
        "options": [
          {
            "tag": "rep",
            "name": "Revelstoke rest area",
            "details": "Big lot off Hwy 1. Semis overnight too, so bring earplugs. Park on the far side by the woods.",
            "mapQuery": "Revelstoke rest area Trans-Canada Highway"
          },
          {
            "tag": "pay",
            "name": "Boulder Mountain Resort",
            "details": "Paid backup with 15/30/50A power, free hot showers and laundry. 250-837-4420.",
            "mapQuery": "Boulder Mountain Resort Revelstoke"
          },
          {
            "tag": "no",
            "name": "Residential streets",
            "details": "Overnight stays are banned in Revelstoke's residential areas and CSRD Area B."
          },
          {
            "tag": "no",
            "name": "Resort lots",
            "details": "Now prohibited. Older posts about one free night are out of date."
          }
        ],
        "notes": [
          "The resort's main paved lot is for cars with 2 or more people.",
          "The Powerhouse Rd station has potable and rinse water."
        ],
        "source": "curated"
      }
    },
    {
      "id": "lakelouise",
      "name": "Lake Louise",
      "region": "Banff NP, AB",
      "lat": 51.441,
      "lon": -116.162,
      "elev": 2200,
      "details": {
        "status": "no",
        "statusText": "National park: designated campgrounds only",
        "sleep": {
          "tag": "pay",
          "name": "Lake Louise hard-sided campground",
          "details": "The only legal place to sleep near the hill in winter · self-register",
          "mapQuery": "Lake Louise Hard-Sided Campground"
        },
        "amenities": {
          "power": "Electric at every site",
          "water": "Tap at the shower building",
          "shower": "Yes",
          "generator": "Not needed on power",
          "dump": "On site, if not frozen",
          "gym": "Calgary · about 2 hr"
        },
        "options": [
          {
            "tag": "pay",
            "name": "Lake Louise campground",
            "details": "Worth paying for. You get power, showers and water in one stop, so plan your fill-ups around it.",
            "mapQuery": "Lake Louise Hard-Sided Campground"
          },
          {
            "tag": "ok",
            "name": "Stoney Nakoda Casino, Morley",
            "details": "Free and official, but about 1 hr 20 east. A better fit for Sunshine.",
            "mapQuery": "Stoney Nakoda Resort Casino"
          },
          {
            "tag": "no",
            "name": "Overflow lot on Hwy 1",
            "details": "Closed in winter, with no-overnight signs."
          },
          {
            "tag": "no",
            "name": "Lake Louise Lakeshore lot",
            "details": "Overnight only with a backcountry permit."
          }
        ],
        "notes": [
          "You need a Parks Canada pass to stop anywhere in the park.",
          "Cell service is limited. Download offline maps."
        ],
        "source": "curated"
      }
    },
    {
      "id": "sunshine",
      "name": "Sunshine Village",
      "region": "Banff NP, AB",
      "lat": 51.078,
      "lon": -115.782,
      "elev": 2300,
      "details": {
        "status": "no",
        "statusText": "No overnight camping at the resort",
        "sleep": {
          "tag": "ok",
          "name": "Stoney Nakoda Resort & Casino",
          "details": "Morley, Hwy 1 at Hwy 40 · free RV parking, register at the front desk · roughly 50 min to Sunshine",
          "mapQuery": "Stoney Nakoda Resort Casino"
        },
        "amenities": {
          "power": "None",
          "water": "Ask at the front desk",
          "shower": "Banff Upper Hot Springs · $19.75",
          "generator": "No fires or grills in the lot",
          "dump": "Keep waste contained. Dump at Tunnel Mtn",
          "gym": "Calgary · 2555 32 St NE · about 1 hr"
        },
        "options": [
          {
            "tag": "ok",
            "name": "Stoney Nakoda Resort & Casino",
            "details": "Free with front-desk registration. Washrooms and wifi inside.",
            "mapQuery": "Stoney Nakoda Resort Casino"
          },
          {
            "tag": "pay",
            "name": "Tunnel Mountain Village II",
            "details": "In Banff, about 20 min to the gondola, with power and showers.",
            "mapQuery": "Tunnel Mountain Village II Campground Banff"
          },
          {
            "tag": "no",
            "name": "Canmore streets and lots",
            "details": "A bylaw bans sleeping in a vehicle in public places from 10 pm to 8 am. Safe Park is only for Bow Valley workers."
          },
          {
            "tag": "no",
            "name": "Trailheads in the park",
            "details": "Sleeping in Banff NP is campground-only."
          }
        ],
        "notes": [
          "The casino's RV rules: designated area only, no external speakers, and waste stays in the RV.",
          "Morley is outside the park, so you'll pass a park gate each day."
        ],
        "source": "curated"
      }
    },
    {
      "id": "panorama",
      "name": "Panorama",
      "region": "Invermere, BC",
      "lat": 50.46,
      "lon": -116.238,
      "elev": 2000,
      "details": {
        "status": "no",
        "statusText": "No camping anywhere in the resort area",
        "sleep": {
          "tag": "pay",
          "name": "Fairmont Hot Springs RV Resort",
          "details": "5225 Fairmont Resort Rd · about 40–45 min to Panorama · hot springs included",
          "mapQuery": "Fairmont Hot Springs RV Resort BC",
          "phone": "250-345-6033"
        },
        "amenities": {
          "power": "15A winter sites. Go light",
          "water": "Ask at the office",
          "shower": "Yes, plus hot springs",
          "generator": "Ask at check-in",
          "dump": "Ask at the office",
          "gym": "No Planet Fitness nearby"
        },
        "options": [
          {
            "tag": "rep",
            "name": "Invermere visitor centre",
            "details": "One RVer asked and was allowed to stay. There was a free potable hose at the building. Ask first.",
            "mapQuery": "Invermere Visitor Centre BC"
          },
          {
            "tag": "rep",
            "name": "Crown land near Radium",
            "details": "Free and common in summer. Winter road access is unlikely.",
            "mapQuery": "Red Rock Road Radium Hot Springs BC"
          },
          {
            "tag": "pay",
            "name": "Hipcamp hosts",
            "details": "A few hosts near Invermere, some with electrical hookups.",
            "mapQuery": "Invermere BC"
          },
          {
            "tag": "no",
            "name": "Panorama resort area",
            "details": "No camping anywhere in the Controlled Recreation Area."
          }
        ],
        "notes": [
          "This is the hardest stop to do for free. Paying for 1–2 nights here is probably worth it.",
          "A free Mountain & Valley Shuttle runs between Invermere and Panorama in winter."
        ],
        "source": "curated"
      }
    }
  ],
  "watch": [
    {
      "id": "steamboat",
      "name": "Steamboat",
      "region": "Colorado",
      "lat": 40.457,
      "lon": -106.804,
      "elev": 2700
    }
  ],
  "checklist": [
    {
      "id": "c0",
      "text": "Book Fireside Resort, Jackson (start and finish)",
      "done": false
    },
    {
      "id": "c1",
      "text": "Find a Hipcamp host near Big Sky or plan Bozeman",
      "done": false
    },
    {
      "id": "c2",
      "text": "Book Sun Peaks P5 nights online",
      "done": false
    },
    {
      "id": "c3",
      "text": "Call SilverStar about winter overnights and Upper BX",
      "done": false
    },
    {
      "id": "c4",
      "text": "Book Boulder Mountain Resort, Revelstoke",
      "done": false
    },
    {
      "id": "c5",
      "text": "Reserve Lake Louise and/or Tunnel Mountain II",
      "done": false
    },
    {
      "id": "c6",
      "text": "Buy a Parks Canada Discovery Pass",
      "done": false
    },
    {
      "id": "c7",
      "text": "Book Fairmont Hot Springs RV Resort",
      "done": false
    },
    {
      "id": "c8",
      "text": "Ask RED about the fee and after-hours washrooms",
      "done": false
    },
    {
      "id": "c9",
      "text": "Confirm your PF Black Card works in Canada",
      "done": false
    },
    {
      "id": "c10",
      "text": "Consider a Harvest Hosts / Boondockers Welcome membership",
      "done": false
    }
  ],
  "updatedAt": "2026-11-28T00:00:00.000Z"
};
