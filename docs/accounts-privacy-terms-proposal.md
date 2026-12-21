# Privacy and terms wording for the shared account (APPLIED on the branch, goes live with the release)

**Status, 2026-12-21: applied to `legal/privacy.md` and `legal/terms.md` on the branch `accounts-v2-access`, on the owner's
"update those things". It is NOT live until that branch is merged to `main`, and it must go live in the same release as the
accounts. It names Resend as the mail service (the only one the code supports); change that wording if another is chosen. It
has not been reviewed by a lawyer. Product names stay "Meridian" until the rename ships.** This file sits in `docs/`, which the
build does not publish. The notes below are the original proposal, kept for the reasoning; where the applied pages differ
(Meridian not Multiple, the 24-hour address-change link, the queue sentence kept) the pages are right. The accounts described below do
not exist for visitors until the owner deploys and configures them, so this wording should go live **in the same release**,
not before (it would describe things that are not there) and not after (the live notice would then be wrong).

It was written from what the code does, on the branch `accounts-v2` of the Tranche_ repository and `accounts-v2-access` of this
one. Square brackets mark a choice only the owner can make. When you publish it, change `updated:` in both legal files and
re-read each sentence against the code once more.

---

## 1. `legal/privacy.md`: replace these existing lines

### "The short version", the second bullet

Today it says: *"Signing in is optional, and only with Google."* and mentions Meridian. Replace it with:

> - **Signing in is optional.** You can create an account with an email address and a password, or sign in with Google. One
>   Reach Point account works on reachpointcapital.com, Tranche_ and Multiple. If you sign in, we keep your email address and your
>   name, plus a few things about your use of Tranche_ while you are signed in (see "Accounts" below).

The first bullet ("Using Tranche_ without an account changes nothing") stays as it is. It is still true.

### The "Accounts" section: replace its heading and first paragraph

> **Accounts (optional)**
>
> You can create an account with an email address and a password, or sign in with your Google account. Either way, signing in
> unlocks nothing that is private to anyone else: everything in Tranche_ works the same without it. An account gives you a place
> to keep your lists and a record of the companies you have asked for. [An enterprise account, which we approve one request at
> a time, also has a larger daily allowance in Tranche_.]

### "If you sign in, we store:" add these items to the list

> - **If you use an email address and password:** your email address, your name, whether the address has been confirmed, and your
>   password in scrambled form only (a one-way hash made with scrypt; we cannot read it and no one at Reach Point can recover it).
>   If you ask for a password reset we send a link to your address, and after you use it every device signed in to the account is signed out.
> - **If you turn on two-step sign-in:** the secret your authenticator app uses, kept encrypted, and ten single-use recovery codes,
>   kept only in scrambled form. We show the codes once, when you make them.
> - **Sign-in safeguards:** when sign-ins to an account keep failing we count them, per email address, and make the next attempt wait
>   (from one minute up to fifteen). We forget a count after 24 hours without another failure.
> - **Links we email you:** to confirm an address, reset a password, add a password to a Google account or change the address.
>   Each link is stored in scrambled form, works once, and expires (24 hours to confirm an address, 30 minutes for the others).
> - **If you ask for enterprise access:** the company, role and description of use you type into the request, your account,
>   the time of the request, and our decision (approved, declined or revoked, with the time and any note we keep for ourselves).

Keep the existing "Your account" and "Your sessions" items, but change "your Google account id, your email address, your name" to
"your email address, your name and, if you use Google, your Google account id".

### "Cookies": change the third bullet

The cookie is already named `__Secure-rpc_session`. Add that it is now also used for password sign-in, and be exact about its scope:

> - **After you sign in** (with a password or with Google), we set a cookie called `__Secure-rpc_session`. It holds a random session
>   id, is sent to reachpointcapital.com and its sub-sites (Tranche_ and Multiple), which is how one sign-in works on all of them,
>   is marked HttpOnly (page scripts cannot read it), Secure and SameSite=Lax, and ends 30 days after you last use it or when you sign out.

Remove "Meridian" and write "Multiple" wherever the live text still says Meridian, if that product has been renamed by then.

### "Who handles your information": add a provider

> - **[Mail service, for example Resend]** sends the emails described above (confirmation, password reset, enterprise decisions).
>   It sees your email address and the text of the message. [Link to the provider's privacy policy.]

Also add the mail service to the "service providers" sentence next to Vercel, Turso, Tailscale and Google.

### "How long we keep things"

> - **Accounts that were never confirmed.** An account made with a password whose email address is never confirmed is deleted after 7 days.
> - **Links and sign-in counts.** An emailed link is deleted once it has expired or been used. A failed-sign-in count is deleted 24 hours after the last failure.
> - **Enterprise requests.** We keep a request and our decision until you delete your account.

### "Your choices": the download and delete items

The export now also contains the confirmed-email time, whether a password and two-step sign-in are on (never the password,
the secret or the codes), and your enterprise requests. Say so in one sentence. Deleting the account removes the password hash,
the two-step secret and recovery codes, any unused emailed links, your enterprise requests and the rest of what the live text
already lists.

---

## 2. `legal/terms.md`: replace the account paragraph

Today (line 42): *"If you choose to sign in, you do it with your Google account, and you must keep your Google account to yourself."*

> You do not need an account to use Tranche_. If you choose to make one, you can sign in with an email address and a password, or with
> your Google account. Keep your password, your authenticator app and your recovery codes to yourself, give us an email address
> you can read, and tell us at info@reachpointcapital.com if you think someone else has got into your account. You are responsible for
> what is done while you are signed in. We may limit, suspend or close an account that is used to attack the service, to get
> around its limits, or in breach of these terms.
>
> An enterprise account is a Tranche_ account we have approved after you asked. We review each request ourselves and may decline
> or end it at any time. Approval raises the number of requests the account may make; it does not promise any level of service,
> support or availability, and the sentence above about changing or withdrawing Tranche_ applies to it too. [Add anything
> contractual here only if the owner and counsel decide it.]

Also change "Reach Point Lab and Meridian" in the links paragraph to match whatever the products are called when this ships.

---

## 3. What this proposal deliberately does not say

- No claim that data is "secure", "protected" or "bank-grade". The privacy notice says what is kept and how, and stops there.
- Nothing about customers, scale or uptime for enterprise accounts. The live product has none to describe.
- Nothing about Sabre Fund I: administrative access to it is a later phase and is not part of this change.
- No statement about how long the mail service keeps its own logs. Fill that in from the provider's own terms once one is chosen.

## 4. Before publishing

1. Choose the mail service and fill in the bracketed lines.
2. Read the live pages once more; the line numbers above are from the 2026-12-20 versions.
3. Ask a lawyer to review it. The existing pages were also written without one (the README says so), and accounts with passwords and
   two-step sign-in raise the stakes a little.
4. Publish together with the accounts release; set `updated:` to that day.
