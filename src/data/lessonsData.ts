import type { CompetencyId } from '../types/app';

export interface WarmupItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  feedbackCorrect: string;
  feedbackWrong: string;
}

export interface ExtraConceptPage {
  pageTitle: string;
  heading: string;
  intro: string;
  cards: { title: string; detail: string; badge?: string }[];
  tip: string;
}

export interface LessonModule {
  id: string;
  number: string;
  shortTab: string;
  title: string;
  competencyLabel: string;
  competencyId: CompetencyId;
  summary: string;
  card1Concept: {
    heading: string;
    definition: string;
    keyPoints: string[];
    notationCallouts: { symbol: string; meaning: string }[];
  };
  card2TruthTable: {
    heading: string;
    takeaway: string;
    headers: string[];
    rows: string[][];
    commonTrap: string;
  };
  card3WorkedExample: {
    heading: string;
    scenario: string;
    statements: { label: string; text: string; truth: 'T' | 'F' | 'N/A' }[];
    steps: string[];
    conclusion: string;
  };
  extraConceptPages?: ExtraConceptPage[];
  warmupSets: WarmupItem[][];
}

export const LESSON_MODULES: LessonModule[] = [
  {
    id: 'module_1',
    number: 'Module 01',
    shortTab: 'Propositions',
    title: 'Propositions & Practical Truth Values',
    competencyLabel: 'Identify logical propositions & determine truth values',
    competencyId: 'propositions',
    summary:
      'Distinguish **declarative propositions** from questions, commands, and exclamations, and assign ==True (T)== or ==False (F)== truth values in everyday situations.',
    card1Concept: {
      heading: 'What Counts as a Logical Proposition?',
      definition:
        'A ==logical proposition== is a **declarative sentence** that is either definitely ==True (T)== or definitely ==False (F)== — **never both** and **never neither**.',
      keyPoints: [
        '**Declarative claims** make a testable statement about facts (like *"The school library opens at 7:30 AM"*), even if we have to check a schedule to verify **T** or **F**.',
        '**Questions** (*"What time does the bus arrive?"*), **commands/requests** (*"Close the window now!"*), and **exclamations** (*"What a hot afternoon!"*) are ==Non-Propositions== because they cannot be True or False.',
        '**Open sentences** with unspecified pronouns or variables (*"He forgot his umbrella"* or *"x + 4 = 10"*) have **no definite truth value** until the subject or number is specified.',
      ],
      notationCallouts: [
        { symbol: 'p, q, r', meaning: 'Lowercase letters representing **atomic propositions**' },
        { symbol: 'T / F', meaning: 'Definite truth values: ==True== or ==False==' },
      ],
    },
    card2TruthTable: {
      heading: 'Proposition vs. Non-Proposition Reference',
      takeaway: 'Only **declarative claims** with a definite ==T== or ==F== status count as propositions.',
      headers: ['Sentence Type', 'Everyday Example', 'Proposition?', 'Truth Value'],
      rows: [
        ['Declarative (**True Fact**)', 'A standard week has 7 days.', 'Yes (p)', 'True (T)'],
        ['Declarative (**False Claim**)', 'Every month of the year has 31 days.', 'Yes (q)', 'False (F)'],
        ['Question (**Interrogative**)', 'Did the morning jeepney already pass?', 'No', 'None'],
        ['Command (**Imperative**)', 'Please wash your lunchbox before leaving.', 'No', 'None'],
        ['Exclamation', 'What an awesome basketball shot!', 'No', 'None'],
      ],
      commonTrap:
        '**Common Trap:** A ==false declarative statement== is STILL a proposition! **"False"** is a valid truth value; only sentences with **no truth value at all** are non-propositions.',
    },
    card3WorkedExample: {
      heading: 'Everyday Worked Example: Morning Commute Check',
      scenario:
        'At 6:45 AM, Bea checks the weather and school schedule before leaving home while her younger brother talks over breakfast.',
      statements: [
        { label: 'Brother', text: '"Pack your raincoat right now!"', truth: 'N/A' },
        { label: 'Brother', text: '"Where did I leave my PE shirt?"', truth: 'N/A' },
        { label: 'p', text: '"It is raining outside at 6:45 AM." (Drizzle on the roof)', truth: 'T' },
        { label: 'q', text: '"Saturday is a regular Monday–Friday school day."', truth: 'F' },
      ],
      steps: [
        '**Filter out non-propositions:** The command (*"Pack your raincoat"*) and question (*"Where did I leave..."*) are ==Non-Propositions==.',
        '**Verify proposition p:** Checking outside confirms rain at 6:45 AM, so **p = True (T)**.',
        '**Verify proposition q:** Saturday is a weekend, so the claim is **declarative yet false** — **q = False (F)**.',
      ],
      conclusion:
        'Both **p** and **q** are valid ==logical propositions== because each has one definite truth value (**T** or **F**).',
    },
    warmupSets: [
      [
        {
          id: 'm1_s1_q1',
          prompt: 'Which everyday sentence is a valid **logical proposition**?',
          options: [
            'Did you remember to bring an umbrella today?',
            'Cebu City is located in the Central Visayas region.',
            'Please turn off the electric fan before sleeping.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! It is a **declarative sentence** with a definite ==True== truth value.',
          feedbackWrong:
            'Not quite. Questions and polite requests are **non-propositions** because they cannot be True or False.',
        },
        {
          id: 'm1_s1_q2',
          prompt:
            'The statement *"Bicycles have three wheels"* is factually false. Is it still a **proposition**?',
          options: [
            'No — only true facts count as logical propositions.',
            'Yes — a false declarative claim is still a proposition with truth value F.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! Propositions only need a **definite truth value** (either ==True== or ==False==).',
          feedbackWrong:
            'Watch out for that trap: **false declarative statements** are still propositions (their truth value is simply ==False==).',
        },
        {
          id: 'm1_s1_q3',
          prompt: 'Classify the sentence: **"Sweep the kitchen floor before dinner!"**',
          options: [
            'Simple Proposition (False)',
            'Compound Proposition',
            'Non-Proposition (Command / Imperative)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! Commands give orders rather than stating a **True or False** fact.',
          feedbackWrong:
            'Look at the sentence mood: giving an instruction is an ==imperative command==, so it has no truth value.',
        },
      ],
      [
        {
          id: 'm1_s2_q1',
          prompt: 'Which household note is a **Non-Proposition**?',
          options: [
            'Don’t forget to lock the front gate tonight!',
            'A standard dozen contains 12 items.',
            'Water freezes at 0 degrees Celsius at sea level.',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Spot on! An ==imperative reminder== cannot be labeled True or False.',
          feedbackWrong:
            'Look for the sentence giving a **command/reminder** instead of stating a verifiable claim.',
        },
        {
          id: 'm1_s2_q2',
          prompt: 'How should we classify: **"Every prime number greater than 2 is odd"**?',
          options: [
            'Logical Proposition with truth value False (F)',
            'Non-Proposition because it is about math',
            'Logical Proposition with truth value True (T)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! Since 2 is the only even prime, every prime above 2 is odd (==True==).',
          feedbackWrong:
            'Because 2 is the only even prime, this is a **true declarative proposition**.',
        },
        {
          id: 'm1_s2_q3',
          prompt: 'Classify the remark: **"Will the grocery store stay open past 9 PM?"**',
          options: [
            'Simple Proposition (True)',
            'Non-Proposition (Question / Interrogative)',
            'Compound Proposition',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! **Questions** ask for information and carry neither ==True== nor ==False==.',
          feedbackWrong:
            'Interrogative sentences ask rather than assert, so they are **Non-Propositions**.',
        },
      ],
      [
        {
          id: 'm1_s3_q1',
          prompt: 'Why is **"She won first place in the race"** NOT a standalone proposition without context?',
          options: [
            'The pronoun "She" is unspecified, so we cannot verify a definite True or False value.',
            'Because races cannot be represented in logic.',
            'Because it is written in the past tense.',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! **Open sentences** with unanchored pronouns lack a definite truth value until the person is named.',
          feedbackWrong:
            'An unspecified pronoun leaves the subject open, preventing a definite **True or False** assignment.',
        },
        {
          id: 'm1_s3_q2',
          prompt: 'Which sentence is a **Logical Proposition** whose truth value is ==False (F)==?',
          options: [
            'What a refreshing glass of iced tea!',
            'A square has three interior sides.',
            'Pass me the soy sauce bottle, please.',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! A square has 4 sides, so claiming it has 3 is a declarative sentence that is definitely ==False==.',
          feedbackWrong:
            'Exclamations and requests are non-propositions; a declarative geometry claim stating 3 sides is definitely **False**.',
        },
        {
          id: 'm1_s3_q3',
          prompt: 'Classify the reaction: **"What a delicious plate of pancit!"**',
          options: [
            'Simple Proposition (True)',
            'Biconditional Proposition',
            'Non-Proposition (Exclamation)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! **Exclamations** express feeling rather than asserting a True or False fact.',
          feedbackWrong:
            'Expressive exclamations have **no truth value**, making them Non-Propositions.',
        },
      ],
    ],
  },
  {
    id: 'module_2',
    number: 'Module 02',
    shortTab: 'Connectives',
    title: 'Simple & Compound Propositions (¬, ∧, ∨)',
    competencyLabel: 'Differentiate simple vs. compound & illustrate basic connectives',
    competencyId: 'connectives',
    summary:
      'Separate **simple atomic claims** from **compound statements** joined by ==Negation (¬)==, ==Conjunction (∧)==, and ==Disjunction (∨)==.',
    card1Concept: {
      heading: 'Building Compound Claims from Simple Ideas',
      definition:
        'A **simple (atomic) proposition** expresses one single statement with no logical connectives. A ==compound proposition== joins or modifies propositions using **logical operators**.',
      keyPoints: [
        '==Negation (¬p or ~p)==: Reverses the truth value of **p** (*"not p"*, *"it is not the case that p"*). You can also write negation with a tilde (**~p** or **~q**).',
        '==Conjunction (p ∧ q)==: Joins two claims with **"and"**, **"but"**, or **"yet"**. True **ONLY** when ==both p and q are True==.',
        '==Disjunction (p ∨ q)==: Joins two claims with **"or"** (inclusive OR). False **ONLY** when ==both p and q are False==.',
      ],
      notationCallouts: [
        { symbol: '¬p / ~p', meaning: '**Negation** (NOT p — also written **~q** for NOT q)' },
        { symbol: 'p ∧ q', meaning: '**Conjunction** (p AND q)' },
        { symbol: 'p ∨ q', meaning: '**Disjunction** (p OR q)' },
      ],
    },
    card2TruthTable: {
      heading: 'Truth Table for ¬, ∧, and ∨',
      takeaway: '**Conjunction (∧)** requires ==BOTH True==; **Disjunction (∨)** only needs ==AT LEAST ONE True==.',
      headers: ['p', 'q', '¬p', 'p ∧ q', 'p ∨ q'],
      rows: [
        ['T', 'T', 'F', 'T', 'T'],
        ['T', 'F', 'F', 'F', 'T'],
        ['F', 'T', 'T', 'F', 'T'],
        ['F', 'F', 'T', 'F', 'F'],
      ],
      commonTrap:
        '**Common Trap:** In everyday English, **"but"** (*"It is sunny, but the wind is cold"*) translates to ==Conjunction (∧)==, NOT negation!',
    },
    card3WorkedExample: {
      heading: 'Everyday Worked Example: Weekend Study & Chores',
      scenario:
        'On Saturday afternoon, Marco checks whether he finished his math homework and cleaned his bedroom before going to basketball practice.',
      statements: [
        { label: 'p', text: '"Marco finished his math homework." (Completed)', truth: 'T' },
        { label: 'q', text: '"Marco cleaned his bedroom." (Still messy)', truth: 'F' },
        { label: 'p ∧ q', text: '"Marco finished math homework AND cleaned his room."', truth: 'F' },
        { label: 'p ∨ q', text: '"Marco finished math homework OR cleaned his room."', truth: 'T' },
      ],
      steps: [
        '**Assign truth values:** **p = True (T)** and **q = False (F)**.',
        '**Test Conjunction (p ∧ q):** Because **q** is False, **T ∧ F** evaluates to ==False (F)== — he did NOT complete both.',
        '**Test Disjunction (p ∨ q):** Because **p** is True, **T ∨ F** evaluates to ==True (T)== — at least one task is done.',
      ],
      conclusion:
        'Using **∧** vs. **∨** completely changes whether a compound claim holds when **one part is True** and **one part is False**.',
    },
    extraConceptPages: [
      {
        pageTitle: 'Everyday English Translation Guide',
        heading: 'Translating Real Sentences into ∧, ∨, and ¬ / ~',
        intro:
          'Daily speech rarely says "p conjunction q." Watch how everyday conjunction words map cleanly onto logical operators:',
        cards: [
          {
            title: '"and", "but", "yet", "however", "although"',
            badge: 'p ∧ q',
            detail:
              '*"I studied hard, **but** I felt sleepy (**p ∧ q**)."* In formal logic, **but** still requires BOTH halves to be true — it only signals conversational contrast, not negation.',
          },
          {
            title: '"neither p nor q"',
            badge: '~p ∧ ~q',
            detail:
              '*"Neither the jeepney nor the tricycle arrived (**¬p ∧ ¬q**)."* Both options failed, which equals **¬(p ∨ q)** by De Morgan’s Law!',
          },
          {
            title: '"not both p and q" vs. "both not p and not q"',
            badge: '~(p ∧ q)',
            detail:
              'Saying *"I won’t buy **both** fries and soda"* means **¬(p ∧ q)** (buying just one is fine!). Saying *"I won’t buy fries and I won’t buy soda"* means **¬p ∧ ¬q** (buying neither).',
          },
        ],
        tip: '**Quick Check:** Rewrite everyday contrast words like **"yet"** or **"though"** as **"and"** first so you never misread their truth value.',
      },
      {
        pageTitle: 'Arrow Connectives: Conditional (→) & Biconditional (↔)',
        heading: 'Spotting If-Then (→) and If and Only If (↔) Claims',
        intro:
          'Alongside **¬**, **∧**, and **∨**, compound notes often link cause, condition, and mutual dependence using arrow connectives:',
        cards: [
          {
            title: 'Conditional: "If p, then q"',
            badge: 'p → q',
            detail:
              'Single arrow **→** goes one way from hypothesis **p** to conclusion **q**. Saying *"If Marco causes a scene, then AXIOM drags him to the hall"* writes cleanly as **a → b**.',
          },
          {
            title: 'Biconditional: "p if and only if q"',
            badge: 'p ↔ q',
            detail:
              'Double arrow **↔** means both sides depend on each other simultaneously. Saying *"The list appears if and only if someone activates the display"* writes as **x ↔ y**.',
          },
          {
            title: 'Watch the Arrow Direction!',
            badge: '→ vs. ↔',
            detail:
              '**p → q** is one-directional (*"if... then"*), whereas **p ↔ q** has two arrowheads because **both directions** must rise or fall together.',
          },
        ],
        tip: '**Tribunal Tip:** Look for exact trigger phrases — **"not"** (**¬**), **"and / but / yet"** (**∧**), **"either... or"** (**∨**), **"if... then"** (**→**), and **"if and only if"** (**↔**).',
      },
    ],
    warmupSets: [
      [
        {
          id: 'm2_s1_q1',
          prompt: 'If **p** = *"The store is open"* is **False**, what is the truth value of **¬p**?',
          options: [
            'False (F)',
            'True (T)',
            'Cannot be determined',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! ==Negating== a False proposition flips it to **True**.',
          feedbackWrong:
            'Remember: **negation (¬)** always reverses the truth value — if p is False, ¬p is ==True==.',
        },
        {
          id: 'm2_s1_q2',
          prompt: 'Given **p = True** and **q = False**, what is the truth value of **p ∧ q**?',
          options: [
            'False (F)',
            'True (T)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Even one False part makes the entire ==AND conjunction== **False**.',
          feedbackWrong:
            'Careful: **p ∧ q** is only True when ==BOTH== p and q are True.',
        },
        {
          id: 'm2_s1_q3',
          prompt: 'When is the inclusive disjunction **p ∨ q** equal to **False**?',
          options: [
            'Whenever either p or q is False',
            'Only when p is True and q is False',
            'Only when both p and q are False',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Spot on! **p ∨ q** only fails when ==both parts are False==.',
          feedbackWrong:
            'Check the **∨** column: as long as at least one part is True, **p ∨ q** stays True.',
        },
      ],
      [
        {
          id: 'm2_s2_q1',
          prompt:
            'Let **p** = *"I brought a jacket"* and **q** = *"I brought an umbrella."* Symbolize: **"I brought a jacket, but I did not bring an umbrella."**',
          options: [
            'p ∨ ¬q',
            'p ∧ ¬q',
            '¬p ∧ q',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! **"But"** translates to conjunction (**∧**) and **"did not"** negates q (**¬q**), giving ==p ∧ ¬q==.',
          feedbackWrong:
            'Remember: **"but"** works just like **"and" (∧)** in logic, paired with **¬q** for *"did not bring an umbrella"*.',
        },
        {
          id: 'm2_s2_q2',
          prompt: 'Evaluate **¬p ∨ q** when **p = True** and **q = False**.',
          options: [
            'False (F)',
            'True (T)',
            'Non-Proposition',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Since **p = True**, **¬p = False**. With **q = False**, **F ∨ F = False**.',
          feedbackWrong:
            'Step by step: **¬(True)** becomes **False**, so **¬p ∨ q** becomes **F ∨ F**, which is ==False==.',
        },
        {
          id: 'm2_s2_q3',
          prompt: 'Which everyday statement is a **SIMPLE (atomic)** proposition?',
          options: [
            'The toast popped up and the kettle boiled.',
            'Ken did not finish his iced coffee.',
            'The school canteen serves hot soup every Tuesday.',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! It states one single affirmative claim with **no logical connectives**.',
          feedbackWrong:
            'Watch for connective words like **"and"** or **"not"** — an atomic proposition has none.',
        },
      ],
      [
        {
          id: 'm2_s3_q1',
          prompt: 'Evaluate **¬(p ∧ q)** when **p = True** and **q = False**.',
          options: [
            'False (F)',
            'True (T)',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! Inside parentheses, **T ∧ F = False**, and negating False gives ==True==.',
          feedbackWrong:
            'Work inside parentheses first: **p ∧ q** is **False**, so **¬(False)** flips to ==True==.',
        },
        {
          id: 'm2_s3_q2',
          prompt: 'Given **p = False** and **q = False**, what is **(¬p) ∧ (¬q)**?',
          options: [
            'True (T)',
            'False (F)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Both **¬p** and **¬q** flip to True, so **T ∧ T = True**.',
          feedbackWrong:
            'Evaluate each negation first: **¬F = T** for both parts, and **T ∧ T** evaluates to ==True==.',
        },
        {
          id: 'm2_s3_q3',
          prompt: 'If **p ∧ q** evaluates to **True**, what MUST be true about **p** and **q**?',
          options: [
            'At least one of p or q is True, while the other can be False.',
            'Both p and q must be False.',
            'Both p and q must be True.',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Spot on! There is only one True row for **∧**: ==both components True==.',
          feedbackWrong:
            'An **AND** statement can only be True if **every part** inside it is True.',
        },
      ],
    ],
  },
  {
    id: 'module_3',
    number: 'Module 03',
    shortTab: 'Conditionals',
    title: 'Conditionals (→) & Biconditionals (↔)',
    competencyLabel: 'Illustrate conditionals & biconditionals and spot truth traps',
    competencyId: 'conditionals',
    summary:
      'Master **"If p, then q"** rules — especially the single ==T → F== false case — and **"p if and only if q"** equivalences.',
    card1Concept: {
      heading: 'Implications & Mutual Conditions',
      definition:
        'A ==conditional (p → q)== promises that whenever hypothesis **p** happens, conclusion **q** must follow. A ==biconditional (p ↔ q)== states that **p** and **q** always share the **exact same truth value**.',
      keyPoints: [
        'In **p → q** (*"If p, then q"*), **p** is the **hypothesis** (antecedent) and **q** is the **conclusion** (consequent).',
        'A conditional **p → q** is **ONLY False** in one case: ==T → F== (hypothesis holds, promise breaks). Whenever **p is False**, **p → q** is automatically **True**!',
        'Do not confuse **p → q** with its **converse (q → p)**; swapping the arrow can change the truth value.',
        'A ==biconditional (p ↔ q)== (*"p if and only if q"*) is **True** when both sides are **T** or both are **F**.',
      ],
      notationCallouts: [
        { symbol: 'p → q', meaning: '**Conditional**: If p, then q' },
        { symbol: 'p ↔ q', meaning: '**Biconditional**: p if and only if q' },
      ],
    },
    card2TruthTable: {
      heading: 'Truth Table for → and ↔',
      takeaway: '==T → F== is the ONLY row where **p → q** breaks! Matching values make **p ↔ q** True.',
      headers: ['p', 'q', 'p → q', 'p ↔ q', 'Converse (q → p)'],
      rows: [
        ['T', 'T', 'T', 'T', 'T'],
        ['T', 'F', 'F', 'F', 'T'],
        ['F', 'T', 'T', 'F', 'F'],
        ['F', 'F', 'T', 'T', 'T'],
      ],
      commonTrap:
        '**Common Trap:** Students often assume **F → T** must be False. Think of a promise: *"If it rains (p), I will bring an umbrella (q)."* If it stayed **sunny (p = F)** and you carried an umbrella anyway (**q = T**), you **did NOT break your promise** — so **F → T** is ==True==!',
    },
    card3WorkedExample: {
      heading: 'Everyday Worked Example: Free Delivery Promo',
      scenario:
        'A neighborhood bakery posts a sign: **"If you spend at least ₱300 (p), then you get free delivery (q)."** Let us check if the bakery kept its promise to Ana.',
      statements: [
        { label: 'p', text: '"Ana spent ₱350 on pastries." (Meets the ₱300 rule)', truth: 'T' },
        { label: 'q', text: '"Ana got free delivery." (Receipt charged ₱45 fee)', truth: 'F' },
        { label: 'p → q', text: '"If Ana spends at least ₱300, then she gets free delivery."', truth: 'F' },
      ],
      steps: [
        '**Identify p and q:** Hypothesis **p** = spent at least ₱300 (**True**); Conclusion **q** = got free delivery (**False**).',
        '**Evaluate p → q:** Substituting **T → F** gives ==False (F)== because the bakery’s promise was broken.',
        '**Compare with F → T:** If Ana only spent **₱150 (p = F)** yet got free delivery anyway (**q = T**), the sign’s rule was **not broken** (**True**).',
      ],
      conclusion:
        'An **if–then promise** only fails in the ==T → F== case when the condition is met yet the promised outcome fails.',
    },
    extraConceptPages: [
      {
        pageTitle: 'Converse, Inverse & Contrapositive',
        heading: 'Comparing the Four Related Conditionals',
        intro:
          'Given **"If it is raining (p), then the roof is wet (q)"** (**p → q**), changing the order or adding negation creates three distinct variants:',
        cards: [
          {
            title: 'Original & Contrapositive (ALWAYS Equivalent!)',
            badge: 'p → q ≡ ¬q → ¬p',
            detail:
              '**Original (p → q):** *"If it is raining, the roof is wet."* **Contrapositive (¬q → ¬p):** *"If the roof is NOT wet, then it is NOT raining."* Both share the ==exact same truth value== in every row!',
          },
          {
            title: 'Converse (Swaps Hypothesis & Conclusion)',
            badge: 'q → p',
            detail:
              '*"If the roof is wet, then it is raining."* **Warning:** NOT guaranteed to match **p → q**! Someone might have hosed down the roof (**q = T, p = F**).',
          },
          {
            title: 'Inverse (Negates Both Sides)',
            badge: '¬p → ¬q',
            detail:
              '*"If it is NOT raining, then the roof is NOT wet."* Always logically equivalent to the **Converse**, NOT the original!',
          },
        ],
        tip: '**Memory Shortcut:** Swapping AND negating together (**Contrapositive**) preserves truth; doing only one (**Converse** or **Inverse**) changes the meaning!',
      },
      {
        pageTitle: 'Hidden English Conditionals',
        heading: '"Only If", "Unless", Sufficient & Necessary Conditions',
        intro:
          'Everyday rules often disguise **p → q** without using the exact words "if ... then." Learn the exact direction of each arrow:',
        cards: [
          {
            title: '"p only if q" Translates to p → q',
            badge: 'p → q',
            detail:
              '*"You can board the train (**p**) **only if** you hold a ticket (**q**)."* Boarding proves you had a ticket (**p → q**), NOT the reverse — holding a ticket doesn’t force you onto the train!',
          },
          {
            title: '"q unless ¬p" / "Unless p, q"',
            badge: '¬p → q',
            detail:
              '*"We walk home (**q**) **unless** the bus arrives (**p**)."* Translates cleanly as **If the bus does NOT arrive (¬p), then we walk home (q)** (`¬p → q`).',
          },
          {
            title: 'Sufficient (Left) vs. Necessary (Right)',
            badge: 'Sufficient → Necessary',
            detail:
              'In **p → q**, **p** is ==sufficient== (having ₱500 is enough to buy a ₱120 snack), while **q** is ==necessary== (having money is required).',
          },
        ],
        tip: '**Direction Rule:** Put whatever MUST happen on the right side of the arrow (`→`), and whatever guarantees it on the left side.',
      },
    ],
    warmupSets: [
      [
        {
          id: 'm3_s1_q1',
          prompt: 'Under which truth assignment is the conditional **p → q** equal to **False**?',
          options: [
            'When p is False and q is True (F → T)',
            'When p is True and q is False (T → F)',
            'When both p and q are False (F → F)',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! ==T → F== is the single row where an implication fails.',
          feedbackWrong:
            'Remember: an if–then promise only breaks when the **"if"** condition holds (**T**) yet the promised outcome fails (**F**).',
        },
        {
          id: 'm3_s1_q2',
          prompt: 'If **p = False** and **q = True**, what is the truth value of **p → q**?',
          options: [
            'True (T)',
            'False (F)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Exact! Whenever hypothesis **p is False**, **p → q** is ==True==.',
          feedbackWrong:
            'Careful — that is the **F → T trap**. A false hypothesis never breaks an if–then promise, so **p → q** is ==True==.',
        },
        {
          id: 'm3_s1_q3',
          prompt: 'Given **p = True** and **q = False**, evaluate the biconditional **p ↔ q**.',
          options: [
            'True (T) — at least one side is True',
            'Cannot be evaluated without r',
            'False (F) — their truth values do not match',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! A **biconditional** requires **p** and **q** to share identical truth values.',
          feedbackWrong:
            'Check the **↔** rule: **p ↔ q** is ==False== whenever one side is True and the other is False.',
        },
      ],
      [
        {
          id: 'm3_s2_q1',
          prompt: 'Which formula is the **CONVERSE** of the conditional statement **p → q**?',
          options: [
            '¬p → ¬q',
            'q → p',
            '¬q → ¬p',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! Swapping hypothesis and conclusion produces the **converse** ==q → p==.',
          feedbackWrong:
            'The **converse** swaps the two sides: **p → q** becomes **q → p**.',
        },
        {
          id: 'm3_s2_q2',
          prompt: 'Evaluate **p ↔ q** when BOTH **p = False** and **q = False**.',
          options: [
            'True (T)',
            'False (F)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Exact! Because both **p** and **q** match (**False**), **p ↔ q** is ==True==.',
          feedbackWrong:
            'A **biconditional** is True whenever p and q have the **same** truth value — even when both are False.',
        },
        {
          id: 'm3_s2_q3',
          prompt:
            'Rule: *"If you finish your chores (**p**), you may play video games (**q**)."* Suppose Carlo did NOT finish chores (**p = F**), yet played games (**q = T**). What is **p → q**?',
          options: [
            'False (F)',
            'Undetermined',
            'True (T)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! Because **p = False**, the conditional **F → T** stays ==True==.',
          feedbackWrong:
            'Check the **F → T** row: **p → q** only breaks on **T → F**, so **F → T** is ==True==.',
        },
      ],
      [
        {
          id: 'm3_s3_q1',
          prompt: 'Which statement is the **CONTRAPOSITIVE** of **p → q** (always sharing its truth table)?',
          options: [
            'q → p',
            '¬q → ¬p',
            '¬p → q',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Spot on! Negating both parts and flipping the arrow gives ==¬q → ¬p==.',
          feedbackWrong:
            'To form the **contrapositive** of **p → q**, negate both terms and swap: **¬q → ¬p**.',
        },
        {
          id: 'm3_s3_q2',
          prompt: 'Evaluate **(p → q) ∧ (q → p)** when **p = True** and **q = False**.',
          options: [
            'False (F)',
            'True (T)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! **p → q** is **T → F = False**, so **F ∧ T = False**. Notice this matches **p ↔ q**!',
          feedbackWrong:
            'Since **T → F** is False, the conjunction (**F ∧ T**) evaluates to ==False==.',
        },
        {
          id: 'm3_s3_q3',
          prompt: 'Under which assignment does **¬p → q** evaluate to **False**?',
          options: [
            'p = True and q = False',
            'p = True and q = True',
            'p = False and q = False',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Sharp deduction! **¬p → q** is False only when hypothesis **¬p = True** (so **p = F**) and **q = False**.',
          feedbackWrong:
            'Set hypothesis **¬p = True** (meaning **p = False**) and conclusion **q = False** to trigger ==T → F==.',
        },
      ],
    ],
  },
  {
    id: 'module_4',
    number: 'Module 04',
    shortTab: 'Tautologies',
    title: 'Tautologies & Contradictions',
    competencyLabel: 'Illustrate tautologies and contradictions in practical situations',
    competencyId: 'tautologies',
    summary:
      'Classify compound statements that are **always True** (==Tautologies==), **always False** (==Contradictions==), or **mixed** (==Contingencies==).',
    card1Concept: {
      heading: 'Truth Across Every Possible Situation',
      definition:
        'A ==tautology== is a compound proposition that is **True in EVERY row** of its truth table. A ==contradiction== is **False in EVERY row**. A ==contingency== has **at least one True and one False** row.',
      keyPoints: [
        '**Law of Excluded Middle (p ∨ ¬p)**: Always True whether **p** is T or F — for example, *"Either it rains today, or it does not rain today."* That is a ==Tautology==.',
        '**Self-Contradiction (p ∧ ¬p)**: Always False because a claim and its exact opposite cannot both be True simultaneously — a ==Contradiction==.',
        'If a statement has **even one False row**, it is NOT a tautology; it is a **Contingency**.',
      ],
      notationCallouts: [
        { symbol: 'p ∨ ¬p', meaning: '==Tautology== (Always True)' },
        { symbol: 'p ∧ ¬p', meaning: '==Contradiction== (Always False)' },
      ],
    },
    card2TruthTable: {
      heading: 'Tautology vs. Contradiction vs. Contingency',
      takeaway: 'Check **ALL truth rows** — even one exception rules out a tautology or contradiction.',
      headers: ['p', '¬p', 'Tautology (p ∨ ¬p)', 'Contradiction (p ∧ ¬p)', 'Contingency (p ∧ q, q=T)'],
      rows: [
        ['T', 'F', 'T', 'F', 'T'],
        ['F', 'T', 'T', 'F', 'F'],
      ],
      commonTrap:
        '**Common Trap:** Saying *"Either I pass math or I pass science (p ∨ q)"* is a tautology. Careful! If **both p and q are False**, **p ∨ q** is False — making it a ==Contingency==!',
    },
    card3WorkedExample: {
      heading: 'Everyday Worked Example: Checking a Weekend Claim',
      scenario:
        'Compare two statements Carlo makes about tomorrow’s weather and his umbrella plan.',
      statements: [
        { label: 'Claim A', text: '"Tomorrow it will rain OR tomorrow it will not rain." (p ∨ ¬p)', truth: 'T' },
        { label: 'Claim B', text: '"Tomorrow it will rain AND tomorrow it will not rain." (p ∧ ¬p)', truth: 'F' },
        { label: 'Claim C', text: '"Tomorrow it will rain AND I will take a nap." (p ∧ q)', truth: 'N/A' },
      ],
      steps: [
        '**Test Claim A (p ∨ ¬p):** If it rains (**p = T**), **T ∨ F = T**. If it stays dry (**p = F**), **F ∨ T = T**. Every row is True → ==Tautology==.',
        '**Test Claim B (p ∧ ¬p):** Whether **p** is T or F, one side is always False, so **p ∧ ¬p** is always False → ==Contradiction==.',
        '**Test Claim C (p ∧ q):** True only if both happen, False otherwise → ==Contingency==.',
      ],
      conclusion:
        'Checking every row of the truth table cleanly separates **universal truths**, **impossible contradictions**, and **everyday contingencies**.',
    },
    extraConceptPages: [
      {
        pageTitle: 'Proving Logical Equivalence',
        heading: 'How Tautologies Prove Two Statements Mean the Same Thing',
        intro:
          'Two propositions **A** and **B** are ==logically equivalent (A ≡ B)== whenever linking them with **A ↔ B** produces a **Tautology** (all True rows):',
        cards: [
          {
            title: 'De Morgan’s Equivalences',
            badge: '¬(p ∧ q) ≡ ¬p ∨ ¬q',
            detail:
              'Saying *"I don’t have both coffee and milk"* matches *"Either I lack coffee OR I lack milk."* Every row of **¬(p ∧ q) ↔ (¬p ∨ ¬q)** is **True**.',
          },
          {
            title: 'Switch Rule (Conditional to Disjunction)',
            badge: 'p → q ≡ ¬p ∨ q',
            detail:
              '*"If you clean your desk (p), you get snacks (q)"* behaves identically row-for-row to *"Either you don’t clean your desk (¬p), OR you get snacks (q)."*',
          },
          {
            title: 'Spotting Hidden Contradictions',
            badge: 'Contradiction Hunt',
            detail:
              'If a witness claims **"(p ∧ q) ∧ ¬q"**, notice **q** and **¬q** can never both hold. Checking for opposing pairs exposes impossible stories fast!',
          },
        ],
        tip: '**Test Trick:** Whenever an equivalence holds on all 4 truth-table rows `(T,T), (T,F), (F,T), (F,F)`, its biconditional is a ==Tautology==.',
      },
    ],
    warmupSets: [
      [
        {
          id: 'm4_s1_q1',
          prompt:
            'Classify: **"Either the school bus arrives before 7:00 AM, or it does not arrive before 7:00 AM"** (**p ∨ ¬p**).',
          options: [
            'Contradiction (Always False)',
            'Tautology (Always True)',
            'Contingency (Depends on traffic)',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! Regardless of whether **p** is True or False, **p ∨ ¬p** is always ==True==.',
          feedbackWrong:
            'Test both cases: **T ∨ F = T** and **F ∨ T = T**. Every row is True, so it is a ==Tautology==.',
        },
        {
          id: 'm4_s1_q2',
          prompt: 'Which symbolic formula is guaranteed to be a **Contradiction**?',
          options: [
            'p ∧ ¬p',
            'p → ¬p',
            'p ∨ q',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! A proposition and its own negation can **never both be True**.',
          feedbackWrong:
            'Test the rows: **p → ¬p** is True when p is False, and **p ∨ q** can be True. Only ==p ∧ ¬p== is always False.',
        },
        {
          id: 'm4_s1_q3',
          prompt:
            'Why is *"I will drink coffee OR I will eat toast"* (**p ∨ q**) NOT a tautology?',
          options: [
            'Because p ∨ q is always False.',
            'Because disjunctions can never be True.',
            'Because when both p and q are False, p ∨ q evaluates to False (Contingency).',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Spot on! One False row (**F ∨ F = F**) proves it is a ==Contingency==, not a tautology.',
          feedbackWrong:
            'A **tautology** must be True in EVERY row. If you skip both coffee and toast (**F, F**), **p ∨ q** is False.',
        },
      ],
      [
        {
          id: 'm4_s2_q1',
          prompt: 'Classify the identity implication: **p → p**.',
          options: [
            'Tautology (Always True)',
            'Contradiction (Always False)',
            'Contingency',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Both **T → T** and **F → F** evaluate to True, so **p → p** is a ==Tautology==.',
          feedbackWrong:
            'Check both rows for **p**: **T → T = T** and **F → F = T**, making **p → p** always True.',
        },
        {
          id: 'm4_s2_q2',
          prompt: 'Classify the compound formula: **(p ∧ q) ∧ ¬p**.',
          options: [
            'Tautology (Always True)',
            'Contradiction (Always False)',
            'Contingency (Depends on q)',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! Requiring both **p** and **¬p** inside an AND makes every truth-table row ==False==.',
          feedbackWrong:
            'Try **p = T** (makes **¬p = F**) and **p = F** (makes **p ∧ q = F**). Either way, the whole statement is ==False==.',
        },
        {
          id: 'm4_s2_q3',
          prompt: 'Classify the formula: **p → ¬p**.',
          options: [
            'Tautology (Always True)',
            'Contradiction (Always False)',
            'Contingency (True when p is F, False when p is T)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! When **p = T**, **T → F = False**; when **p = F**, **F → T = True** — a ==Contingency==.',
          feedbackWrong:
            'Test both values of **p**: **p = T** gives False while **p = F** gives True, so it is a **Contingency**.',
        },
      ],
      [
        {
          id: 'm4_s3_q1',
          prompt: 'Classify the formula: **(p → q) ∨ p**.',
          options: [
            'Contradiction (Always False)',
            'Tautology (Always True)',
            'Contingency',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Great reasoning! If **p = T**, `(...) ∨ T = T`; if **p = F**, `(F → q) = T` so `T ∨ F = T`. Always ==True==!',
          feedbackWrong:
            'Test **p = T** (right side is T) and **p = F** (**p → q** becomes T). Every row evaluates to ==True==!',
        },
        {
          id: 'm4_s3_q2',
          prompt: 'Classify the formula: **p ↔ ¬p**.',
          options: [
            'Tautology (Always True)',
            'Contingency',
            'Contradiction (Always False)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! A claim and its opposite never share the same truth value, so **p ↔ ¬p** is always ==False==.',
          feedbackWrong:
            'Check both rows: **T ↔ F = False** and **F ↔ T = False**. It is a ==Contradiction==.',
        },
        {
          id: 'm4_s3_q3',
          prompt: 'How is **p ↔ q** classified across all four truth-table rows?',
          options: [
            'Contingency (True when p and q match, False when they differ)',
            'Tautology (Always True)',
            'Contradiction (Always False)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! With two True rows and two False rows, **p ↔ q** is a ==Contingency==.',
          feedbackWrong:
            '**p ↔ q** is True on **(T, T)** and **(F, F)**, and False on **(T, F)** and **(F, T)**, so it is contingent.',
        },
      ],
    ],
  },
  {
    id: 'module_5',
    number: 'Module 05',
    shortTab: 'Master Review',
    title: 'Master Review & Truth Evaluator',
    competencyLabel: 'Evaluate everyday arguments using all propositional logic rules',
    competencyId: 'mixed',
    summary:
      'Compare every connective side by side, experiment with the live **p / q Truth Evaluator**, and verify your readiness for **Practice Trials**.',
    card1Concept: {
      heading: 'Operator Precedence & Problem-Solving Steps',
      definition:
        'When evaluating multi-step statements, simplify **inside parentheses first**, then apply ==Negation (¬)==, ==Conjunction (∧)==, ==Disjunction (∨)==, ==Conditional (→)==, and ==Biconditional (↔)==.',
      keyPoints: [
        '**Step 1 — Filter Non-Propositions:** Make sure every claim is declarative with a clear **T** or **F**.',
        '**Step 2 — Symbolize Cleanly:** Assign distinct letters (**p, q, r**) to each simple statement.',
        '**Step 3 — Evaluate Inside-Out:** Compute negations and parenthesized groups before outer arrows.',
        '**Step 4 — Spot Traps:** Watch for **T → F = False**, **F → T = True**, and **p ∧ ¬p = Contradiction**.',
      ],
      notationCallouts: [
        { symbol: '¬ > ∧ > ∨ > → > ↔', meaning: 'Standard **operator precedence** order' },
        { symbol: '( ... )', meaning: '**Parentheses** override default precedence' },
      ],
    },
    card2TruthTable: {
      heading: 'Master Truth Table Summary',
      takeaway: 'Use this unified table alongside the interactive **Truth Evaluator**.',
      headers: ['p', 'q', '¬p', 'p ∧ q', 'p ∨ q', 'p → q', 'p ↔ q'],
      rows: [
        ['T', 'T', 'F', 'T', 'T', 'T', 'T'],
        ['T', 'F', 'F', 'F', 'T', 'F', 'F'],
        ['F', 'T', 'T', 'F', 'T', 'T', 'F'],
        ['F', 'F', 'T', 'F', 'F', 'T', 'T'],
      ],
      commonTrap:
        '**Final Exam Tip:** Compare **p → q** and **p ↔ q** on the **(F, T)** row — **p → q** is ==True==, while **p ↔ q** is ==False==!',
    },
    card3WorkedExample: {
      heading: 'Everyday Worked Example: Scholarship Eligibility Check',
      scenario:
        'A student club offers a study grant under a combined rule: **"If your average is 90+ (p) AND you submitted your form (q), then you qualify for the interview (r)."**',
      statements: [
        { label: 'p', text: '"Maya’s math average is 92." (Meets 90+)', truth: 'T' },
        { label: 'q', text: '"Maya submitted her application form on time."', truth: 'T' },
        { label: 'r', text: '"Maya received an interview slot."', truth: 'F' },
      ],
      steps: [
        '**Symbolize the rule:** **(p ∧ q) → r**.',
        '**Evaluate the parentheses first:** **p ∧ q = T ∧ T = True**.',
        '**Evaluate the conditional:** **(True) → False** evaluates to ==False (F)==, showing an administrative mix-up broke the rule!',
      ],
      conclusion:
        'Breaking down everyday rules into **parentheses and operators** reveals exact truth values step by step.',
    },
    extraConceptPages: [
      {
        pageTitle: '3-Variable Precedence Walkthrough',
        heading: 'Evaluating Multi-Operator Statements Without Guessing',
        intro:
          'Suppose a delivery app sets a rule: **¬r → (p ∧ ¬q)** where **p = T** (*item in stock*), **q = F** (*store closed*), and **r = F** (*discount applied*). Follow the strict inside-out hierarchy:',
        cards: [
          {
            title: 'Step 1: Compute Inner Negations (~ / ¬)',
            badge: '¬q = T, ¬r = T',
            detail:
              'Flip individual negated atoms first: since **q = F**, **¬q = True (T)**; since **r = F**, **¬r = True (T)**.',
          },
          {
            title: 'Step 2: Simplify Parentheses (p ∧ ¬q)',
            badge: 'T ∧ T = True',
            detail:
              'Substitute inside `(p ∧ ¬q)`: **True ∧ True** evaluates to ==True (T)==.',
          },
          {
            title: 'Step 3: Resolve Outer Arrow (¬r → Result)',
            badge: 'T → T = True',
            detail:
              'Combine left side **¬r (T)** with right result **(T)**: **T → T** evaluates to ==True (T)==!',
          },
        ],
        tip: '**Exam Checklist:** Always compute **¬** on single letters first, finish every **( ... )** block next, and leave **→** / **↔** for last.',
      },
    ],
    warmupSets: [
      [
        {
          id: 'm5_s1_q1',
          prompt: 'Given **p = False** and **q = True**, compare **p → q** and **p ↔ q**:',
          options: [
            'Both p → q and p ↔ q are False',
            'p → q is True, while p ↔ q is False',
            'Both p → q and p ↔ q are True',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! ==F → T== is **True**, whereas ==F ↔ T== is **False** because the values differ.',
          feedbackWrong:
            'Check row 3 of the Master Truth Table: **(F, T)** gives **True** for → and **False** for ↔.',
        },
        {
          id: 'm5_s1_q2',
          prompt: 'Evaluate **¬(p ∧ q)** when **p = True** and **q = False**:',
          options: [
            'True (T)',
            'False (F)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! First **p ∧ q = T ∧ F = False**; negating False gives ==True==.',
          feedbackWrong:
            'Evaluate inside parentheses first: **p ∧ q** is **False** when q is False, then **¬(False)** flips to ==True==.',
        },
        {
          id: 'm5_s1_q3',
          prompt: 'Which formula is a valid **Tautology**?',
          options: [
            'p ∧ ¬p',
            'p → q',
            '(p ∧ q) → p',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! Whenever **p ∧ q** is True, **p** must also be True — so **(p ∧ q) → p** can never hit T → F.',
          feedbackWrong:
            'Test **(p ∧ q) → p**: the hypothesis **(p ∧ q)** is only True when **p** is already True, so it is always ==True==.',
        },
      ],
      [
        {
          id: 'm5_s2_q1',
          prompt: 'Evaluate **¬p ∨ q** when **p = True** and **q = False**:',
          options: [
            'False (F)',
            'True (T)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Notice **¬p ∨ q** shares the exact same truth table as ==p → q==!',
          feedbackWrong:
            'Substitute carefully: **¬T ∨ F = F ∨ F = False**.',
        },
        {
          id: 'm5_s2_q2',
          prompt: 'By **De Morgan’s Law**, which formula is logically equivalent to **¬(p ∧ q)**?',
          options: [
            '¬p ∧ ¬q',
            '¬p ∨ ¬q',
            'p ∨ ¬q',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Spot on! Negating a conjunction distributes **¬** and flips **∧** into **∨**: ==¬p ∨ ¬q==.',
          feedbackWrong:
            '**De Morgan’s Law** flips **∧** to **∨** when distributing **¬** across parentheses: ==¬(p ∧ q) ≡ ¬p ∨ ¬q==.',
        },
        {
          id: 'm5_s2_q3',
          prompt: 'How is **(p → q) ↔ (¬q → ¬p)** classified across all truth rows?',
          options: [
            'Contradiction',
            'Contingency',
            'Tautology (Always True)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! Every conditional is equivalent to its **contrapositive**, so their **↔** is always ==True==.',
          feedbackWrong:
            'Because **p → q** and its contrapositive **¬q → ¬p** have identical truth tables, their biconditional is a ==Tautology==.',
        },
      ],
      [
        {
          id: 'm5_s3_q1',
          prompt: 'Evaluate **¬p → (p ∧ q)** when **p = False** and **q = True**:',
          options: [
            'True (T)',
            'False (F)',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! Since **p = F**, **¬p = T** and **(p ∧ q) = F**, giving **T → F = False**.',
          feedbackWrong:
            'Evaluate both sides first: **¬p** is **True** while **(F ∧ T)** is **False**, creating ==T → F = False==.',
        },
        {
          id: 'm5_s3_q2',
          prompt: 'Following standard operator precedence without parentheses, how does **¬p ∧ q → r** group?',
          options: [
            '((¬p) ∧ q) → r',
            '¬(p ∧ (q → r))',
            '¬p ∧ (q → r)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Precedence runs **¬** tightest, then **∧**, then **→**.',
          feedbackWrong:
            'Remember the precedence order: **¬** binds first, followed by **∧**, then **∨**, then **→**.',
        },
        {
          id: 'm5_s3_q3',
          prompt: 'Evaluate **(p ∨ q) ∧ ¬(p ∧ q)** (exclusive OR) when **p = True** and **q = True**:',
          options: [
            'True (T)',
            'Cannot be evaluated',
            'False (F)',
          ],
          correctIndex: 2,
          feedbackCorrect:
            'Correct! When both are True, **p ∧ q = T**, so **¬(p ∧ q) = F**, and **T ∧ F = False**.',
          feedbackWrong:
            'Plug in T and T: **(T ∨ T)** is **T**, while **¬(T ∧ T)** is **F**, making the conjunction ==False==.',
        },
      ],
    ],
  },
  {
    id: 'module_6',
    number: 'Module 06',
    shortTab: 'Inference',
    title: 'Rules of Inference & Replacement',
    competencyLabel: 'Prove valid conclusions using rules of inference & replacement',
    competencyId: 'inference',
    summary:
      'Deduce guaranteed conclusions from premises using **Modus Ponens**, **Modus Tollens**, **Syllogisms**, **De Morgan’s Laws**, and **Replacement Equivalences**.',
    card1Concept: {
      heading: 'Rules of Inference vs. Rules of Replacement',
      definition:
        '==Rules of Inference== let you derive a new true conclusion from true premises in **one direction**. ==Rules of Replacement== swap logically equivalent expressions (including **¬p** or **~p** negation) **in either direction** inside any formula.',
      keyPoints: [
        '==Modus Ponens (MP)==: From **p → q** and **p**, validly conclude **q**.',
        '==Modus Tollens (MT)==: From **p → q** and **¬q (or ~q)**, validly conclude **¬p (or ~p)**.',
        '==Disjunctive & Hypothetical Syllogism==: From **p ∨ q** and **~p**, conclude **q** (**DS**); from **p → q** and **q → r**, conclude **p → r** (**HS**).',
        '==Key Replacement Laws==: **De Morgan’s** (`~(p ∧ q) ≡ ~p ∨ ~q`, `~(p ∨ q) ≡ ~p ∧ ~q`), **Double Negation** (`~~p ≡ p`), **Contraposition** (`p → q ≡ ~q → ~p`), and **Implication** (`p → q ≡ ~p ∨ q`).',
      ],
      notationCallouts: [
        { symbol: '∴', meaning: '**Therefore** — introduces the deduced conclusion' },
        { symbol: '≡', meaning: '**Logically Equivalent** (valid Rules of Replacement swap)' },
        { symbol: '~q / ¬q', meaning: 'Both **~q** and **¬q** represent negation' },
      ],
    },
    card2TruthTable: {
      heading: 'Core Inference & Replacement Reference',
      takeaway: 'Never confuse **Modus Ponens / Tollens** with the **Fallacy of Affirming the Consequent**!',
      headers: ['Rule Name', 'Type', 'Given Premises / Form', 'Valid Result'],
      rows: [
        ['**Modus Ponens**', 'Inference', 'p → q,  p', '∴ q'],
        ['**Modus Tollens**', 'Inference', 'p → q,  ~q (¬q)', '∴ ~p (¬p)'],
        ['**Hypothetical Syllogism**', 'Inference', 'p → q,  q → r', '∴ p → r'],
        ['**Disjunctive Syllogism**', 'Inference', 'p ∨ q,  ~p', '∴ q'],
        ['**De Morgan’s Law**', 'Replacement', '~(p ∧ q)  /  ~(p ∨ q)', '~p ∨ ~q  /  ~p ∧ ~q'],
        ['**Contraposition / Double Neg.**', 'Replacement', 'p → q  /  ~~p', '~q → ~p  /  p'],
      ],
      commonTrap:
        '**Common Fallacy:** Given **p → q** and **q**, you CANNOT conclude **p**! Just because the sidewalk is wet (**q**) does not guarantee it rained (**p**) — someone could have watered the plants.',
    },
    card3WorkedExample: {
      heading: 'Everyday Worked Example: Rain & Afternoon Practice',
      scenario:
        'A school coach posts two rules for Friday practice: **"If the field is flooded (p), then practice moves indoors (q)"** and **"If practice moves indoors (q), then we bring rubber shoes (r)."**',
      statements: [
        { label: 'Premise 1', text: 'p → q ("If flooded, practice moves indoors.")', truth: 'T' },
        { label: 'Premise 2', text: 'q → r ("If indoors, bring rubber shoes.")', truth: 'T' },
        { label: 'Premise 3', text: '~r ("Nobody was asked to bring rubber shoes today.")', truth: 'T' },
      ],
      steps: [
        '**Step 1 (Hypothetical Syllogism):** Combine **p → q** and **q → r** to deduce **p → r** (*"If the field is flooded, bring rubber shoes"*).',
        '**Step 2 (Modus Tollens):** Combine **p → r** with **~r** (nobody brings rubber shoes) to deduce ==~p==.',
        '**Step 3 (Conclusion):** Therefore, **the field is NOT flooded (~p)**!',
      ],
      conclusion:
        'Chaining **Rules of Inference** proves **~p** with 100% certainty without checking the field in person.',
    },
    extraConceptPages: [
      {
        pageTitle: 'Rules of Replacement Reference',
        heading: 'Bi-Directional Swaps Inside Logical Formulas',
        intro:
          'Unlike **Rules of Inference** (which apply only to whole lines one way), ==Rules of Replacement== allow you to swap logically equivalent pieces (`A ≡ B`) anywhere inside parentheses:',
        cards: [
          {
            title: 'De Morgan’s Laws (DeM)',
            badge: '~(p ∧ q) ≡ ~p ∨ ~q',
            detail:
              'Distributing `~` (or `¬`) across parentheses reverses the operator: **~(p ∧ q) ≡ ~p ∨ ~q** and **~(p ∨ q) ≡ ~p ∧ ~q**.',
          },
          {
            title: 'Material Implication (Impl) & Contraposition (Trans)',
            badge: 'p → q ≡ ~p ∨ q',
            detail:
              '**Material Implication** rewrites any arrow as OR (`p → q ≡ ~p ∨ q`). **Contraposition** swaps and negates (`p → q ≡ ~q → ~p`).',
          },
          {
            title: 'Double Negation (DN) & Commutation (Comm)',
            badge: '~~p ≡ p',
            detail:
              '**Double Negation** cancels stacked negations (**~~p ≡ p**). **Commutation** lets you reorder **p ∧ q ≡ q ∧ p** and **p ∨ q ≡ q ∨ p** (never reorder `→` without negating!).',
          },
        ],
        tip: '**Key Difference:** **Modus Ponens** needs whole premise lines and cannot run inside parentheses; **Replacement Laws** swap freely in BOTH directions.',
      },
      {
        pageTitle: 'Spotting Formal Fallacies',
        heading: 'Valid Proofs vs. Seductive Logic Traps',
        intro:
          'Before accepting an argument in daily life or a courtroom debate, verify its pattern does not fall into either classic **conditional fallacy**:',
        cards: [
          {
            title: 'Valid: Modus Ponens & Modus Tollens',
            badge: 'ALWAYS VALID',
            detail:
              'Given **"If the oven is hot (p), the bread bakes (q)"**: **p ∴ q** (MP) and **~q ∴ ~p** (MT) are 100% airtight deductions.',
          },
          {
            title: 'Fallacy: Affirming the Consequent (p → q, q ∴ p)',
            badge: 'INVALID TRAP',
            detail:
              'Given **"If it rained (p), the grass is wet (q)"** and **"The grass is wet (q)"**, concluding **"It rained (p)"** is ==INVALID== — a garden hose could wet the grass too!',
          },
          {
            title: 'Fallacy: Denying the Antecedent (p → q, ~p ∴ ~q)',
            badge: 'INVALID TRAP',
            detail:
              'Claiming **"It did NOT rain (~p), therefore the grass is dry (~q)"** is also ==INVALID== for the exact same reason.',
          },
        ],
        tip: '**Courtroom Rule:** From **p → q**, affirming **p** or denying **q** proves something; affirming **q** or denying **p** proves NOTHING!',
      },
    ],
    warmupSets: [
      [
        {
          id: 'm6_s1_q1',
          prompt: 'Given **p → q** and **~q** (not q), which **Rule of Inference** proves **~p**?',
          options: [
            'Modus Ponens',
            'Modus Tollens',
            'Disjunctive Syllogism',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! Denying the consequent (**~q**) forces the hypothesis to fail (**~p**) via ==Modus Tollens==.',
          feedbackWrong:
            'Modus Ponens affirms **p** to get **q**; denying **q** (`~q`) to get `~p` is ==Modus Tollens==.',
        },
        {
          id: 'm6_s1_q2',
          prompt: 'By **De Morgan’s Law** (Rule of Replacement), what replaces **~(p ∨ q)**?',
          options: [
            '~p ∧ ~q',
            '~p ∨ ~q',
            'p ∧ ~q',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Spot on! Negating an OR distributes **~** and flips **∨** to **∧**: ==~p ∧ ~q==.',
          feedbackWrong:
            'Remember: **De Morgan’s Law** flips **∨** into **∧** when distributing negation (`~(p ∨ q) ≡ ~p ∧ ~q`).',
        },
        {
          id: 'm6_s1_q3',
          prompt: 'Given **"Either the bakery is open (p) OR we buy snacks at the kiosk (q)"** and **"The bakery is NOT open (~p)"**, what validly follows?',
          options: [
            'We buy snacks at the kiosk (q) — Disjunctive Syllogism',
            'We do not buy snacks (~q) — Modus Tollens',
            'Nothing follows validly',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Eliminating one side of **p ∨ q** with **~p** proves **q** by ==Disjunctive Syllogism==.',
          feedbackWrong:
            'When **p ∨ q** holds and **p** is ruled out (**~p**), **q** must be true (**Disjunctive Syllogism**).',
        },
      ],
      [
        {
          id: 'm6_s2_q1',
          prompt: 'Which inference chain represents **Hypothetical Syllogism**?',
          options: [
            'From p → q and q → r, conclude p → r',
            'From p → q and q, conclude p',
            'From p ∨ q and p, conclude ~q',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Linking two conditionals **p → q** and **q → r** chains into ==p → r==.',
          feedbackWrong:
            'Hypothetical Syllogism chains two conditionals end-to-end: **(p → q) ∧ (q → r) ∴ (p → r)**.',
        },
        {
          id: 'm6_s2_q2',
          prompt: 'Which **Rule of Replacement** turns **p → q** into **~p ∨ q**?',
          options: [
            'Double Negation',
            'Material Implication',
            'Simplification',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Exact! ==Material Implication== states that **p → q ≡ ~p ∨ q**.',
          feedbackWrong:
            'Rewriting a conditional as a disjunction (**p → q ≡ ~p ∨ q**) is called ==Material Implication==.',
        },
        {
          id: 'm6_s2_q3',
          prompt: 'Spot the fallacy: *"If it rains (p), the street gets wet (q). The street is wet (q). Therefore, it rained (p)."* Is this valid?',
          options: [
            'Valid by Modus Ponens',
            'Invalid — Fallacy of Affirming the Consequent',
            'Valid by Contraposition',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Sharp eye! Knowing **q** is true does NOT prove **p**; that is the ==Fallacy of Affirming the Consequent==.',
          feedbackWrong:
            'Careful! From **p → q** and **q**, **p** could still be false (e.g., a sprinkler wet the street).',
        },
      ],
      [
        {
          id: 'm6_s3_q1',
          prompt: 'By **Double Negation**, what is **~(~q)** (or **¬(¬q)**) equivalent to?',
          options: [
            '~q',
            'q',
            'q ∧ ~q',
          ],
          correctIndex: 1,
          feedbackCorrect:
            'Correct! Negating a negated proposition restores it back to positive: ==~(~q) ≡ q==.',
          feedbackWrong:
            'Two negations cancel out completely: **~(~q)** returns to ==q==.',
        },
        {
          id: 'm6_s3_q2',
          prompt: 'By **Contraposition**, which replacement is logically equivalent to **~p → q**?',
          options: [
            '~q → p',
            'q → ~p',
            'p → ~q',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Exact! Flip both sides and negate each: **~q → ~(~p)**, which simplifies to ==~q → p==.',
          feedbackWrong:
            'Swap and negate both parts, then apply Double Negation to **~(~p)** → ==~q → p==.',
        },
        {
          id: 'm6_s3_q3',
          prompt: 'From the single conjunction premise **"Maya packed her calculator AND her ruler (p ∧ q)"**, what does **Simplification** deduce?',
          options: [
            'Maya packed her calculator (p)',
            'If Maya packed her calculator, she packed a ruler (p → q)',
            'Maya did not pack a ruler (~q)',
          ],
          correctIndex: 0,
          feedbackCorrect:
            'Correct! Whenever **p ∧ q** is true, ==Simplification== lets us extract **p** (or **q**) alone.',
          feedbackWrong:
            '**Simplification** extracts an individual conjunct (**p** or **q**) from a true **AND** statement.',
        },
      ],
    ],
  },
];
