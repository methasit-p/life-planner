# 🗓️ Life Planner

All of my Google Calendars in one view, with one consistent look.

**Live site:** https://methasit-p.github.io/life-planner/

Life Planner is a static web page (plain HTML, CSS and JavaScript, no build step). It signs in with Google in your browser and reads your calendars straight from the Google Calendar API. Nothing goes through a server, and nothing is stored anywhere except your own browser.

## What it does

- **Merges every calendar** you have in Google Calendar (school, Classroom classes, MODULE, Ramkhamhaeng, family, My Calendar, Thai and German holidays) into one Month, Week or Agenda view.
- **One unified format.** Each calendar is sorted into a group, and each group always has the same colour and icon:

  | Group | Calendars | Colour |
  |---|---|---|
  | 🏫 School | primary calendar (school activities) | red |
  | 📚 Classwork | every Google Classroom calendar | purple |
  | 🎓 Courses & Uni | ปฏิทิน MODULE, ปฏิทินมหาวิทยาลัยรามคำแหง | blue |
  | ✨ My Calendar | My Calendar and other calendars of your own | orange |
  | 🏠 Family | ครอบครัว | pink |
  | 🇹🇭 Thai holidays | วันหยุดในไทย + Holidays in Thailand | green |
  | 🌍 World holidays | Holidays in Germany and other countries | grey |

- **Clean titles.** `🔴 ไม่ว่าง: …` becomes the title with a **Busy** tag, `🟢 วันหยุด: …` becomes a **Day off**, `Assignment: …` from Classroom becomes a 📌 deadline tagged with its subject (⚗️ Chemistry, 🧲 Physics, 🧬 Biology, 💻 Computing, 🔭 Astronomy, 🛠️ Project). Anything with สอบ / exam / quiz is marked 📝 **Exam**.
- **Routines sit at the bottom.** Anything that repeats the same way (a Google repeating event, or the same title at the same time on 3 or more days, like Thai music practice Mon–Fri 16:40–18:30) is drawn as one continuous bar along the bottom of each day in Month and Week view, and listed last in Agenda and Today.
- **Thai holidays appear once.** The Thai and English holiday calendars are merged into one event that carries both names.
- **Thai / English** switch (Thai dates use the Buddhist year), light and dark themes, search, and per-calendar on/off filters that are remembered.
- **Sidebar:** today's events and every deadline and exam in the next 3 weeks.
- **Edit right in the site.** Click **＋ New event**, or click an empty spot on a day, to add an event. Click any event on a calendar you own to **edit** (title, calendar, time, all-day, location, details) or **delete** it. The **Status** menu adds the same `🔴 ไม่ว่าง:` / `🟢 วันหยุด:` prefix your school calendar already uses. Changes are saved to Google Calendar straight away. Classroom and holiday calendars are read-only in Google, so they show a 🔒 instead.
- Keyboard: ← / → to move, `t` for today, `Esc` to close.

Before you sign in, the page shows sample data (demo mode).

## Packlist: ของต้องเอาไป (phone app)

**Live:** https://methasit-p.github.io/life-planner/packlist/

A separate, installable phone app (PWA) for the things to bring each day, matching the `🎒 เตรียมของ: …` events made by `/packlist`.

- Tick items off as they go in the bag; each day starts fresh. A 7-day strip shows which days have lists (green dot = fully packed).
- Lists repeat once, daily, Mon–Fri or weekly, with an optional end date. "วันนี้ไม่ต้องไป" skips a list on a holiday so it won't nag.
- Reminders at times you pick (default 20:00 for tomorrow, 06:30 for today) only fire while something is still unticked.
- Works offline. Data lives in the phone's browser only; use Backup in the เตือน tab to save or restore a file.

On Android: open the link in Chrome → ⋮ → **Add to Home screen**, allow notifications in the เตือน tab, and set Chrome's battery use to Unrestricted. Background reminders use Chrome's periodic background sync, so Android picks the exact moment and they can arrive a little late; the Google Calendar reminder (14:00 the day before) stays as a backup.

## One-time setup: create a Google client ID (about 5 minutes)

A static site cannot hold a secret, so the app uses Google's browser sign-in (Google Identity Services). It needs a public **client ID**, which you create once:

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create a project (any name, for example `life-planner`).
2. Go to **APIs & Services → Library**, search **Google Calendar API**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen** (also called **Google Auth Platform**):
   - User type: **External**. App name: `Life Planner`. Add your email as support and developer contact.
   - Scopes (**Data access**): add `.../auth/calendar.readonly` and `.../auth/calendar.events`.
   - **Audience / Test users:** add `work.methasit.p@gmail.com` (and any other Google account you will sign in with). Leaving the app in *Testing* mode is fine for personal use.
4. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins:** add `https://methasit-p.github.io` (and `http://localhost:8000` if you want to test locally).
   - No redirect URI is needed. Click **Create** and copy the **Client ID** (it ends in `.apps.googleusercontent.com`).
5. Put the client ID in the app, either way:
   - **Easiest:** open the site, click **Settings / ตั้งค่า**, paste it, and **Save**. It is stored in that browser only.
   - **For every device:** paste it into `config.js` (`clientId: "…"`) and commit. A client ID is not a secret, so this is safe even in a public repository.
6. Click **Sign in with Google**. Google will warn that the app is unverified, because it is your own test app: click **Continue**.

The app asks to **read** all your calendars and to **create, edit and delete events** (it can't delete or share whole calendars). Sign-in lasts about an hour, then click Sign in again. If you signed in before editing was added, sign out and in once so Google asks for the new permission.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Files

- `index.html`: page layout
- `styles.css`: the unified look (colours, chips, views)
- `app.js`: sign-in, Calendar API calls, the normalising rules (`classifyCalendar`, `normalize`, `SUBJECTS`), the views and the event editor
- `config.js`: your client ID

To change how a calendar is grouped or what a subject is called, edit `classifyCalendar` or `SUBJECTS` in `app.js`.

---

### สรุปภาษาไทย

Life Planner รวมทุกปฏิทิน Google ของคุณไว้ในหน้าเดียว ใช้สีและไอคอนเดียวกันตามประเภท (โรงเรียน, งาน Classroom, คอร์ส/มหาวิทยาลัย, My Calendar, ครอบครัว, วันหยุด) ตัดคำนำหน้าอย่าง `🔴 ไม่ว่าง:` และ `Assignment:` ให้อ่านง่าย และแสดงกำหนดส่งกับวันสอบที่ใกล้เข้ามาไว้ด้านข้าง

เพิ่ม แก้ไข และลบกิจกรรมได้ในเว็บเลย (กด **＋ เพิ่มกิจกรรม** หรือคลิกที่ช่องวัน) ใช้ได้กับปฏิทินของคุณเอง ส่วนปฏิทิน Classroom และวันหยุดแก้ไขไม่ได้

ก่อนใช้งานครั้งแรก ต้องสร้าง Google OAuth Client ID หนึ่งครั้งตามขั้นตอนด้านบน แล้ววางในหน้า **ตั้งค่า** ของเว็บ
