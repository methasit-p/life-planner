# 🗓️ Life Planner

All of my Google Calendars in one view, with one consistent look.

**Live site:** https://methasit-p.github.io/life-planner/

Life Planner is a static web page (plain HTML, CSS and JavaScript, no build step). It signs in with Google in your browser and reads your calendars straight from the Google Calendar API. Nothing goes through a server, and nothing is stored anywhere except your own browser.

## What it does

- **Merges every calendar** you have in Google Calendar (school, Classroom classes, MODULE, Ramkhamhaeng, family, personal, Thai and German holidays) into one Month, Week or Agenda view.
- **One unified format.** Each calendar is sorted into a group, and each group always has the same colour and icon:

  | Group | Calendars | Colour |
  |---|---|---|
  | 🏫 School | primary calendar (school activities) | red |
  | 📚 Classwork | every Google Classroom calendar | purple |
  | 🎓 Courses & Uni | ปฏิทิน MODULE, ปฏิทินมหาวิทยาลัยรามคำแหง | blue |
  | ✨ Personal | My Calendar and other calendars of your own | orange |
  | 🏠 Family | ครอบครัว | pink |
  | 🇹🇭 Thai holidays | วันหยุดในไทย + Holidays in Thailand | green |
  | 🌍 World holidays | Holidays in Germany and other countries | grey |

- **Clean titles.** `🔴 ไม่ว่าง: …` becomes the title with a **Busy** tag, `🟢 วันหยุด: …` becomes a **Day off**, `Assignment: …` from Classroom becomes a 📌 deadline tagged with its subject (⚗️ Chemistry, 🧲 Physics, 🧬 Biology, 💻 Computing, 🔭 Astronomy, 🛠️ Project). Anything with สอบ / exam / quiz is marked 📝 **Exam**.
- **Thai holidays appear once.** The Thai and English holiday calendars are merged into one event that carries both names.
- **Thai / English** switch (Thai dates use the Buddhist year), light and dark themes, search, and per-calendar on/off filters that are remembered.
- **Sidebar:** today's events and every deadline and exam in the next 3 weeks.
- Keyboard: ← / → to move, `t` for today, `Esc` to close.

Before you sign in, the page shows sample data (demo mode).

## One-time setup: create a Google client ID (about 5 minutes)

A static site cannot hold a secret, so the app uses Google's browser sign-in (Google Identity Services). It needs a public **client ID**, which you create once:

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create a project (any name, for example `life-planner`).
2. Go to **APIs & Services → Library**, search **Google Calendar API**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen** (also called **Google Auth Platform**):
   - User type: **External**. App name: `Life Planner`. Add your email as support and developer contact.
   - Scopes: add `.../auth/calendar.readonly`.
   - **Audience / Test users:** add `work.methasit.p@gmail.com` (and any other Google account you will sign in with). Leaving the app in *Testing* mode is fine for personal use.
4. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins:** add `https://methasit-p.github.io` (and `http://localhost:8000` if you want to test locally).
   - No redirect URI is needed. Click **Create** and copy the **Client ID** (it ends in `.apps.googleusercontent.com`).
5. Put the client ID in the app, either way:
   - **Easiest:** open the site, click **Settings / ตั้งค่า**, paste it, and **Save**. It is stored in that browser only.
   - **For every device:** paste it into `config.js` (`clientId: "…"`) and commit. A client ID is not a secret, so this is safe even in a public repository.
6. Click **Sign in with Google**. Google will warn that the app is unverified, because it is your own test app: click **Continue**.

The app only asks for **read-only** access to your calendars. Sign-in lasts about an hour, then click Sign in again.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Files

- `index.html`: page layout
- `styles.css`: the unified look (colours, chips, views)
- `app.js`: sign-in, Calendar API calls, the normalising rules (`classifyCalendar`, `normalize`, `SUBJECTS`) and the views
- `config.js`: your client ID

To change how a calendar is grouped or what a subject is called, edit `classifyCalendar` or `SUBJECTS` in `app.js`.

---

### สรุปภาษาไทย

Life Planner รวมทุกปฏิทิน Google ของคุณไว้ในหน้าเดียว ใช้สีและไอคอนเดียวกันตามประเภท (โรงเรียน, งาน Classroom, คอร์ส/มหาวิทยาลัย, ส่วนตัว, ครอบครัว, วันหยุด) ตัดคำนำหน้าอย่าง `🔴 ไม่ว่าง:` และ `Assignment:` ให้อ่านง่าย และแสดงกำหนดส่งกับวันสอบที่ใกล้เข้ามาไว้ด้านข้าง

ก่อนใช้งานครั้งแรก ต้องสร้าง Google OAuth Client ID หนึ่งครั้งตามขั้นตอนด้านบน แล้ววางในหน้า **ตั้งค่า** ของเว็บ
