import type { CaseStudyMetric, CaseStudySection } from "./auto-ballooning-case-study";

export const polystoreMetrics: CaseStudyMetric[] = [
  {
    value: "MariaDB",
    label: "The book",
    caveat: "Frappe keeps the row, permissions and list views.",
  },
  {
    value: "MongoDB",
    label: "The fine print",
    caveat: "A virtual field holds attributes that vary by book.",
  },
  {
    value: "Neo4j",
    label: "The sequel",
    caveat: "A FOLLOWS edge connects one book to the next.",
  },
];

export const polystoreSections: CaseStudySection[] = [
  {
    id: "split",
    title: "Start with one shelf",
    paragraphs: [
      "Route each DocType in `site_config.json`. Here, MongoDB gets the extra fields for books. MariaDB keeps the row.",
    ],
    code: `"polystore_routing": {
  "Library Book": "mongo"
}`,
  },
  {
    id: "mongodb",
    title: "The form looked fine",
    paragraphs: [
      "A script can call `get_doc` and `save` without opening the form. Load the extra fields only in `set_onload` and that save can erase them.",
      "I load them in `load_from_db` too.",
    ],
  },
  {
    id: "neo4j",
    title: "Follow the series",
    paragraphs: [
      "Cypher’s `MERGE` keeps repeat saves from duplicating edges. I cap traversals at six hops. A longer cycle can slip through.",
    ],
    code: `MATCH (next:Book)-[:FOLLOWS]->
      (:Book {name: $book})
RETURN next.name`,
  },
  {
    id: "failure",
    title: "The catch",
    paragraphs: [
      "The three writes can fail separately. `find_orphans` flags missing documents. Worse, a failed read can look empty and the next save can overwrite good data.",
      "For a few optional fields, use a JSON column in MariaDB. I’ll cope.",
    ],
  },
];
