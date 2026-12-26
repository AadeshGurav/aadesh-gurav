import type { CaseStudySection } from "./auto-ballooning-case-study";

interface ProjectStory {
  lede: string;
  sections: CaseStudySection[];
}

export const sskStories: Partial<Record<string, ProjectStory>> = {
  "/projects/eda/": {
    lede: "One of my tests imports a perfectly good material record, makes a copy and deletes the units. On purpose.",
    sections: [
      {
        id: "how",
        title: "How stiff is 210?",
        paragraphs: [
          "Say one file gives the elastic modulus of a steel sample as 210 GPa. Another gives it as 210,000 MPa. Drop the units and the same steel can look a thousand times stiffer.",
          "I built importers for XML, MatML and TCMatML in Django. Each reads its own format and hands the measurements to a shared unit converter. The test strips the unit labels from individual values and whole arrays, so I can check both cases.",
        ],
      },
      {
        id: "export",
        title: "The return trip",
        paragraphs: [
          "To send a material back to Simufact, I had to map property names, follow values inherited from a parent material and check which fields the simulation needed. If the mapping table is incomplete, the exporter stops.",
        ],
      },
      {
        id: "workflows",
        title: "Who gets the next step?",
        paragraphs: [
          "I also built two generations of the BPMN workflow engine. A script can process the record automatically. A review needs someone with the right role. The engine routes each task, saves its state and logs what ran.",
          "Reusing those task handlers cut the time to implement a new workflow by 60%.",
        ],
      },
    ],
  },
  "/projects/taskq/": {
    lede: "You click Pause halfway through a calculation. What, exactly, have I just promised you?",
    sections: [
      {
        id: "how",
        title: "Which job?",
        paragraphs: [
          "TaskQ runs several workflows at once. You can draw one in a React editor, configure its tasks and send the BPMN file to a FastAPI backend. Two runs of the same diagram can be at different steps.",
          "I used Windows pipes to talk to the runners and kept separate pause and stop flags for each process ID.",
        ],
      },
      {
        id: "pause",
        title: "Between tasks",
        paragraphs: [
          "The current task finishes. The runner marks it complete, saves the workflow and processes any events that are ready. Before it picks up another task, it checks the flags.",
          "Once paused, that runner checks once a second for permission to continue. The other jobs carry on. The trade-off is that Pause can’t interrupt a calculation mid-step.",
        ],
      },
      {
        id: "waiting",
        title: "Still waiting?",
        paragraphs: [
          "SpiffWorkflow can also have no task ready because a person needs to fill in a form. In that case the loop exits and the workflow stays open.",
          "You can press Resume all afternoon. It won’t fill in the form.",
        ],
      },
    ],
  },
  "/projects/spiff-modeler/": {
    lede: "Draw a box and label it “Approve”. You and I can read that. The workflow engine would like to know who’s allowed to click it.",
    sections: [
      {
        id: "how",
        title: "Inside the box",
        paragraphs: [
          "I extended `bpmn-js` for SpiffWorkflow. Select a user task and the properties panel offers controls for its form, the people who can open it and the roles they need.",
          "I wired those controls into the editor’s command stack. The settings travel with the diagram when you export it as BPMN.",
        ],
      },
      {
        id: "rules",
        title: "When a rule can decide",
        paragraphs: [
          "A business rule task can use a DMN decision table instead of asking a person. I added support for those tables and tracked which tasks refer to each data object as its state changes.",
        ],
      },
      {
        id: "access",
        title: "The other side of approval",
        paragraphs: [
          "My Mocha tests load a BPMN file into the editor and look for the permission controls on a user task. They also check that the designer can write the message you’ll see if you try to approve something you shouldn’t.",
          "Even “no” gets a subject line.",
        ],
      },
    ],
  },
  "/projects/formify/": {
    lede: "Pick India, then Maharashtra. Now go back and pick Japan. What’s still sitting in the second dropdown?",
    sections: [
      {
        id: "how",
        title: "One answer changes another",
        paragraphs: [
          "That’s the kind of dependency I built Formify to handle. A developer describes a form in JSON, including which answers affect other fields. The form can fetch a new list of options and run a custom check as an answer changes.",
          "The same rules cover simpler cases, like a text box that only appears when you pick “Other”.",
        ],
      },
      {
        id: "render",
        title: "One definition, three outputs",
        paragraphs: [
          "FastAPI accepts the schema. Pydantic checks its structure. I normalise the field types and pass their order, options and validation rules to Jinja2.",
          "The service returns HTML, CSS and JavaScript separately. The host app supplies its own styles and save function. A team can change a dependency in the schema and keep the rest of the screen.",
          "Maharashtra gets to stay in India.",
        ],
      },
    ],
  },
  "/projects/crane-costing/": {
    lede: "A crane could cost ₹50 lakh or ₹5 crore. Either way, the price and the technical spec had better describe the same crane.",
    sections: [
      {
        id: "how",
        title: "What goes into a quote",
        paragraphs: [
          "A sales engineer has to price both the build and the installation. An overhead travelling crane and a jib crane don’t use the same calculations, even when they lift the same load.",
          "I built the costing engine in Python. I split out the calculations the crane types shared, then gave each design its own costing rules. That let me test the maths for one configuration without generating an entire quotation.",
        ],
      },
      {
        id: "revision",
        title: "One more small change",
        paragraphs: [
          "The same inputs feed a set of LaTeX templates. When the configuration changes, the sales team can recalculate the price and regenerate the technical documents together.",
          "Estimation took 70% less time. And when someone asked for “one small change”, it really was one change.",
        ],
      },
    ],
  },
  "/projects/educational-erp/": {
    lede: "Say you’re one mark short of passing. Suddenly, you’re very interested in how I wrote the grading engine.",
    sections: [
      {
        id: "how",
        title: "Before you sit the exam",
        paragraphs: [
          "I built the student records system around course enrolments in MongoDB. It assigns roll numbers and feeds the details into LaTeX templates for hall tickets. I reused that record for marksheets, bonafide certificates and leaving certificates.",
        ],
      },
      {
        id: "results",
        title: "About that one mark",
        paragraphs: [
          "Different courses use different grading patterns. My Python engine applies the relevant rules, including when a student qualifies for grace marks, before it calculates the result.",
          "The department gets a performance report for the whole class. I suspect you’ll go straight to one row.",
        ],
      },
      {
        id: "fees",
        title: "At the fees counter",
        paragraphs: [
          "I also built the fee register and scholarship tracking. A payment produces a receipt for the student and an entry in the daily register. Accounts can break the day’s collections down by account head.",
        ],
      },
    ],
  },
  "/projects/bellow-connector/": {
    lede: "The operator knows which simulation to run. How much of the CAD package should they have to learn first?",
    sections: [
      {
        id: "how",
        title: "What the operator sees",
        paragraphs: [
          "I built a form that changes as the operator fills it in. An earlier answer determines which inputs the simulation needs next. A WebView puts those controls inside the desktop interface.",
        ],
      },
      {
        id: "handoff",
        title: "Where the click goes",
        paragraphs: [
          "The form sends an HTTP request to FastAPI. I wrote the Python layer that translates the fields into the format the engineering software expects and passes them through a Windows pipe to the running application.",
          "I logged each handoff so a developer could trace a failed request from the form to the desktop process. The operator, with any luck, never has to learn what a Windows pipe is.",
        ],
      },
    ],
  },
  "/projects/pdf-to-dxf/": {
    lede: "A PDF lets you see the line. The person working in CAD would quite like to move it.",
    sections: [
      {
        id: "how",
        title: "What comes back?",
        paragraphs: [
          "I wrote a Python wrapper around CloudConvert. The calling app hands it a PDF. The wrapper checks the input, submits a conversion job and waits for the DXF drawing to come back.",
          "The API runs jobs asynchronously, so accepting the upload tells me very little about the output. I check the returned file separately and report failures to the calling app.",
        ],
      },
      {
        id: "sandbox",
        title: "Who pays for the test run?",
        paragraphs: [
          "I kept authentication and rate limiting inside the wrapper. A configuration switch sends development jobs to the sandbox and real drawings to the live service.",
          "I can make the same mistake fifty times in development. It doesn’t have to appear fifty times on an invoice.",
        ],
      },
    ],
  },
  "/projects/optiflow/": {
    lede: "A patient calls to move an appointment. They remember it’s on Thursday. The clinic has quite a few of those.",
    sections: [
      {
        id: "how",
        title: "Find the right record",
        paragraphs: [
          "I built OptiFlow so clinic staff could look up a patient, manage appointments and check stock from a phone or a desktop. I tuned the MongoDB queries behind patient search and exposed them through FastAPI.",
          "A name alone shouldn’t open a patient file. The API checks the signed-in user’s role before granting access.",
        ],
      },
      {
        id: "devices",
        title: "From the desk to a phone",
        paragraphs: [
          "I used Flutter for the desktop, web and mobile clients. GetX keeps track of the selected patient and the state of the screen. The API handles the records they all share.",
          "That split lets me change how a search result fits on a phone without rewriting the rules for who can see it.",
        ],
      },
    ],
  },
  "/projects/gas-weight-tracker/": {
    lede: "A surprisingly popular unit of measurement for cooking gas is “should last till Sunday”.",
    sections: [
      {
        id: "how",
        title: "A reading you can keep",
        paragraphs: [
          "I built the first version for iOS in Flutter. The app uses Bluetooth Low Energy to talk to the weighing device and MQTT to receive published measurements. SQLite keeps a local history on the phone.",
          "That history matters when the device goes quiet. You can still look up the last reading. A missing reading and an empty cylinder are two very different things.",
        ],
      },
      {
        id: "updates",
        title: "After an app update",
        paragraphs: [
          "I shared the Dart code across iOS, Android and macOS, with separate build settings and native tests for iOS. I also wrote migrations so an update could carry existing records forward.",
          "The project had 80 automated tests, including checks in Apple’s XCTest framework.",
        ],
      },
    ],
  },
};
