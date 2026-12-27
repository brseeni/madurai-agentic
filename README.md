# Madurai Yatra — Agentic Pilgrim Planner

A network of four connected agentic websites that help pilgrims plan a complete visit to the Meenakshi Amman Temple, Madurai. Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

Each site runs entirely in the visitor's browser — no backend server, bring your own AI key.

---

## The four sites

| Site | Live URL | Role |
|---|---|---|
| **Sri Meenakshi Temple Visitor Portal** | [temple/](https://brseeni.github.io/madurai-agentic/temple/) | Hub — darshan, Abhishekam, archana, Homam, offerings, prasadam. Calls the three partner sites. |
| **Madurai Heritage Guides** | [guides/](https://brseeni.github.io/madurai-agentic/guides/) | Guided tours — inner sanctum, heritage walk, full-day, sunrise Alagar Kovil, photography tour |
| **Sri Meenakshi Residency** | [residency/](https://brseeni.github.io/madurai-agentic/residency/) | Accommodation — standard, family and deluxe suites, 5 min from the east gopuram |
| **Sri Meenakshi Transport** | [transport/](https://brseeni.github.io/madurai-agentic/transport/) | Transfers — airport, railway, bus stand, local sightseeing |

---

## How it works

The temple portal is the pilgrim's single entry point. Its agent answers questions about timings, fees and rituals, handles all bookings, and — after the visitor's consent — calls the three partner sites to arrange tours, accommodation and transport in one conversation.

```
Sri Meenakshi Temple Visitor Portal  ← pilgrim starts here
         │
         ├──► Madurai Heritage Guides    (tours booked via peer agent)
         ├──► Sri Meenakshi Residency    (rooms booked via peer agent)
         └──► Sri Meenakshi Transport    (transfers booked via peer agent)
```

Each partner site is also fully functional on its own — visitors can go directly to any site and use it independently.

---

## Demo journey

> *"I want to visit on December 20th, book an archana for the morning, do a heritage walk in the afternoon, stay two nights, and need an airport pickup on December 19th at 3 pm."*

| Step | Site |
|---|---|
| Book VIP darshan Slot 1 (6–8 am), Dec 20 | Temple |
| Book archana → archana combo kit auto-added | Temple |
| Book Old Madurai Heritage Walk, Dec 20 afternoon | Guides (called by temple) |
| Book Standard Suite Dec 19–21 | Residency (called by temple) |
| Book airport pickup Dec 19, 3 pm, sedan | Transport (called by temple) |

---

## Technical stack

- **Runtime**: Official [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) runtime (browser-side, no server)
- **LLM**: BYOK — Groq or Otari via OpenAI-compatible API
- **Hosting**: GitHub Pages (fully static)
- **Agent format**: Neuro SAN HOCON network definition
- **Peer calls**: nsDeploy action bridge with user consent cards
- **UI**: Streaming responses, auto-expanding chat input, CRUSE generative widgets

---

## Local development

```bash
# Copy the official runtime into each site folder (run once)
bash setup.sh

# Serve a site locally
npx serve temple --port 8080
# then open http://localhost:8080
```

---

## Submission

- **Competition**: Open Agentic Web Challenge — https://cognizant-agenticweb.devpost.com/
- **DevPost team**: brseeni
- **Agentic websites registry**: PR #451 on cognizant-ai-labs/agentic-web
