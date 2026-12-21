---
title: Privacy Notice
link: Privacy
order: 1
updated: December 21, 2026
summary: What reachpointcapital.com and Tranche_ collect about visitors, why, and who handles it.
---

This notice explains what information Reach Point Capital LLC ("Reach Point Capital", "we"), of Westport, Connecticut, collects when you visit reachpointcapital.com, including the newsroom and the Tranche_ tool at reachpointcapital.com/tranche/, how we use it, and who else handles it. It is written in plain English on purpose, for visitors in the United States. It also covers the Reach Point account that you can use on Multiple, formerly Meridian (meridian.reachpointcapital.com), as well as Tranche_, but not anything else Multiple does. It does not cover other sites we link to, including Reach Point Lab; check what each of those says.

## The short version

- **Using Tranche_ without an account changes nothing.** You do not need to sign in to use any part of Tranche_. If you do not sign in, we create no account for you and Tranche_ sets no cookie.
- **Signing in is optional.** You can create an account with an email address and a password, or sign in with Google. One Reach Point account works on both Tranche_ and Multiple. If you sign in, we keep your email address and your name, plus a few things about your use of Tranche_ while you are signed in (listed under "Accounts" below), and Tranche_ sets a cookie to keep you signed in.
- **You are in control of your account.** You can sign out, download everything we hold about your account, and delete it, all in Tranche_.
- Our servers and our hosting providers keep ordinary request records, including your IP address.
- We do not run advertising trackers and we do not sell personal information.

## The website (everything except Tranche_)

**What we collect**

- **Site usage.** We use Vercel Web Analytics to see how the site is used: pages visited, referring site, approximate location (country), and device and browser type.
- **Messages you send us.** If you email info@reachpointcapital.com we receive your email address and whatever you choose to include. The site has no sign-up or contact forms.
- **Hosting logs.** Our hosting provider, Vercel Inc., keeps standard request logs (such as IP address, time and the page requested) for security and operations.
- **Fonts.** Page fonts are loaded from Google Fonts, so your browser contacts Google when a page loads.

**Why we use it**

- To run, secure and improve the site.
- To reply to messages you send us.
- To meet legal obligations and to protect our rights.

## Tranche_

Tranche_ is a tool that shows the capital structure of public companies (their debt, equity and other claims) extracted from filings with the U.S. Securities and Exchange Commission. You can use all of it without signing in and without giving us any personal information. This section covers both ways of using it: without an account, and signed in.

**What the Tranche_ server records**

For every request to Tranche_'s data service, and for every request that fails, the part of Tranche_ that answers it (a Vercel function, or our own computer for the few requests that need it) writes one line to a log containing:

- the time of the request,
- your IP address,
- the method (for example GET),
- the path requested,
- the response status (for example 200 or 404), and
- how long the response took.

This is the same whether or not you are signed in. The log does not contain query strings (the part of an address after a question mark), request headers, cookies or request bodies, so it does not record your browser type, language, referring page, anything you type into a search box, or, when you sign in, your email address, the sign-in code or your session id. Successful loads of ordinary page files such as scripts, styles and images are not logged. Because the path is recorded, a log line can show which company or filing you asked about.

**How we use it**

We use the log to keep the service running and to investigate faults and abuse. We also use your IP address for rate limits: it lets us count requests per visitor, so that one visitor cannot overload the service, and a visitor who sends too many requests is slowed down. Separately, visitors can ask Tranche_ to process a new company, up to a daily limit that is shared by all visitors; requests over the limit wait for the next day. That daily limit does not depend on who you are.

When you ask Tranche_ to process a new company, the job record in our queue also notes who asked: your IP address if you are not signed in, or a random internal account number if you are. We do not currently delete job records automatically.

**Accounts (optional)**

You can create an account with an email address and a password, or sign in with your Google account. If you use Google, we use Google's standard sign-in (OpenID Connect) and ask Google only for your account id, your email address and your name. Either way, signing in unlocks nothing that is private to anyone else: everything in Tranche_ works the same without it. An account gives you a place to keep your lists, a record of the companies you have asked for, and a slightly earlier place in the queue than visitors who are not signed in (the public daily limit stays shared). An enterprise account, which we approve one request at a time, also has a larger allowance of requests in Tranche_.

If you sign in, we store:

