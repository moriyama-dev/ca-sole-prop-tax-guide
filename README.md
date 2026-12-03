# Tax software entry guide (Ontario sole proprietors, T2125)

English | [日本語](README.ja.md)

Found a problem or have a request? [Open an issue](https://github.com/moriyama-dev/ca-sole-prop-tax-guide/issues), or use "Report a problem" and "Send a request" at the bottom of the page.

A free entry guide for sole proprietors in Ontario, Canada. Keep it beside your tax software (Wealthsimple Tax is the first target) while you enter Form T2125 and related amounts.

- Use it: <https://moriyama-dev.github.io/ca-sole-prop-tax-guide/>
- Use it offline: **Code → Download ZIP** on this page, unzip, and double-click `index.html`

## How to use it

1. **Enter amounts.** Under "1. Enter amounts", work from the top and fill in the lines that apply to you. Totals and CPP are calculated for you.
2. **Paste.** Switch to "2. Paste and check". Only the lines with amounts are listed, grouped by Wealthsimple Tax section. Press "Copy" and paste each amount yourself into the matching field in your tax software. A copied line is marked "Done" and the next line is selected.
3. **Check.** Type in the totals your tax software shows (gross income, total expenses, net income, CPP and so on). They are compared with what this tool calculated. If they differ, lines whose amount equals the difference are suggested as "possibly missing" or "possibly entered twice".

## Disclaimer

- This is not tax advice.
- You alone are responsible for what you file.
- This project is not affiliated with, or endorsed by, the CRA (Canada Revenue Agency) or Wealthsimple.

Always compare the results with what your tax software calculates and with the CRA forms. If in doubt, ask an accountant.

## Who it is for and what it covers

It is for **sole proprietors who live in Ontario**. **Quebec is not covered** (Quebec uses the QPP and has its own provincial return).

Covered:

- T2125 income (Parts 3A, 3B, 3C), cost of goods sold (Part 3D), expenses (Part 4), net income (Part 5)
- Business-use-of-home expenses (Part 7)
- Entries for GST/HST registrants (regular method and quick method)
- CPP on self-employment income (Schedule 8, Part 4) and the amounts that go on the T1 (lines 22200, 31000, 42100)

Not covered:

- Partnerships (5B, line 9974, line 9943, Part 6, Part 8 of the T2125)
- The motor vehicle calculation (Chart A) and the CCA calculation (Area A). There are fields for the resulting amounts only
- CPP when you also have employment income (T4), and month-by-month proration (for example if you turned 18 or 70 in the year)
- Farming and fishing, and the income tax calculation itself

## What the tool does not do

- It never accesses your tax software. No auto-fill, no scraping, no browser extension.
- It makes no network requests. No external scripts, fonts, CDNs or analytics.
- No amounts or other personal data are kept in this repository or on any server.

The CSP (Content-Security-Policy) in `index.html` allows only scripts and stylesheets from the same place, and `connect-src 'none'` forbids connections altogether. You can check this yourself: keep the Network tab of your browser's developer tools open while you use the page.

## Where your data is kept

- The amounts you enter are stored **only in that browser's localStorage**, separately for each tax year.
- "Export as JSON" gives you a file to keep, named like `ca-tax-guide-2026.private.json`.
- You can encrypt the export with a password. It uses Web Crypto: PBKDF2 (SHA-256, 600,000 iterations) to derive the key and AES-GCM (256-bit) to encrypt. The password is not stored. If you forget it, the file cannot be opened.
- Load a file you exported for an earlier year and each line shows that year's amount and the change.
- The "Done" marks and the tax-software totals you type for the check are also stored only in that browser's localStorage. They are not included in the export file.
- "Erase all data on this device" removes every year's data stored in that browser.

Things to watch:

- On a shared computer, export when you finish and then erase everything.
- An unencrypted export can be read by anyone who opens the file.
- If you open `index.html` by double-clicking it (`file://`), some browsers share storage between that page and other local HTML files opened on the same computer. Do not open HTML files of unknown origin in the same browser.
- Do not commit exported files to Git. `.gitignore` excludes `*.private.json` and `my-data/`.

## Where the numbers and line numbers come from

Line numbers, item names and rates were checked against the current pages on canada.ca, not written from memory. The URL, the date last checked and the tax year of each page are in [data/sources.js](data/sources.js), and are shown on each line and in the "Sources" table at the bottom of the page.

Status as of 2026-12-02:

| Item | Edition checked |
| --- | --- |
| Form T2125 (line numbers, item names) | 2025 (T2125 E (25)) |
| Guide T4002 (line-by-line guidance) | 2025 |
| Schedule 8 (CPP calculation) | 2025 (5000-S8 E (25)) |
| CPP ceilings, basic exemption and combined rates | published for both 2025 and 2026 |
| GST/HST (13% in Ontario, registration threshold, quick method rates) | current as of the date checked |
| Wealthsimple Tax section names and the Quick Method field names | three public Wealthsimple help articles (checked 2026-12-03) |

The 2026 editions of Form T2125, Schedule 8 and Guide T4002 are not published yet. When you choose 2026, the page says "This is the 2025 value. Check again once the 2026 value is published." Nothing was filled in by guesswork.

The Japanese explanations are written in the author's own words; they are not translations of CRA text. CRA wording appears only as short quotations with a source URL.

## Yearly update

In mid-January each year, GitHub Actions ([.github/workflows/yearly-review.yml](.github/workflows/yearly-review.yml)) opens an issue saying that `data/rates.js` and the source links need their yearly update. The workflow has `issues: write` permission only.

Steps:

1. Reopen the URLs in [data/sources.js](data/sources.js) and see whether a new edition is out
2. Update the numbers in [data/rates.js](data/rates.js) from the pages you checked (including `valueYear` and `source`)
3. If line numbers or item names changed on the form, update [data/t2125.js](data/t2125.js)
4. Update `checked` (date last checked) and `taxYear` in `sources.js`

Note: GitHub automatically disables scheduled workflows in a public repository after 60 days without repository activity. A once-a-year reminder may therefore have been switched off, so put it in your calendar as well.

## Mapping to Wealthsimple Tax (profiles)

Where each item of this tool belongs in Wealthsimple Tax is set in [profiles/wealthsimple.js](profiles/wealthsimple.js).

Checked (against help articles Wealthsimple publishes):

- The name of the section to add (Business, Professional, and Commission Income) and of its subsections (Income & Expenses, Business-use-of-home expenses and so on)
- The names of the two Quick Method fields
- That renters enter rent under "Other Expenses" in the home-office subsection

Not checked:

- The order of the fields inside each subsection, and the individual field names. For now items follow Form T2125 (2025 edition). Match by line number and by the English item name.
- How much of the motor vehicle, CCA and home-office proportion calculations Wealthsimple does itself. The affected lines carry a note saying so.

Neither this tool nor the maintainer accesses the tax software's screens. If you have checked the order on the real screens, please open an issue (without amounts or personal information).

## Design decisions

- **No iframe around the tax software.** Wealthsimple sends headers that refuse framing, and asking people to log in to a financial service inside someone else's page is the same shape as phishing. Use two windows side by side; this page works in a narrow window.
- **No fetching data from GitHub at run time.** The explanations and rates are JS files in the repository, so the published page always loads the latest. For the ZIP, download it again. Making no network requests at all takes priority.
- **No ES modules and no fetch.** So that double-clicking `index.html` just works. Data is loaded with ordinary `<script>` tags.

## Files

```
index.html                 entry page (CSP, fixed disclaimer)
assets/app.js              rendering, calculation, storage, export and import
assets/i18n.js             Japanese / English UI strings
assets/crypto.js           export file encryption
assets/style.css           styles
data/t2125.js              item definitions for T2125 and Schedule 8, Part 4
data/rates.js              numbers that change every year (CPP ceilings, rates)
data/sources.js            source list (URL, date last checked, tax year)
profiles/wealthsimple.js   mapping to Wealthsimple Tax (sections, field notes, totals to check)
.github/workflows/yearly-review.yml   opens the yearly update issue
tests/run.js               browser tests (Playwright)
```

There is no build step, and the tool itself has no dependencies.

## How it was tested

Headless Chromium and Firefox, on both the published page and `file://`: zero external network requests, no console errors, language switch, totals and CPP calculations, copy buttons, export and import round trips (with and without encryption), the erase-all button, paste mode (only lines with amounts are listed, copying marks a line done and moves on, a changed amount loses its mark), the check (match, missing line, line entered twice, cents-only difference) and the "Report a problem" and "Send a request" links (they carry the tool and browser details and none of the entered amounts).

The tests are in [tests/run.js](tests/run.js). The tool itself has no dependencies; Playwright is needed only to run the tests.

```
cd tests
npm install
npx playwright install chromium firefox
node run.js chromium          # checks this repository's index.html over file://
node run.js firefox https://moriyama-dev.github.io/ca-sole-prop-tax-guide/
```

## Found a mistake?

Please [open an issue](https://github.com/moriyama-dev/ca-sole-prop-tax-guide/issues) for wrong line numbers, explanations or calculations, ideally with the URL of the canada.ca page that shows the right answer. "Report a problem" and "Send a request" at the bottom of the page open a new issue that already lists the date the tool's data was checked, your browser, the display language, the tax year and the time. The amounts you entered are never included. Do not put your own amounts or personal information in issues or pull requests.

## License

Code is under the [MIT License](LICENSE).

Text from the CRA (canada.ca), from statutes (Justice Laws) and from Wealthsimple help articles appears only as short quotations and links and is not covered by the MIT License. Line numbers and item names are given as they appear on the forms the CRA publishes. Wealthsimple is a trademark of Wealthsimple Technologies Inc.; this project is not connected with that company.
