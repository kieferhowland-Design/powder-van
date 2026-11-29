# Daily powder report: scheduled task prompt

Paste everything below the line into the scheduled task. The task needs the **kieferhowland-design/powder-van** repository and the **powder-van** environment, and runs daily at 5:33 am Mountain.

---

Daily powder report for the Untracked app (repo kieferhowland-design/powder-van, live at https://kieferhowland-design.github.io/powder-van/). It should be saved by about 6 am Mountain time.

1. Work in the powder-van repository checkout. Run: git checkout main && git pull --rebase origin main.
2. Research where the best snow in North America is now and over the next 3 days. Use WebSearch (several searches, at least one in "extended" mode), then read the most useful pages in full with WebFetch: Reddit (r/skiing, r/snowboarding, r/icecoast, regional subs), OpenSnow daily snows (US + Canada, Chase, Colorado, Utah, Montana, Wyoming, BC, Alberta), Powderchasers, OnTheSnow "Snow Before You Go", Snow-Forecast's weekly roundup, SnowBrains. Only use items dated within the last 3 days, and prefer reported snow-stake totals over model numbers for the last 24 hours. Cover the route stops (Jackson Hole, Big Sky, RED Mountain, Sun Peaks, Silver Star, Revelstoke, Lake Louise, Sunshine Village, Panorama) and the forecast-only spots (Steamboat, Alta).
3. Overwrite public/intel.json with exactly:
   {"updated": "<now, ISO 8601 UTC>", "headline": "<one plain sentence: the single best place to be>", "picks": [{"place": "", "region": "<state/province, add ' · on your route' for route stops>", "why": "<1-2 sentences with inch amounts and timing>", "source": "<site name>", "url": "<https link you used>"}], "note": "<one line on the route stops>"}
   3 to 6 picks, best first. Every url must come from your research. Don't invent amounts.
4. Validate with python3 -m json.tool public/intel.json. Commit only that file as "Daily powder report YYYY-MM-DD" and push to main (git -c push.negotiate=true push origin main). If main moved, pull --rebase and push again. Retry network errors up to 4 times. Change no other file.
5. End with a short summary for the phone notification: the headline and the top 3 picks with amounts. Say plainly whether the push worked.