- **Your account:** your email address, your name and, if you use Google, your Google account id, and when the account was created and last used. We do not store your profile picture, and we keep no Google access tokens.
- **If you use an email address and a password:** whether the address has been confirmed, and your password in scrambled form only (a one-way hash made with scrypt; we cannot read it and no one at Reach Point Capital can recover it). If you ask for a password reset we send a link to your address, and when you use it every device signed in to the account is signed out.
- **If you turn on two-step sign-in:** the secret your authenticator app uses, kept encrypted, and ten single-use recovery codes, kept only in scrambled form. We show the codes once, when you make them.
- **Sign-in safeguards:** when sign-ins to an account keep failing we count the failures, per email address, and make the next attempt wait (from one minute up to fifteen minutes). We forget a count after 24 hours without another failure.
- **Links we email you:** to confirm an address, reset a password or add Google sign-in to an account. Each link is stored in scrambled form, works once and expires (24 hours to confirm an address, 30 minutes for the others).
- **If you ask for enterprise access:** the company, role and description of use you type into the request, your account, the time of the request, and our decision (approved, declined or revoked, with the time and any note we keep for ourselves).
- **Your sessions:** a record for each browser you are signed in on, holding a scrambled (hashed) form of its session id, when it was created and last used, and when it expires. A session ends 30 days after you last use it, and an account can have at most 10 sessions at a time (signing in an eleventh time ends the oldest). Signing out ends the session straight away.
- **The companies you asked for:** the company symbol, the form (10-K or 10-Q) and the time of the request.
- **Your saved lists:** your watchlist and named lists of companies, up to 32 KB.
- **Your Multiple data (only if you use Multiple while signed in):** your Multiple watchlist (up to 200 tickers) and the notes you write on tickers (up to 20 KB each, up to 500 notes). They are kept in the same database as the rest of your account and are included in the download and the deletion described above. Deleting your account on either site deletes it on both.

We use this to keep you signed in, to show you your own lists and requests, and to count your requests against your account rather than your IP address, so that signing in on a second device does not give you a second allowance. We do not use it for advertising or analytics, and we do not sell it. The job record for a company you asked for carries only the random internal account number; once you delete your account, that number no longer points to anyone. The capital structures Tranche_ saves are public SEC data and are not part of your account.

**Cookies**

- **Without an account, Tranche_ sets no cookies.**
- **While you sign in with Google,** Tranche_ sets a short-lived cookie called `tranche_signin`. It holds random values that let us check the sign-in came back to the same browser, and it lasts 10 minutes.
- **After you sign in (with a password or with Google),** we set a cookie called `__Secure-rpc_session`. It holds a random session id, is sent to reachpointcapital.com and its sub-sites (Tranche_ and Multiple), which is how one sign-in works on both, is marked HttpOnly (page scripts cannot read it), Secure (sent over https only) and SameSite=Lax, and lasts up to 30 days. It replaces an older cookie called `tranche_session`, which is removed the next time you sign in or out. Both are removed when you sign out or delete your account.
- These cookies exist only to sign you in. Tranche_ sets no tracking or advertising cookies.

**Your browser**

Tranche_ saves a few things in your browser's local storage so the page remembers them next time: your watchlist and saved company lists, the company you last looked at, chart and comparison choices, edits you make to a company's peer list, your screen layout and your paper-size choice for printing. This stays on your device and is not sent to us, unless you are signed in and choose to keep your lists in your account, in which case your lists are also stored there as described above. You can clear local storage at any time in your browser's settings, and Tranche_ still works without it. Tranche_ pages do not load advertising, analytics or other third-party scripts, and they carry their own fonts. Requests to reachpointcapital.com/tranche/ still pass through Vercel, which keeps its own records as described below.

**Who handles Tranche_ requests**

