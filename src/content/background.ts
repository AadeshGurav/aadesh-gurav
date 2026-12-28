/**
 * Shared roles, education, certificates and spoken languages.
 * JSON-LD and /resume.json read this; llms.txt and llms-full.txt are
 * written by hand and metadata.test.ts fails when they disagree with it.
 */
export interface Role {
  position: string;
  employer: string;
  startDate: string;
  /** No endDate means current. */
  endDate?: string;
  description: string;
}

export const ROLES: Role[] = [
  {
    position: "Freelance Software Engineer",
    employer: "Independent",
    startDate: "2025-03",
    description:
      "Independent work for government and commercial clients: the GPOSR property and water tax portal for the Ratnagiri District Administration, WhatsApp broadcast automation for a news publisher, and a school canteen coupon app.",
  },
  {
    position: "Open Source Maintainer & Systems Engineer",
    employer: "Open source",
    startDate: "2023-01",
    description:
      "Maintains FastAPI Foundation and NebulaDB, an experimental document database in Rust.",
  },
];

export const roleName = (role: Role) => (role.endDate ? `${role.position}, ${role.employer}` : role.position);

export const EDUCATION = {
  university: "University of Mumbai",
  college: "Gogate Jogalekar College, Ratnagiri",
  studyType: "Bachelor of Science",
  area: "Computer Science",
  endDate: "2022",
};

export const CERTIFICATE_ISSUER = "Kamal Classes";
/** Names and numbers as printed on the certificates. */
export const CERTIFICATES = [
  { name: "Python with Data Science", date: "2021-05", number: "OLPYMY21213" },
  { name: "MySQL 8.x with PL/SQL Database Programming", date: "2021-10", number: "OLMSAUSE112" },
  { name: "Django 3.x Framework & Django REST API", date: "2022-03", number: "OLDJMA120" },
];

export const LANGUAGES_SPOKEN = [
  { code: "en", language: "English" },
  { code: "hi", language: "Hindi" },
  { code: "mr", language: "Marathi" },
];
