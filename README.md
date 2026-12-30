# Grandma's Revenge — The Ugliest Sweater Agent

Hack-mas 2026 entry for the **Ugliest Sweater Award** ($1,000): the most gloriously
tacky agent anyone builds. A personal agent living on a Fly.io Sprite whose one job
is designing the ugliest holiday sweater possible, roasting your taste, and saving
every monstrosity in a persistent Hall of Shame gallery.

## How it works
- Enter your name + vibe → Grandma knits: clashing colors, cursed motifs, an ALL-CAPS
  slogan, an ugliness score, and a savage roast.
- Connector: **GitHub via a Sprites connector** — on every knit, Grandma fetches
  the connected GitHub account and its public repos live through the Sprites
  gateway, seeds the design with that data, and shows the snooping on the result
  page. The OAuth credential never enters the Sprite; zero tokens inside.
  Private repo names are never displayed, and nothing is written to GitHub.
- If the connector is unavailable, a local emergency-knitting fallback generator
  keeps the demo alive.
- Sweaters render as generated SVG (misaligned rows, one sleeve longer), downloadable.
- Hall of Shame gallery persists on the Sprite disk, with "make it uglier" voting.
- `/connected` shows the live gateway provider list as connector proof.
- Interface is tacky on purpose: Comic Sans, marquee, glitter cursor, visitor
  counter, guestbook, "best viewed at 800x600".

## Run locally
```bash
node server.js          # PORT env optional, default 8080
```
Zero npm dependencies. Node built-in `http` only.

## Deploy on a Sprite (Hack-mas)
```bash
# 1. Install flyctl (>= 0.5.34) and sign in (browser OAuth; never paste tokens in chat)
curl -L https://fly.io/install.sh | sh
fly auth login

# 2. Create the Sprite
fly sprites create --skip-console sweater-agent
fly sprites use sweater-agent

# 3. In the Fly.io dashboard: org -> Connectors -> enable the GitHub connector (OAuth),
#    grant access to the sweater-agent Sprite (deny-by-default until granted).

# 4. Copy code in and register the http service on port 8080
fly sprites exec -s sweater-agent -- mkdir -p /home/sprite/app
# upload server.js + README.md via fly sprites exec / console / API file upload
fly sprites console -s sweater-agent
#   inside: cd ~/app && sprite-env services create http --port 8080 -- node server.js
#   (exact sprite-env flags: check `sprite-env services --help` inside)

# 5. Make the URL public for judges (private by default), then verify
fly sprites url -o vikki-sama sweater-agent
curl https://<sprite-url>/health
curl https://<sprite-url>/connected   # should show live GitHub proof

# 6. Checkpoint the working demo
fly sprites checkpoint create --comment "working demo"
```

## Budget discipline
Account runs on the $1 welcome credit, no card. One Sprite, sleeps when idle,
cheap model, per-IP rate limit, small max_tokens. Do not add a card without the
owner's explicit say-so.

## Submission checklist (deadline Jan 2, 1:30 PM IST)
- [ ] Public Sprite URL working
- [ ] Code link (public GitHub repo or gist)
- [ ] Demo post on X/Bluesky/LinkedIn/Reddit tagging @flydotio (owner posts/approves)
- [ ] Submission form: code link + demo link + 1–2 sentence description