- **Vercel Inc.** hosts reachpointcapital.com and receives every request to reachpointcapital.com/tranche/. It runs the public side of Tranche_ as a Vercel function, which answers the request itself, and it keeps its own logs, including the log line described above.
- **Turso** (a hosted database service, run from Amazon Web Services in Virginia, United States) stores the Tranche_ database: the saved company results, the queue of requests, and, if you have an account, your account details, sessions, request history and saved lists, as described above. Turso keeps its own backups under its own policy.
- **Tailscale** carries the few requests that need our own computer (such as bond prices and a check that our extraction engine is running) from Vercel to that computer, and keeps its own records under its own policy.
- **Our own computer** extracts new companies from SEC filings and answers those few requests. It reads the queue and writes results to the Turso database, and it also keeps its own request log for requests that reach it.
- **Resend** (an email delivery service) sends the emails described above: address confirmation, password reset and other account notices, and the notices about enterprise requests. It sees your email address and the text of the message. Resend handles it under [Resend's privacy policy](https://resend.com/legal/privacy-policy).
- **Google** handles the sign-in itself if you choose to sign in with Google. Your browser goes to Google's sign-in page, and Google tells us your account id, email address and name. Google handles your information under [Google's privacy policy](https://policies.google.com/privacy). We do not send Google anything about which companies you look at.
- **Apple (iCloud Drive)** stores a private backup copy of our Tranche_ database, as described under "How long we keep it" below.

## Who else we share information with

Service providers that host and operate the sites: Vercel Inc. (hosting, the public side of Tranche_ and analytics), Turso (the Tranche_ database), Tailscale (the connection to our own computer), Resend (the emails we send you if you have an account) and Google (fonts, and the sign-in if you use it). We may also share information where the law requires it or to protect our rights. We do not sell it.

## Where it is processed

We process the information we hold in the United States, including the Tranche_ database, which Turso hosts in Virginia. Our service providers run their own networks and may handle requests in other places too.

## How long we keep it

- **Tranche_ request log.** The log lines written by the Vercel function are kept by Vercel for as long as Vercel's own retention rules say. Log lines on our own computer are deleted automatically after 30 days.
- **Tranche_ job records.** The note of who asked (your IP address, or a random internal account number) stays with the job record, and we do not currently delete job records automatically.
- **Your account, requests and lists.** We keep them until you delete your account.
- **Backups.** Backup copies of our Tranche_ database, which include account details if you have an account, are kept on our own computer and in a private cloud storage folder (Apple iCloud Drive), and Turso keeps its own backups of the live database under its own policy. Backups are replaced as new ones are made: the copies on our computer are deleted after 14 days and the cloud folder keeps only the newest few, so an account you delete can remain in a backup for up to about two weeks.
- **Your sessions.** A session ends 30 days after you last use it, and sooner if you sign out or delete your account.
- **Accounts that were never confirmed.** An account made with a password whose email address is never confirmed is deleted after 7 days.
- **Links and sign-in counts.** An emailed link is deleted once it has expired or been used. A failed-sign-in count is deleted 24 hours after the last failure.
- **Enterprise requests.** We keep a request and our decision until you delete your account.
- **Email correspondence.** We keep it as long as needed to deal with your message.
- **Website analytics and hosting logs.** These are held by Vercel and kept for as long as Vercel's own retention rules say. See [Vercel's privacy policy](https://vercel.com/legal/privacy-policy).
- **Other providers.** Turso, Tailscale, Resend and Google keep their own records under their own policies: [Turso's privacy policy](https://turso.tech/privacy-policy), [Tailscale's privacy policy](https://tailscale.com/privacy-policy), [Resend's privacy policy](https://resend.com/legal/privacy-policy) and [Google's privacy policy](https://policies.google.com/privacy).

## Your choices and rights

If you have a Tranche_ account, you can do these yourself in Tranche_:

- **Sign out.** This ends the session on that browser.
- **Download your data.** You can download everything we hold about your account as one file (JSON): your account details (including whether your email address is confirmed and whether a password and two-step sign-in are on, but never the password, the two-step secret or the recovery codes), your sessions (without their ids), the companies you asked for, your saved lists and your enterprise requests.
- **Delete your account.** This removes your account, your password in scrambled form, your two-step secret and recovery codes, any emailed links that were not used, your enterprise requests, your sessions, your request history and your saved lists straight away. The saved company results stay, because they are public SEC data and are not tied to you.

For anything else, you can ask us what we hold about you, ask us to correct it, or ask us to delete it, by emailing [info@reachpointcapital.com](mailto:info@reachpointcapital.com). We will answer within 30 days. The Tranche_ log has no names or accounts, so to find your lines we will need the IP address you used and roughly when you visited, and we may not be able to identify lines that are not yours. Information held by Vercel, Turso, Tailscale or Google is handled by them under their own policies.

## Children

These sites are not directed to children under 13, and we do not knowingly collect information from children under 13. If you think a child has sent us information, email us and we will delete it.

## Changes to this notice

We will post changes on this page and update the date above.

## Contact

Reach Point Capital LLC, Westport, CT. Email: [info@reachpointcapital.com](mailto:info@reachpointcapital.com).
