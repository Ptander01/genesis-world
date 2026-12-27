# Genesis World

An interactive atlas and reader for Genesis and Exodus: a D3 map of the Fertile Crescent,
a BC timeline, and a day-by-day reader that follows the 2027 *One Story That
Leads to Jesus* plan (Genesis on days 1–16 and Exodus on 17–29, with each day's Psalm).

- **Reader** (`#/read`) — a chapter at a time with the map beside it.
  Place marks in the text move the map as the story moves: Haran → Shechem →
  Bethel → the Negev → Egypt, all within chapter 12.
- **Atlas** (`#/`) — the patriarchs' itineraries and the way to Sinai as routes over the Fertile
  Crescent, a BC timeline with event flags, and a play mode.

## What it is honest about

- **Genesis 1–11 is undated.** It sits in a "Before Abraham" band, never on
  the BC axis.
- **The BC years use the early chronology** (Abram born 2166 BC, counting back
  from a 1446 BC Exodus). The intervals come from Genesis's own numbers; the
  anchor is contested, and the app says so on the axis.
- **Places carry a certainty tier**, checked against OpenBible.info's
  geocoding data (CC BY 4.0). Secure, probable, approximate, traditional,
  contested (with the rival site drawn), region, or unknown — Eden gets no pin.

Scripture: World English Bible (public domain), via bible-api.com.

## Develop

```bash
npm install
npm run dev -- --port 5201
```

See `CLAUDE.md` for the architecture, the data model and the generators.
