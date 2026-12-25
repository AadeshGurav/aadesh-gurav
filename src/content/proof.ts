/**
 * Demo videos and testimonials. This is the only file to edit to add them.
 * Publish real ones only: never a sample or placeholder quote.
 */

export interface DemoVideo {
  /** A .mp4/.webm file plays on the page; any other address (YouTube, Loom) becomes a link. */
  url: string;
  /** Both are needed before search engines are told about the video. */
  thumbnail?: string;
  /** For example "2027-01-15T10:00:00+05:30". */
  uploaded?: string;
}

/**
 * Keyed by project id from projects.ts, for example "senderrr" or "tiffin".
 * Example: senderrr: { url: "/videos/senderrr.mp4" },
 */
export const videos: Record<string, DemoVideo> = {};

export interface Testimonial {
  /** Their exact words, published with their permission. */
  quote: string;
  name: string;
  /** Role and company, as they want it shown. */
  role: string;
}

export const testimonials: Testimonial[] = [];
