<p align="center">
  <img src="docs/images/banner.jpg" alt="BeeCloud: your Bee wearable, archived forever and ready for every AI" width="100%">
</p>

<p align="center">
  <b>Your Bee wearable, archived in your own Cloudflare account and ready for your AI agents.</b>
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/TheAIMogul/beecloud"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare"></a>
</p>

<p align="center">
  <a href="#what-its-like-to-use">Scenarios</a> ·
  <a href="#set-up-in-about-five-minutes">Setup</a> ·
  <a href="#connect-your-ai">Connect your AI</a> ·
  <a href="#what-agents-can-do">Tools</a> ·
  <a href="#the-tv-filter">TV filter</a> ·
  <a href="#beecloud-or-bees-own-mcp-server">vs. Bee's own MCP</a> ·
  <a href="#security-and-privacy">Security</a> ·
  <a href="docs/GUIDE.md">Full guide</a>
</p>

---

[Bee](https://www.bee.computer/) is an Amazon wearable that records your conversations and turns them into summaries, todos and facts. That data lives inside Bee's app. BeeCloud copies all of it into storage you own, keeps it permanently, and gives Claude, Gemini, ChatGPT-style agents and any other MCP tool a way to search it and act on it.

- 🗄️ **Everything, forever:** Conversations with full transcripts, daily recaps, insights, voice notes, todos, facts, places visited, photos and calendar briefs, saved in Bee's original format. Edits keep their earlier versions. Things you delete in Bee stay in your archive.
- ⚡ **Works when Bee is down:** Search and lists read from your own archive.
- 🧰 **35 tools for agents:** "What happened on Tuesday", "what did we decide about pricing", "add a todo", "where was I on Saturday".
- 🔒 **Yours alone:** It runs in your Cloudflare account. No third-party server ever sees your data.
- ☁️ **No computer needed:** It syncs from the cloud every 15 minutes, day and night.
- 📺 **Spots TV and background audio:** Bee records whatever plays nearby. A built-in filter marks recordings that are TV, radio or passing chatter so your agents don't mistake them for your conversations. You can switch it to hide them. Nothing is ever deleted.
- 🤝 **Agents set themselves up:** Give any agent your BeeCloud address and it finds the instructions, the MCP server and every tool there. The Gemini app and claude.ai sign in with a standard login page.

> [!NOTE]
> BeeCloud is an independent open-source project. It is not affiliated with or endorsed by Amazon or Bee.

---

## What it's like to use

You wear your Bee. BeeCloud quietly saves everything. Then you just ask, from whichever AI you're already using.

<table>
<tr>
<td width="50%" valign="top">

**☀️ The morning catch-up**
> *"What did I promise people yesterday?"*

From the Gemini app on your phone. It pulls yesterday's recap, every conversation and the todos Bee caught, and gives you the list.

</td>
<td width="50%" valign="top">

**🧾 "What did we decide?"**
> *"What did we land on for pricing with the design team last week?"*

It searches every transcript, opens the right meeting and quotes what was said, with the date.

</td>
</tr>
<tr>
<td valign="top">

**🤖 Your own agents, around the clock**
> *A chat bot checks every hour: "anything new since 9 am?"*

Give each agent its own key. They read from your archive in the cloud, so they keep working while your laptop is closed. Webhooks can ping them the moment a conversation finishes.

</td>
<td valign="top">

**✅ Todos without typing**
> *"Add a todo to send Sam the proposal Friday at 10."*

The agent adds it in Bee, so it shows up in the Bee app too. It can also tick todos off, edit them, and accept or dismiss the ones Bee suggests.

</td>
</tr>
<tr>
<td valign="top">

**📍 Where was I?**
> *"Where was I Saturday afternoon, and what did I talk about there?"*

Places you visited, with times, matched to the conversations you had at each one.

</td>
<td valign="top">

**✍️ Turn talk into writing**
> *"Draft my weekly update from everything I discussed this week."*

It reads the week's recaps, insights and conversations, and writes from what you actually said.

</td>
</tr>
<tr>
<td valign="top">

**🗂️ Nothing gets lost**
> *"Find that conversation I deleted in Bee last month."*

Items removed from Bee stay in your archive, marked as removed. Edited items keep every earlier version.

</td>
<td valign="top">

**🛟 Bee has a bad day**
> *Bee's servers are down, and you still ask "what happened Tuesday?"*

Reads come from your own copy, so the answer still comes back. If syncing breaks, your phone gets an alert.

</td>
</tr>
</table>

---

## What you need

| You need | Notes |
|---|---|
| A Bee wearable | With the Bee phone app |
| A Cloudflare account | The **Workers Paid plan ($5/month)** is what BeeCloud is built and tested on. The free plan's limits are likely too tight for the first import; it is untested. BeeCloud's own usage sits far inside what the paid plan includes. |
| A GitHub account | The deploy button copies this code into your account so you own it |

## Set up in about five minutes

### 1. Deploy
Click **Deploy to Cloudflare** above. Cloudflare copies the code into your GitHub, creates the storage bucket, database and sign-in storage, and deploys. You don't need to enter any secrets.

When it finishes you get an address like `https://beecloud.YOUR-NAME.workers.dev`.

### 2. Create your admin key
Open that address in a browser and press **Create admin key**. Save the key in a password manager. It is shown once.

> [!IMPORTANT]
> Do this right after deploying: the first person to open a fresh install creates the admin key.

### 3. Connect your Bee
1. In the Bee phone app, open **Settings** and tap **Version** five times. This turns on Developer Mode.
2. On the setup page press **Connect**, then **Open Bee approval**, and approve the request.

BeeCloud starts importing your history right away. The first import takes a few minutes; after that it checks Bee every 15 minutes.

<p align="center">
  <img src="docs/images/setup.jpg" alt="The BeeCloud setup page: Bee connected, agent keys, phone alerts" width="560">
  <br><sub>Your setup page once Bee is connected: what's archived, the last sync, your agent keys and phone alerts.</sub>
</p>

### 4. Give your agents access
On the setup page, type a name (such as `claude`) and press **Create key**. You get that agent's key plus ready-to-paste connection details. Make one key per agent. You can revoke any one of them from the setup page without touching the others.

Then connect your AI, below.

### 5. Try it
Ask your agent:

- "What happened yesterday?"
- "What did I talk about with Sam last week?"
- "What are my open todos?"
- "Add a todo to call the bank tomorrow at 10."

---

## Connect your AI

| App | How |
|---|---|
| **Gemini app** | gemini.google.com → Settings → Connected apps → **Add a custom app**, and enter your BeeCloud address. A BeeCloud sign-in page opens: type your admin key (or your password, see below) and press **Allow**. No agent key needed. |
| **claude.ai** | Settings → Connectors → **Add custom connector**, and enter your BeeCloud address. Sign in the same way. (The connector URL with a key built in also still works.) |
| **Claude Code** | Paste the `claude mcp add ...` command from the setup page. |
| **Gemini CLI** | `gemini mcp add --transport http beecloud https://beecloud.YOUR-NAME.workers.dev/mcp -H "Authorization: Bearer YOUR_AGENT_KEY"` |
| **Any agent that reads instructions** | Just give it your BeeCloud address. It finds the full setup instructions there by itself. |
| **Anything else** | Paste the prompt from the setup page, or add the MCP address and header to the tool's config (below). |

<p align="center">
  <img src="docs/images/signin.jpg" alt="The BeeCloud sign-in page an app like Gemini opens" width="420">
  <br><sub>What the Gemini app or claude.ai opens when you add your BeeCloud address. You approve once.</sub>
</p>

```json
{
  "mcpServers": {
    "bee-cloud": {
      "type": "http",
      "url": "https://beecloud.YOUR-NAME.workers.dev/mcp",
      "headers": { "Authorization": "Bearer YOUR_AGENT_KEY" }
    }
  }
}
```

**Agents that read instructions:** agents and tools that fetch your BeeCloud address get full setup instructions as text, and the same text is a page at `/guide` and a file at `/llms.txt`. There's also `/skill.md` (an agent skill) and `/openapi.json` (for tools without MCP). None of them contain a key or any of your data.

**Prefer one password over a key per agent?** Set an `ACCESS_PASSWORD` secret (see [Optional settings](#optional-settings)). Agents can then send the password instead of a key, and you can type it on the sign-in page.

---

## What agents can do

| Ask | Tool |
|---|---|
| Everything about one day | `get_day` |
| Find a conversation by person or topic | `search_conversations`, then `get_conversation` |
| Search recaps, insights, facts, todos and voice notes too | `search_all` |
| Browse conversations by date, place or length | `list_conversations` |
| Daily recaps and insights | `list_daily_summaries`, `list_insights` |
| Todos: read, add, edit, complete, delete | `list_todos`, `create_todo`, `update_todo`, `complete_todo`, `delete_todo` |
| Bee's suggested todos | `list_todo_suggestions`, `accept_todo_suggestion`, `dismiss_todo_suggestion` |
| Facts about you: read, add, edit, confirm, delete | `list_facts`, `create_fact`, `update_fact`, `confirm_fact`, `delete_fact` |
| Voice notes | `list_voice_notes`, `get_voice_note` |
| Where you've been | `list_visits`, `list_places` |
| Photos | `list_photos`, `get_photo` |
| Today's calendar and email brief | `get_today_brief` |
| Read the raw archive | `list_archive`, `read_archive` |
| TV and background recordings: see the filter's calls, overrule one | `list_filtered`, `set_conversation_filter` |
| Health and freshness | `get_status`, `sync_now` |

- 📘 Every tool, with arguments and examples: **[docs/GUIDE.md](docs/GUIDE.md)**
- 💬 A prompt to paste into any agent: **[docs/AGENT-PROMPT.md](docs/AGENT-PROMPT.md)**
- 🧩 A skill for agents that load skills: **[docs/skill/bee-cloud/SKILL.md](docs/skill/bee-cloud/SKILL.md)**

No MCP? Every tool is also a plain web link: `POST /api/tools/<tool name>` with a JSON body and the `Authorization: Bearer` header.

---

## The TV filter

Bee hears everything near you, so a night with the news on can turn into an hour-long "conversation" full of anchors and ads. BeeCloud scores every finished recording and decides whether it was a real conversation or TV and background audio.

- **What it looks at:** how much the wearer spoke and how often speakers traded turns, ad, news and sports wording in the transcript, Bee's own summary, speech pace, long quiet gaps and the time of day. The weights were learned from about 200 hand-labeled recordings and tested on months the model never saw, where it hid no real conversations.
- **Safety rules come first.** If the wearer clearly took part, the recording is kept. If Bee heard the wearer or its summary mentions other people, the filter can only mark it "unsure", never hide it.
- **Mixed recordings keep their real part.** A short call followed by an hour of TV stays, and in hide mode the TV stretch is cut from the transcript with a note saying so.
- **Three modes**, set with the admin tool `set_filter_mode`:
  - `flag` (the default): marks recordings "likely TV or background" or "unsure" in lists, search and day views. Nothing is hidden.
  - `hide`: leaves likely TV out of lists, search and day views, and cuts background stretches from transcripts. Any tool takes `include_hidden: true` to see everything.
  - `off`: no marks.
- **Your call wins.** Ask any agent to keep or hide a recording (`set_conversation_filter`). Your choice is saved in the database and the archive, so it survives a rescore. `auto` hands it back to the filter.
- **Nothing is deleted.** Bee's API can't delete recordings, and BeeCloud never removes anything from your archive.
- **Weekly summary.** With `PUSHBULLET_TOKEN` set, your phone gets a weekly note with how many recordings the filter flagged.

Start in `flag` mode for a week or two. Ask your agent for `list_filtered` with `show: "all"`. If nothing real is marked likely TV, switch to `hide`.

---

## BeeCloud or Bee's own MCP server?

Bee's command-line tool includes an [MCP server](https://docs.bee.computer/docs/mcp) that runs on your computer and asks Bee live. Both are useful. They do different jobs, and you can run both.

| | BeeCloud | Bee's own MCP server |
|---|:---:|:---:|
| Runs without your computer on | ✅ in your Cloudflare account | ❌ runs on your computer |
| Works in the Gemini app, claude.ai and remote agents | ✅ | ❌ only on your own machine |
| Setup | Deploy button, then add the address | ✅ one command: `bee mcp connect claude` |
| Keeps items you delete in Bee, and earlier versions of edits | ✅ | ❌ shows what Bee has now |
| Works when Bee's servers are down | ✅ reads from your archive | ❌ |
| A whole day in one call | ✅ `get_day` | Separate calls |
| Search | ✅ keyword across everything, incl. todos, voice notes and insights; meaning-based for conversations | ✅ keyword or meaning-based across conversations, recaps and facts |
| Read and change todos and facts | ✅ | ✅ |
| A key per agent, a password or app sign-in | ✅ | — |
| Phone alerts, webhooks, plain web links | ✅ | ❌ |
| Spots TV and background recordings | ✅ | ❌ |
| Up to the second | Up to 15 minutes behind (`sync_now` for the latest) | ✅ live |
| Your current location | ❌ places visited only | ✅ |
| Bee chat threads ("ask Bee") | Saved once Bee opens them to your account | ✅ for Bee's test users |

---

## How it works

```mermaid
flowchart LR
    B["Bee's servers"] -- "every 15 minutes" --> W["BeeCloud Worker<br/>(your Cloudflare account)"]
    W --> R[("R2 bucket<br/>every item, original format, forever")]
    W --> D[("D1 database<br/>search index, sync queue, agent keys")]
    A["Your agents<br/>Gemini · Claude · your bots"] -- "MCP at /mcp<br/>web links at /api/*" --> W
```

- **Sync:** every 15 minutes BeeCloud asks Bee what changed and saves each item on its own, so one bad item never blocks the rest. Once a day it compares everything against Bee to catch anything missed or deleted.
- **Archive:** `raw/` holds Bee's original JSON, `md/` holds readable versions, `history/` holds earlier versions of edited items.
- **TV filter:** each finished conversation is scored as it's saved. `rescore_filter` scores the whole archive again.
- **Search:** a full-text index in D1. If the database is ever lost, the `rebuild_index` tool rebuilds it from the bucket without calling Bee.
- **Sign-in to Bee:** the setup page uses the same approval flow as Bee's official open-source command-line tool ([bee-cli](https://github.com/bee-computer/bee-cli)) and Bee's documented [developer API](https://docs.bee.computer/docs/api).

## Security and privacy

- **Your account only.** All data stays in your Cloudflare account. The Worker talks to Bee, and to Pushbullet if you turn alerts on. Nothing else.
- **Keys are hashed.** Admin and agent keys are stored as SHA-256 hashes and shown once.
- **Scoped keys.** Agent keys can read everything and change todos and facts. Only the admin key can make keys or webhooks.
- **Keys in headers.** The one exception is `/mcp/<agent key>`, for tools that can't send headers. Treat that URL like a password. Admin keys and the password are refused in a URL.
- **App sign-in.** Apps that can't send a key use standard OAuth 2.1 with PKCE. Only someone with the password or an admin key can approve an app, and approved apps get agent access, never admin. Sign-ins are stored in a Workers KV namespace (`OAUTH_KV`) and only work over HTTPS.
- **Guessing is slow.** Ten wrong passwords or keys from one address lock it out for 15 minutes. Long random keys don't count, so a stale key can't lock out your other agents.
- **Your Bee token** is stored in your D1 database after you approve the connection. To hold it as a Worker secret instead, set `BEE_TOKEN`.

> [!WARNING]
> **This is sensitive data.** Conversation transcripts can include other people. Follow the recording and consent laws where you live, and only give keys to tools you trust.

## Optional settings

Set these as secrets on the Worker (Cloudflare dashboard → your Worker → Settings → Variables and Secrets):

| Secret | What it does |
|---|---|
| `ACCESS_PASSWORD` | One shared password agents can use instead of a key (agent access, never admin). Also accepted on the app sign-in page |
| `PUSHBULLET_TOKEN` | Phone alerts through [Pushbullet](https://www.pushbullet.com/) when Bee rejects the key, syncing keeps failing, an item won't save, or nothing new arrives for 24 hours. Also sends the TV filter's weekly summary |
| `ADMIN_TOKEN` | A fixed admin key. Also how you get back in if you lose the one from the setup page |
| `BEE_TOKEN` | A Bee developer token, used instead of the one saved by the setup page |

Webhooks (get a POST when a conversation finishes, with retries and signatures) are set up with the admin key. See section 12 of the guide.

## Cost

BeeCloud itself adds no charge beyond Cloudflare's Workers Paid plan at personal-use volumes. Measured on one real install: about 3,000 sync runs a month against 10 million included requests, 5.5 MB of files after the first import against 10 GB included, and a 5 MB database against 5 GB included. Check [Cloudflare's pricing](https://developers.cloudflare.com/workers/platform/pricing/) for current numbers.

## Limits

- **Up to 15 minutes behind.** Agents can call `sync_now` when the very latest matters.
- **Voice notes are text only.** Bee doesn't share the audio.
- **No Bee chat threads or "ask Bee".** Bee limits those to its test users. BeeCloud checks daily and starts saving threads if your account gets access.
- **Speakers are often "Unknown".** Transcripts are raw speech-to-text.
- **Bee's developer API can change.** This project depends on it.

## Troubleshooting

| Problem | Fix |
|---|---|
| Connect says Bee rejected the request | Update the Bee app, tap Version five times again, then press Connect |
| The approval link expired | Press **Start again** on the setup page |
| Lost the admin key | Set an `ADMIN_TOKEN` secret on the Worker and sign in with that value |
| Someone else created the admin key first | Set an `ADMIN_TOKEN` secret, sign in with it, then revoke the key named `admin` with the `revoke_key` tool |
| Agent doesn't see the tools | Restart the agent or open a new chat |
| An agent gets `401` | The key is wrong or revoked. Make a new one on the setup page |
| An agent gets `429` | Ten wrong passwords or keys came from that address. Wait 15 minutes |
| The Gemini app or claude.ai can't find a sign-in | Use the `https://` address, and check the Worker has the `OAUTH_KV` binding (the Deploy button and `wrangler deploy` create it) |
| Data looks stale | Open the setup page: it shows the last sync and the latest problem |

<details>
<summary><b>Run it yourself, without the button</b></summary>

```bash
git clone https://github.com/TheAIMogul/beecloud && cd beecloud
npm install
npx wrangler login
npx wrangler r2 bucket create beecloud-archive
npx wrangler d1 create beecloud-index
```

Put the `database_id` that the last command prints into `wrangler.jsonc`, then:

```bash
npm run deploy
```

The first deploy also creates the `OAUTH_KV` namespace that app sign-in uses.

</details>

<details>
<summary><b>Development</b></summary>

```bash
npm run check
```

That type-checks and runs the tests: the real Worker inside Cloudflare's local runtime with real D1 and R2, against a fake Bee. No Bee account or Cloudflare account is needed to run them.

| Path | What's there |
|---|---|
| `src/sync.ts` | The sync engine |
| `src/archive.ts` | How each kind of Bee data is stored and indexed |
| `src/tools.ts` | Every tool, shared by MCP and the web links |
| `src/noise.ts` | The TV and background filter |
| `src/setup.ts`, `src/page.ts` | First-time setup and Bee sign-in |
| `src/auth.ts` | Keys, the password and the lockout |
| `src/oauth.ts` | App sign-in for the Gemini app and claude.ai |
| `src/discover.ts` | The public instruction pages for agents |
| `tests/` | The test suite and the fake Bee |

Issues and pull requests are welcome.

</details>

## License

[MIT](LICENSE)
