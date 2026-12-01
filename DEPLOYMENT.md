# Birthday Surprise: how it is deployed

Built by Amith. Last updated 27 October 2026.

## The live site

| | |
|---|---|
| **Address to use and share** | https://amith-birthday-surprise.vercel.app |
| Also works (same site) | https://amith-birthday-surprise-boys-4952.vercel.app |
| Who can open it | Anyone, on any phone or network. No login page. |
| Works when your PC is off | Yes |
| Install on Android | Open the address in Chrome, tap **⋮ → Install app** (or **Add to Home screen**) |

## The two accounts it uses

### 1. Vercel: hosts the website

| | |
|---|---|
| Website | https://vercel.com |
| Logged in as | amithbasavaraj246 |
| Team | boys-4952 (Hobby, free plan) |
| Project name | **amith-birthday-surprise** |
| Project ID | prj_I4tu0JgGdYGPrDjhrhcDfI9Ki7Sg |
| Dashboard | https://vercel.com/boys-4952/amith-birthday-surprise |

The other project in the same account, **v0-project**, is an empty one made by
v0.app. It is not this site and can be deleted (open it → **Settings** → **Delete**).

### 2. Cloudinary: stores the photos and songs

| | |
|---|---|
| Website | https://cloudinary.com |
| Cloud name | **hjaq3cuo** |
| Upload preset | **birthday** (Unsigned) |
| Where files go | Cloudinary → **Media Library** |

Photos are shrunk on the phone before uploading (longest side 1600 pixels). Songs
are uploaded as they are, up to 25 MB each.

The cloud name and preset are written in the site's code (that is how unsigned
uploads work), so they are not secret. **Never** put your Cloudinary **API Secret**
or your passwords anywhere in the site.

## How a surprise works

1. You open the site and tap **✏️ Personalise**.
2. Four steps: who it is for, your message, photos and song, send.
3. Photos and the song upload to Cloudinary. The link then carries:
   the name, who they are to you, the birthday, your message, your signature, and
   the Cloudinary names of the photos and song.
4. **📤 Send on WhatsApp** sends that link.
5. They see a countdown until midnight on their birthday. It then opens, and
   stays open for 7 days after for anyone who opens it late.

Nothing about a surprise is stored on Vercel. Everything is in the link itself,
apart from the photo and song files, which are on Cloudinary. Anyone who has a
link can see its photos and hear its song.

## The files in this folder

| File | What it is | Published online? |
|---|---|---|
| `index.html`, `style.css`, `script.js` | The website | Yes |
| `config.js` | All the settings (see below) | Yes |
| `manifest.webmanifest`, `icons/` | Lets Android install it as an app | Yes |
| `preview.jpg` | The picture WhatsApp shows with a link | Yes |
| `serve.py` | Runs the site on your PC and Wi-Fi | No |
| `make_preview.py` | Redraws `preview.jpg` | No |
| `photos/shared/`, `music/shared/` | Photos and songs saved while running on your PC | **No, private** |
| `.vercel/`, `.env.local` | Vercel's link to your project and an access token | **No, private** |
| `.vercelignore` | The list of what must never be published | No |
| `.claude/` | Settings for the preview in the Claude app | No |

## Settings in `config.js`

| Setting | Now | What it does |
|---|---|---|
| `builtBy` | Amith | The "Built by" badge on every page |
| `siteUrl` | https://amith-birthday-surprise.vercel.app | Used for links and the WhatsApp preview |
| `photoStorage` | hjaq3cuo / birthday | Cloudinary account for photos and songs |
| `name`, `relation`, `birthday` | Bestie, bestie, 13 Oct | What the plain address shows before Personalise |
| `reply.whatsapp` | empty | Your number (country code, digits only) so replies open straight in your chat |
| `reply.message` | "Thank you so much, Amith! …" | The reply message they can send you |
| `testButton` | true | Shows **Test Birthday** and **Personalise** on the plain address. Links you send never show them. |

## Changing the site and putting the change online

1. Change the files in this folder (or ask Claude to).
2. Open **PowerShell** (not v0.app) and run:

   ```
   cd "C:\Users\Amith B\OneDrive\Desktop\bday"
   npx vercel@latest deploy --prod --yes
   ```

3. When it says **Aliased https://amith-birthday-surprise.vercel.app**, the change
   is live. Refresh the page on your phone.

If `siteUrl` or `builtBy` changes, run `python make_preview.py` first, so the
WhatsApp preview picture matches.

If Vercel says you are logged out, run `npx vercel@latest login`, log in, and
press **Allow** in the browser page.

### Undoing a bad update

Vercel dashboard → **amith-birthday-surprise** → **Deployments** → pick an
earlier one marked Ready → **⋯** → **Promote to Production** (or use
**Instant Rollback** on the Overview page).

## Running it on your PC instead (Wi-Fi only)

```
cd "C:\Users\Amith B\OneDrive\Desktop\bday"
python serve.py
```

Then open http://localhost:5180 on the PC, or `http://<your PC's Wi-Fi address>:5180`
on a phone on the same Wi-Fi (the command prints the address). Links made there
only work on that Wi-Fi while the PC is on. For real surprises, use the online
address instead.

## If something goes wrong

| Problem | Fix |
|---|---|
| Photos or song missing for them | Make the link again. In step 3 wait until every photo and the song finish saving; step 4 must not say "only on this device". |
| Old version still showing | Pull down to refresh, or close and reopen the tab. |
| "Upload preset not found" or photos fail to save | Check in Cloudinary that preset **birthday** still exists and is **Unsigned**. |
| Visitors get a Vercel login page | Project → **Settings** → **Deployment Protection** → turn **Vercel Authentication** off → **Save**. |
| A song is not in the picker | Songs downloaded inside apps like Spotify are locked in the app. Only real song files (Audio, Music, Downloads, WhatsApp Audio) can be picked. |

## Costs

Both accounts are on free plans and this site is small. Each service sets its own
monthly free limits (shown on their dashboards); if one is ever reached, the site
or uploads pause until the next month rather than charging you, unless you add a
paid plan yourself.
