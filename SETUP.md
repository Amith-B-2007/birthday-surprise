# One-Tap Birthday Wish Automation — Setup Guide

Everything runs for **₹0 (100% free)** using your Google account (Google Sheets + Apps Script + Gmail) and your existing static Vercel site (`https://amith-birthday-surprise.vercel.app`).

---

## 1. What was built

| File | Purpose |
|---|---|
| [index.html](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/index.html) | **One-Tap Send Page**: shows the birthday person's name, relation, quote (with 1-tap shuffle), editable message, and one-tap buttons for **WhatsApp**, **Normal SMS**, and **Email** |
| [send.js](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/send.js) | Parses `#` parameters from the reminder link, builds `wa.me`, `sms:`, and `mailto:` links, tracks which channels you've sent in `localStorage`, and includes a **Quick Compose** drawer |
| [config.js](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/config.js) | Your name, signature, relation templates, and curated birthday quotes |
| [style.css](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/style.css) | Dark Aura glassmorphism styling for both the Send page and the archived surprise site |
| [old-site/index.html](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/old-site/index.html) | Your original interactive cake/card surprise site (archived at `/old-site/`, and any old `#to=...&on=...` links redirect there automatically) |
| [apps-script/Code.gs](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/apps-script/Code.gs) | Google Apps Script automation engine (`setupSheet`, `setupTriggers`, `dailyRun`, `testRun`, `onFormSubmit`) |
| [apps-script/Message.gs](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/apps-script/Message.gs) | 30+ curated birthday quotes by relation, non-repeating quote picker, optional Gemini Flash integration, and Send-page URL builder |
| [apps-script/Reminder.html](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/apps-script/Reminder.html) | Mobile-friendly HTML email template for your daily birthday reminder |
| [sheet-template.csv](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/sheet-template.csv) | Optional CSV template for the `Contacts` tab |

---

## 2. Set up the Google Sheet & Automation (3 minutes)

1. Go to [Google Sheets](https://sheets.new) and create a new blank spreadsheet (name it **Birthday Wishes Automation**).
2. Click **Extensions → Apps Script** in the top menu.
3. In the Apps Script editor:
   - Replace the contents of `Code.gs` with [apps-script/Code.gs](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/apps-script/Code.gs).
   - Click the **`+`** button next to **Files** → choose **Script**, name it `Message` (it becomes `Message.gs`), and paste [apps-script/Message.gs](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/apps-script/Message.gs).
   - *(Optional)* Click **`+` → HTML**, name it `Reminder` (it becomes `Reminder.html`), and paste [apps-script/Reminder.html](file:///c:/Users/Amith%20B/OneDrive/Desktop/bday/apps-script/Reminder.html). (`Code.gs` also has a built-in HTML fallback if you skip this step.)
   - Click **Save** (💾).
4. At the top of the Apps Script editor, select **`setupSheet`** in the function dropdown and click **Run**:
   - Grant permissions when Google asks (**Review permissions → Advanced → Go to project (unsafe) → Allow**).
   - This automatically creates and formats the **Contacts**, **Quotes** (pre-loaded with 30 quotes), and **Log** tabs, with a sample contact set to today's date!
5. Select **`testRun`** in the dropdown and click **Run**:
   - Check your Gmail inbox! You will receive a **`🧪 [TEST] 🎂 1 birthday today: Priya`** email.
   - Tap **🎂 Send Wishes (WhatsApp, SMS & Email) →** inside the email to open the Send page with the message and quote ready to send.
6. Select **`setupTriggers`** in the dropdown and click **Run**:
   - Your daily midnight trigger (00:00–01:00 IST) is now active! Your PC can stay off.
   - When you refresh your Google Sheet, you will also see a **`🎂 Birthday Automation`** menu right in the Google Sheet toolbar for 1-click access.

---

## 3. Publish the updated Send Page to Vercel

Open PowerShell in `C:\Users\Amith B\OneDrive\Desktop\bday` and run:

```powershell
# Preview locally first (http://localhost:5180)
python serve.py

# Publish to https://amith-birthday-surprise.vercel.app
npx vercel@latest deploy --prod --yes
```

---

## 4. Optional extras (already built in)

- **Google Form for friends to add their own birthdays:**
  - In your Google Sheet, click **Tools → Create a new form** with questions in this order:
    1. *Your Name* (Short answer)
    2. *How do you know Amith?* (Short answer or Multiple choice: `bestie`, `friend`, `sister`, `brother`, `family`, `colleague`)
    3. *Your Birthday* (Date)
    4. *WhatsApp / Phone Number* (Short answer)
    5. *Email Address* (Short answer)
    6. *Any note?* (Short answer, optional)
  - Re-run `setupTriggers()` once—every form submission will automatically be cleaned and added to your `Contacts` tab.
- **Phone push notification via ntfy (free):**
  - Install the free **ntfy** app on Android/iOS, subscribe to a unique topic (e.g. `amith-bday-alerts-98412`), and set `NTFY_TOPIC: "amith-bday-alerts-98412"` at the top of `Code.gs`.
- **AI-generated quotes/wishes via Gemini Flash (free tier):**
  - Create a free API key at [Google AI Studio](https://aistudio.google.com/apikey) and paste it into `GEMINI_API_KEY` at the top of `Code.gs`. If left empty or rate-limited, it automatically uses your `Quotes` tab.
