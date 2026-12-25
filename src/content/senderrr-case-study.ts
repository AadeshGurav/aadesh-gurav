import type { CaseStudyMetric, CaseStudySection } from "./auto-ballooning-case-study";

export const senderrrMetrics: CaseStudyMetric[] = [
  {
    value: "6 → 1",
    label: "People needed to run it",
    caveat: "Six people used to post by hand. One now watches the dashboard, an 83% cut. Figure from the client deployment.",
  },
  {
    value: "175–200 groups",
    label: "Reached by each broadcast",
    caveat: "Each group is its own row in PostgreSQL, with its own status, attempts and error.",
  },
  {
    value: "0 suspensions",
    label: "WhatsApp accounts lost",
    caveat: "In the client deployment so far. This is not a promise: WhatsApp can suspend any account that is automated unofficially.",
  },
];

export const senderrrSections: CaseStudySection[] = [
  {
    id: "problem",
    eyebrow: "01 · The problem",
    title: "Six people were copying the same post into 175–200 groups",
    paragraphs: [
      "The client publishes news and ads to WhatsApp groups. It was manual work, repeated for every post, and it kept six people busy.",
      "Sending quickly is the easy part. WhatsApp suspends accounts that behave like bots, so the design had to send slowly, keep a record of every message, and recover from failures without repeating itself.",
    ],
  },
  {
    id: "approach",
    eyebrow: "02 · What I built",
    title: "A scraper, a scheduler and a dispatcher on top of OpenWA",
    paragraphs: [
      "I did not write a WhatsApp client. Senderrr starts from OpenWA, an open-source (MIT) gateway that handles sessions and the message API. I built the publishing system on top of it.",
    ],
    bullets: [
      "The scraper checks the news site every minute, compares a hash of the listing page, and opens only the articles it has not seen.",
      "The scheduler creates one broadcast per article and one task per group.",
      "The dispatcher runs one queue per WhatsApp account, side by side, and records every result.",
      "A React dashboard shows sessions, broadcasts, failures and ad campaigns.",
    ],
  },
  {
    id: "duplicates",
    eyebrow: "03 · The bug that mattered",
    title: "Slow broadcasts were sent twice",
    paragraphs: [
      "A paced broadcast to many groups takes a while. A retry job runs every five minutes. When a broadcast was slower than that, the retry job saw unsent tasks, started a second dispatcher, and some groups got the same post again.",
      "The fix is one conditional update. A dispatcher must move a task from PENDING to IN_PROGRESS before sending it, and the database lets only one of them succeed. The other sees zero rows changed and moves on.",
    ],
    code: `const claim = await taskRepo.update(
  { id: task.id, status: "PENDING" },
  { status: "IN_PROGRESS" },
);
// another dispatcher already has it
if (claim.affected === 0) continue;`,
  },
  {
    id: "pacing",
    eyebrow: "04 · Pacing",
    title: "Send like a person, and stop when told to",
    paragraphs: ["In cloud mode, these are the defaults for each account. All of them can be changed."],
    bullets: [
      "A random wait of 3 to 8 seconds before each message.",
      "A break of 2 to 5 minutes after every 50 messages.",
      "Caps of 500 messages an hour and 5,000 a day.",
      "Quiet hours in the client's own time zone, when nothing is sent.",
      "If the account is still over its cap after a minute, the remaining tasks go back to PENDING for later. They are not marked as failed.",
    ],
  },
  {
    id: "recovery",
    eyebrow: "05 · Recovery",
    title: "Coming back after an outage without flooding the groups",
    paragraphs: [
      "If an account has no working session when a broadcast starts, its tasks stay PENDING, and a job tries to reconnect it every two minutes. If the whole system has been quiet for over an hour, it sends only the newest article and skips the backlog. Nobody wants ten old headlines at once.",
    ],
  },
  {
    id: "previews",
    eyebrow: "06 · The hard part",
    title: "Link previews failed without an error",
    paragraphs: [
      "On the server, posts arrived without their picture. The news site's firewall blocked the headless browser that WhatsApp Web uses to build a preview, so WhatsApp got nothing back and sent plain text.",
      "Senderrr now fetches the page itself, reads its Open Graph tags, resizes the image, and hands WhatsApp Web the finished preview before the first group is sent. It took dozens of commits, and many of them only added logging to see what WhatsApp Web was doing.",
    ],
  },
  {
    id: "limits",
    eyebrow: "07 · What it does not do",
    title: "Known gaps, and what I would change",
    paragraphs: ["Reading the code again for this page, these are the parts I would fix next."],
    bullets: [
      "Delivery is not exactly-once. If WhatsApp accepts a message but the reply never arrives, the retry can send it again.",
      "If the process dies in the middle of a send, that task stays IN_PROGRESS until someone looks at it. A lease with an expiry time would fix this.",
      "Rate-limit counters live in memory, so a restart resets them. They belong in PostgreSQL or Redis.",
      "It drives WhatsApp Web, not the official Business API. For a business that cannot risk its number, I would start with the official one.",
    ],
  },
];
