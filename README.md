# Workout plan

**Live site:** https://filipe-gomes.github.io/workout-plan/

A phone-first log for an 8-week strength program. It shows each workout by week and day, lets you check off sets and change weights as you go, and keeps a history of your working weights.

- **Weeks 1–4:** Foundations 3, as written by the trainer.
- **Weeks 5–8:** the follow-on block. It uses the same layout, starts about one step heavier, progresses a few moves and adds more chest and arm work.
- **Day 3:** optional extra chest and arm work.

## Using it

1. Open the site on your phone and add it to your home screen. It works offline once it has loaded.
2. **Workout tab:** pick the week and day, tap **Start workout**, check off each set, and use − / + to change the weight. Tap **Finish workout** to save. If you lifted heavier than your working weight, you can save the new weight in one tap.
3. **Progress tab:** shows which workouts you've done, your current working weights and a chart for each lift.
4. **Guide tab:** covers progression rules, backups, and **Copy update for Claude**, which copies a plain-text summary you can paste into a chat to update the spreadsheet version of the plan.

## Where data lives

Everything you log is saved in your browser's local storage on that device. Nothing is sent to a server. Use **Export backup** in the Guide tab to save a JSON file, and **Import backup** to restore it on another device.

The site has no names or personal details in it, and `robots.txt` plus a `noindex` tag keep it out of search engines. Anyone with the link can still open the page itself.

## Changing the program

The whole plan is in [`site/js/plan.js`](site/js/plan.js): exercises, cues, starting weights, and the sets and reps for each week. Edit it and push to `main`.

## Deploying

The workflow at `.github/workflows/pages.yml` publishes the `site/` folder to GitHub Pages on every push to `main`. Pages is set to deploy from GitHub Actions under **Settings → Pages → Build and deployment**.

When you change any file in `site/`, bump `VERSION` in `site/sw.js` so phones pick up the new files.

## Run it locally

```sh
cd site
python3 -m http.server 8000
```

Then open http://localhost:8000.

Fonts: Big Shoulders Display and Atkinson Hyperlegible Next, both under the SIL Open Font License (see `site/fonts/`).
