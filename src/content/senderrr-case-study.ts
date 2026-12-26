import type { CaseStudyMetric, CaseStudySection } from "./auto-ballooning-case-study";

export const senderrrMetrics: CaseStudyMetric[] = [
  {
    value: "6 → 1",
    label: "People on the job",
    caveat: "One editor now watches the dashboard.",
  },
  {
    value: "175–200",
    label: "Groups per story",
    caveat: "Each delivery gets its own PostgreSQL row.",
  },
  {
    value: "0",
    label: "Suspensions observed",
    caveat: "One deployment. Using an unofficial client still puts the number at risk.",
  },
];

export const senderrrSections: CaseStudySection[] = [
  {
    id: "approach",
    title: "One story, many queues",
    paragraphs: [
      "Senderrr checks the news site every minute. Each new article gets one task per group. A worker for each WhatsApp account sends through OpenWA and records the result.",
      "The whole thing fits on an Android phone.",
    ],
  },
  {
    id: "duplicates",
    title: "Breaking news. Again.",
    paragraphs: [
      "Some broadcasts took longer than five minutes. Guess how often the retry job ran.",
      "Two workers saw the same pending task. Both sent it. Now each worker has to claim the row before it can send. PostgreSQL lets one win.",
    ],
    code: `const claim = await taskRepo.update(
  {
    id: task.id,
    status: "PENDING",
  },
  { status: "IN_PROGRESS" },
);
if (claim.affected === 0)
  continue;`,
  },
  {
    id: "limits",
    title: "What can still go wrong?",
    paragraphs: [
      "If WhatsApp accepts a message and the acknowledgement gets lost, a retry can still send it twice. A worker crash can also strand a task. I'd give each claim an expiry time.",
    ],
  },
  {
    id: "recovery",
    title: "Yesterday’s news",
    paragraphs: [
      "After an hour offline, Senderrr skips the backlog and posts only the latest story. You’ve got enough unread messages.",
    ],
  },
];
