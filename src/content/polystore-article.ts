import type { CaseStudyMetric, CaseStudySection } from "./auto-ballooning-case-study";

export const polystoreMetrics: CaseStudyMetric[] = [
  {
    value: "3 databases",
    label: "One Frappe record",
    caveat: "The row stays in MariaDB, flexible fields go to MongoDB, and relationships go to Neo4j.",
  },
  {
    value: "6 methods",
    label: "The whole adapter contract",
    caveat: "put, get, delete, find, count and ping. A new document store has to provide these and nothing else.",
  },
  {
    value: "12 tests",
    label: "Run against live databases",
    caveat: "They need a real MongoDB and Neo4j. This is a proof of concept with a demo library, not a production system.",
  },
];

export const polystoreSections: CaseStudySection[] = [
  {
    id: "first",
    eyebrow: "01 · Before you start",
    title: "You probably need a JSON column, not another database",
    paragraphs: [
      "Frappe expects a SQL database, and permissions, list views, reports and links all depend on it. If a few fields vary between records, use a JSON field in MariaDB and stop there.",
      "A second database earns its place when you query deeply inside documents whose keys differ per record, or when the real question is about paths: what depends on this, and how are these two connected?",
    ],
  },
  {
    id: "split",
    eyebrow: "02 · The split",
    title: "Keep the row in MariaDB and move only what doesn't fit",
    paragraphs: [
      "You do not replace Frappe's database. The SQL row stays as proof that the record exists, so the rest of Frappe keeps working. Each DocType opts in through site_config.json, and any DocType not listed there behaves as normal.",
    ],
    code: `{
  "polystore_mongo_uri": "mongodb://localhost:27017",
  "polystore_mongo_db": "polystore",
  "polystore_routing": {
    "Library Book": "mongo",
    "Library Member": "mongo"
  },
  "neo4j_uri": "bolt://localhost:7687"
}`,
  },
  {
    id: "mongodb",
    eyebrow: "03 · MongoDB",
    title: "Connect MongoDB with a virtual field and a mixin",
    paragraphs: [
      "The flexible data is a virtual DocField, so it has no SQL column. A mixin on the controller loads it from MongoDB when the document is read and writes it back when the document is saved.",
      "Load it in load_from_db, not only for the form. Otherwise any script that calls get_doc and then save writes an empty payload over the real one.",
    ],
    code: `class PolyStoreMixin:
    def load_from_db(self):
        super().load_from_db()
        self.apply_payload()      # read from MongoDB

    def onload(self):
        # virtual fields are not sent to the browser
        self.set_onload(
            "polystore_payload",
            self.get("attributes_json") or "",
        )

class LibraryBook(PolyStoreMixin, Document):
    def on_update(self):
        self.save_payload()       # write to MongoDB
        self.sync_graph()         # write to Neo4j`,
  },
  {
    id: "neo4j",
    eyebrow: "04 · Neo4j",
    title: "Connect Neo4j through one module",
    paragraphs: [
      "One file opens the connection and one file contains every Cypher query. The rest of the app calls plain Python functions such as series_chain(book). If you change graph database later, you change those two files.",
      "Use MERGE for nodes and edges so saving a record twice does not duplicate them, and put a limit on every path query so bad data cannot hang a request.",
    ],
    code: `MAX_DEPTH = 6

def series_chain(book, depth=MAX_DEPTH):
    depth = max(1, min(int(depth), MAX_DEPTH))
    return run(f"""
        MATCH path = (b:Book {{name: $book}})
                     -[:FOLLOWS*1..{depth}]->(a:Book)
        RETURN a.name AS name,
               length(path) AS distance
        ORDER BY distance
    """, {"book": book})`,
  },
  {
    id: "failure",
    eyebrow: "05 · When a write fails",
    title: "There is no transaction across three databases",
    paragraphs: [
      "The SQL row is written first. If MongoDB then fails, the save raises an error that names the store, so the user knows the flexible fields were not kept. A function called find_orphans lists the rows whose document is missing, ready for repair.",
      "That is the honest limit of this design. If you need all three to commit together, keep the data in one database.",
    ],
  },
  {
    id: "traps",
    eyebrow: "06 · Traps in Frappe",
    title: "Things that cost me time",
    paragraphs: [],
    bullets: [
      "A virtual field's options value is evaluated as Python. Help text placed there fails when the document loads.",
      "Virtual fields are left out of what the browser receives. Send the value with set_onload.",
      "SQL reports cannot see the MongoDB data. Tell your users this, or they will trust an incomplete report.",
      "Frappe permissions protect the row. A query sent straight to MongoDB or Neo4j skips them, so check access yourself.",
    ],
  },
  {
    id: "production",
    eyebrow: "07 · Before production",
    title: "What I would fix first",
    paragraphs: ["I read the code again while writing this and found three weak spots."],
    bullets: [
      "If MongoDB is down during a read, the payload loads as empty. Saving that document after MongoDB recovers would overwrite the real data. A failed read should block the save.",
      "The loop check stops at six hops, like every other path query. A longer chain could close a loop unnoticed, so this one check needs a higher limit.",
      "find_orphans cannot tell an empty document from a missing one, so it can report healthy records.",
    ],
  },
];
