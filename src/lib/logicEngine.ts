import type { CompetencyId, TrialQuestion } from '../types/app';

export type LogicNode =
  | { type: 'VAR'; name: string }
  | { type: 'NOT'; operand: LogicNode }
  | { type: 'AND'; left: LogicNode; right: LogicNode }
  | { type: 'OR'; left: LogicNode; right: LogicNode }
  | { type: 'IMPLIES'; left: LogicNode; right: LogicNode }
  | { type: 'IFF'; left: LogicNode; right: LogicNode };

type Token =
  | { kind: 'VAR'; value: string }
  | { kind: 'NOT' }
  | { kind: 'AND' }
  | { kind: 'OR' }
  | { kind: 'IMPLIES' }
  | { kind: 'IFF' }
  | { kind: 'LPAREN' }
  | { kind: 'RPAREN' };

export type FormulaClassification = 'TAUTOLOGY' | 'CONTRADICTION' | 'CONTINGENCY';

export interface TruthTableRow {
  assignment: Record<string, boolean>;
  result: boolean;
}

export interface TruthTableResult {
  valid: boolean;
  normalized: string;
  variables: string[];
  negatedVariables: string[];
  rows: TruthTableRow[];
  classification: FormulaClassification | null;
  error: string | null;
}

export function tokenizeFormula(input: string): { tokens: Token[]; error: string | null } {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.trim();

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'LPAREN' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'RPAREN' });
      i++;
      continue;
    }
    if (ch === '¬' || ch === '~' || ch === '!') {
      tokens.push({ kind: 'NOT' });
      i++;
      continue;
    }
    if (ch === '∧' || ch === '^') {
      tokens.push({ kind: 'AND' });
      i++;
      continue;
    }
    if (ch === '&') {
      tokens.push({ kind: 'AND' });
      i += s[i + 1] === '&' ? 2 : 1;
      continue;
    }
    if (ch === '∨') {
      tokens.push({ kind: 'OR' });
      i++;
      continue;
    }
    if (ch === '|') {
      tokens.push({ kind: 'OR' });
      i += s[i + 1] === '|' ? 2 : 1;
      continue;
    }
    if (ch === '→') {
      tokens.push({ kind: 'IMPLIES' });
      i++;
      continue;
    }
    if (ch === '-' && s[i + 1] === '>') {
      tokens.push({ kind: 'IMPLIES' });
      i += 2;
      continue;
    }
    if (ch === '↔') {
      tokens.push({ kind: 'IFF' });
      i++;
      continue;
    }
    if (ch === '<' && s[i + 1] === '-' && s[i + 2] === '>') {
      tokens.push({ kind: 'IFF' });
      i += 3;
      continue;
    }
    if (/[a-z]/i.test(ch)) {
      const rest = s.slice(i);
      const wordMatch = /^(AND|OR|NOT|IFF|IMPLIES)\b/i.exec(rest);
      if (wordMatch) {
        const word = wordMatch[1].toUpperCase();
        if (word === 'NOT') tokens.push({ kind: 'NOT' });
        else if (word === 'AND') tokens.push({ kind: 'AND' });
        else if (word === 'OR') tokens.push({ kind: 'OR' });
        else if (word === 'IMPLIES') tokens.push({ kind: 'IMPLIES' });
        else if (word === 'IFF') tokens.push({ kind: 'IFF' });
        i += word.length;
        continue;
      }
      tokens.push({ kind: 'VAR', value: ch.toLowerCase() });
      i++;
      continue;
    }

    return { tokens: [], error: `Unexpected character "${ch}" in expression.` };
  }

  return { tokens, error: null };
}

export function formatAst(node: LogicNode): string {
  switch (node.type) {
    case 'VAR':
      return node.name;
    case 'NOT':
      if (node.operand.type === 'VAR' || node.operand.type === 'NOT') {
        return `¬${formatAst(node.operand)}`;
      }
      return `¬(${formatAst(node.operand)})`;
    case 'AND':
      return `(${formatAst(node.left)} ∧ ${formatAst(node.right)})`;
    case 'OR':
      return `(${formatAst(node.left)} ∨ ${formatAst(node.right)})`;
    case 'IMPLIES':
      return `(${formatAst(node.left)} → ${formatAst(node.right)})`;
    case 'IFF':
      return `(${formatAst(node.left)} ↔ ${formatAst(node.right)})`;
  }
}

export function parseFormula(input: string): {
  ast: LogicNode | null;
  variables: string[];
  normalized: string;
  error: string | null;
} {
  const { tokens, error } = tokenizeFormula(input);
  if (error) {
    return { ast: null, variables: [], normalized: '', error };
  }
  if (tokens.length === 0) {
    return { ast: null, variables: [], normalized: '', error: 'Enter a logical expression.' };
  }

  let pos = 0;
  const vars = new Set<string>();

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++];
  }

  function parseIff(): LogicNode {
    let left = parseImplies();
    while (peek()?.kind === 'IFF') {
      consume();
      const right = parseImplies();
      left = { type: 'IFF', left, right };
    }
    return left;
  }

  function parseImplies(): LogicNode {
    const left = parseOr();
    if (peek()?.kind === 'IMPLIES') {
      consume();
      const right = parseImplies();
      return { type: 'IMPLIES', left, right };
    }
    return left;
  }

  function parseOr(): LogicNode {
    let left = parseAnd();
    while (peek()?.kind === 'OR') {
      consume();
      const right = parseAnd();
      left = { type: 'OR', left, right };
    }
    return left;
  }

  function parseAnd(): LogicNode {
    let left = parseNot();
    while (peek()?.kind === 'AND') {
      consume();
      const right = parseNot();
      left = { type: 'AND', left, right };
    }
    return left;
  }

  function parseNot(): LogicNode {
    if (peek()?.kind === 'NOT') {
      consume();
      return { type: 'NOT', operand: parseNot() };
    }
    return parsePrimary();
  }

  function parsePrimary(): LogicNode {
    const tok = peek();
    if (!tok) {
      throw new Error('Incomplete logical expression.');
    }
    if (tok.kind === 'VAR') {
      consume();
      vars.add(tok.value);
      return { type: 'VAR', name: tok.value };
    }
    if (tok.kind === 'LPAREN') {
      consume();
      const inner = parseIff();
      const close = peek();
      if (!close || close.kind !== 'RPAREN') {
        throw new Error('Missing closing parenthesis ")".');
      }
      consume();
      return inner;
    }
    throw new Error('Expected a proposition variable (p, q, r) or "("');
  }

  try {
    const ast = parseIff();
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing token in expression.');
    }
    const variables = Array.from(vars).sort();
    if (variables.length > 5) {
      return {
        ast: null,
        variables: [],
        normalized: '',
        error: 'Limit expressions to at most 5 distinct proposition variables.',
      };
    }
    let normalized = formatAst(ast);
    if (normalized.startsWith('(') && normalized.endsWith(')') && ast.type !== 'NOT') {
      normalized = normalized.slice(1, -1);
    }
    return { ast, variables, normalized, error: null };
  } catch (err) {
    return {
      ast: null,
      variables: [],
      normalized: '',
      error: err instanceof Error ? err.message : 'Invalid expression.',
    };
  }
}

export function evaluateAst(node: LogicNode, assignment: Record<string, boolean>): boolean {
  switch (node.type) {
    case 'VAR':
      return Boolean(assignment[node.name]);
    case 'NOT':
      return !evaluateAst(node.operand, assignment);
    case 'AND':
      return evaluateAst(node.left, assignment) && evaluateAst(node.right, assignment);
    case 'OR':
      return evaluateAst(node.left, assignment) || evaluateAst(node.right, assignment);
    case 'IMPLIES':
      return !evaluateAst(node.left, assignment) || evaluateAst(node.right, assignment);
    case 'IFF':
      return evaluateAst(node.left, assignment) === evaluateAst(node.right, assignment);
  }
}

function collectNegatedVariables(node: LogicNode, out: Set<string>): void {
  switch (node.type) {
    case 'VAR':
      return;
    case 'NOT':
      if (node.operand.type === 'VAR') {
        out.add(node.operand.name);
      } else {
        collectNegatedVariables(node.operand, out);
      }
      return;
    case 'AND':
    case 'OR':
    case 'IMPLIES':
    case 'IFF':
      collectNegatedVariables(node.left, out);
      collectNegatedVariables(node.right, out);
  }
}

export function generateTruthTable(formula: string): TruthTableResult {
  const parsed = parseFormula(formula);
  if (!parsed.ast || parsed.error) {
    return {
      valid: false,
      normalized: '',
      variables: [],
      negatedVariables: [],
      rows: [],
      classification: null,
      error: parsed.error ?? 'Invalid formula.',
    };
  }

  const vars = parsed.variables;
  const negSet = new Set<string>();
  collectNegatedVariables(parsed.ast, negSet);
  const negatedVariables = vars.filter((v) => negSet.has(v));
  const totalRows = 1 << vars.length;
  const rows: TruthTableRow[] = [];
  let trueCount = 0;

  for (let mask = totalRows - 1; mask >= 0; mask--) {
    const assignment: Record<string, boolean> = {};
    for (let j = 0; j < vars.length; j++) {
      const bitIndex = vars.length - 1 - j;
      assignment[vars[j]] = Boolean((mask >> bitIndex) & 1);
    }
    const result = evaluateAst(parsed.ast, assignment);
    if (result) trueCount++;
    rows.push({ assignment, result });
  }

  let classification: FormulaClassification = 'CONTINGENCY';
  if (trueCount === totalRows) classification = 'TAUTOLOGY';
  else if (trueCount === 0) classification = 'CONTRADICTION';

  return {
    valid: true,
    normalized: parsed.normalized,
    variables: vars,
    negatedVariables,
    rows,
    classification,
    error: null,
  };
}

export function evaluateFormulaAt(
  formula: string,
  assignment: Record<string, boolean>
): { valid: boolean; value: boolean | null; normalized: string; error: string | null } {
  const parsed = parseFormula(formula);
  if (!parsed.ast || parsed.error) {
    return { valid: false, value: null, normalized: '', error: parsed.error ?? 'Invalid formula.' };
  }
  return {
    valid: true,
    value: evaluateAst(parsed.ast, assignment),
    normalized: parsed.normalized,
    error: null,
  };
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

interface PropositionFact {
  text: string;
  truth: boolean;
  negatedText: string;
}

const EVERYDAY_PROPOSITIONS: PropositionFact[] = [
  {
    text: '13 is a prime number',
    truth: true,
    negatedText: '13 is NOT a prime number',
  },
  {
    text: '51 is a prime number',
    truth: false,
    negatedText: '51 is NOT a prime number',
  },
  {
    text: 'A standard leap year has 366 days',
    truth: true,
    negatedText: 'A standard leap year does NOT have 366 days',
  },
  {
    text: 'Every triangle has four interior angles',
    truth: false,
    negatedText: 'Not every triangle has four interior angles',
  },
  {
    text: 'Water boils at 100 degrees Celsius at sea level',
    truth: true,
    negatedText: 'Water does NOT boil at 100 degrees Celsius at sea level',
  },
  {
    text: 'A square has exactly five equal sides',
    truth: false,
    negatedText: 'A square does NOT have five equal sides',
  },
  {
    text: 'The Philippines lies in Southeast Asia',
    truth: true,
    negatedText: 'The Philippines does NOT lie in Southeast Asia',
  },
  {
    text: 'Nine squared is equal to eighteen',
    truth: false,
    negatedText: 'Nine squared is NOT equal to eighteen',
  },
  {
    text: 'Zero is an even integer',
    truth: true,
    negatedText: 'Zero is NOT an even integer',
  },
  {
    text: '121 is a prime number',
    truth: false,
    negatedText: '121 is NOT a prime number',
  },
  {
    text: 'One hour contains exactly 60 minutes',
    truth: true,
    negatedText: 'One hour does NOT contain 60 minutes',
  },
  {
    text: 'A regular hexagon has eight sides',
    truth: false,
    negatedText: 'A regular hexagon does NOT have eight sides',
  },
  {
    text: 'The sum of interior angles in any triangle is 180 degrees',
    truth: true,
    negatedText: 'The sum of interior angles in a triangle is NOT 180 degrees',
  },
  {
    text: 'February always has 30 days every year',
    truth: false,
    negatedText: 'February does NOT always have 30 days every year',
  },
  {
    text: 'Every prime number greater than 2 is odd',
    truth: true,
    negatedText: 'Not every prime number greater than 2 is odd',
  },
  {
    text: 'One kilometer is shorter than 500 meters',
    truth: false,
    negatedText: 'One kilometer is NOT shorter than 500 meters',
  },
  {
    text: 'The Pacific Ocean is larger than the Atlantic Ocean',
    truth: true,
    negatedText: 'The Pacific Ocean is NOT larger than the Atlantic Ocean',
  },
  {
    text: 'Twelve divided by four equals four',
    truth: false,
    negatedText: 'Twelve divided by four does NOT equal four',
  },
  {
    text: 'A standard dozen equals twelve units',
    truth: true,
    negatedText: 'A standard dozen does NOT equal twelve units',
  },
  {
    text: 'Every odd integer ends in 0 or 2',
    truth: false,
    negatedText: 'Not every odd integer ends in 0 or 2',
  },
  {
    text: 'Two is the smallest positive even integer',
    truth: true,
    negatedText: 'Two is NOT the smallest positive even integer',
  },
  {
    text: 'The freezing point of water is 50 degrees Celsius',
    truth: false,
    negatedText: 'The freezing point of water is NOT 50 degrees Celsius',
  },
];

const EVERYDAY_NON_PROPOSITIONS = [
  { text: 'I told you to take out the trash!', kind: 'Command / Directive' },
  { text: 'Did anyone bring an extra ballpen?', kind: 'Question' },
  { text: 'Please wash the dishes before playing games.', kind: 'Request / Command' },
  { text: 'What a long traffic jam on the way home!', kind: 'Exclamation' },
  { text: 'Who wouldn’t want a shorter line at the canteen?', kind: 'Rhetorical Question' },
  { text: 'Close the classroom windows before the rain starts!', kind: 'Command' },
  { text: 'Pass the attendance sheet to the front row.', kind: 'Request / Directive' },
  { text: 'How spicy this bowl of noodles is!', kind: 'Exclamation' },
  { text: 'What time does the afternoon shuttle leave?', kind: 'Question' },
  { text: 'Remember to charge your phone tonight!', kind: 'Reminder / Command' },
  { text: 'Could someone turn down the electric fan?', kind: 'Polite Request' },
  { text: 'What a relief to finish all our chores early!', kind: 'Exclamation' },
];

export function shuffleOptions(question: TrialQuestion): TrialQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    ...question,
    options: indexed.map((item) => item.text),
    correctIndex: indexed.findIndex((item) => item.isCorrect),
  };
}

export function generateProceduralQuestion(
  competency: CompetencyId,
  difficulty: 1 | 2 | 3 = 1
): TrialQuestion {
  return shuffleOptions(buildProceduralQuestion(competency, difficulty));
}

function buildProceduralQuestion(
  competency: CompetencyId,
  difficulty: 1 | 2 | 3 = 1
): TrialQuestion {
  const chosenCompetency: CompetencyId =
    competency === 'mixed'
      ? pickRandom(['propositions', 'connectives', 'conditionals', 'tautologies', 'inference'])
      : competency;

  const pFact = pickRandom(EVERYDAY_PROPOSITIONS);
  let qFact = pickRandom(EVERYDAY_PROPOSITIONS);
  while (qFact.text === pFact.text) {
    qFact = pickRandom(EVERYDAY_PROPOSITIONS);
  }
  let rFact = pickRandom(EVERYDAY_PROPOSITIONS);
  while (rFact.text === pFact.text || rFact.text === qFact.text) {
    rFact = pickRandom(EVERYDAY_PROPOSITIONS);
  }

  if (chosenCompetency === 'propositions') {
    if (difficulty === 1) {
      if (Math.random() < 0.5) {
        const nonProp = pickRandom(EVERYDAY_NON_PROPOSITIONS.slice(0, 6));
        return {
          id: makeId('proc_prop_e1'),
          competency: 'propositions',
          promptType: 'cross_exam',
          difficulty: 1,
          speaker: pickRandom(['Rose', 'Marco', 'Hana']),
          stage: 'forum',
          statement: `"${nonProp.text}" How should this sentence be classified?`,
          contextClues: [`Statement: "${nonProp.text}"`],
          symbolicForm: 'Classify',
          options: ['Not a proposition', 'True', 'False', 'Tautology'],
          correctIndex: 0,
          explanation: `"${nonProp.text}" is a ${nonProp.kind.toLowerCase()}, not a declarative statement, so it has no truth value.`,
          randomSeed: Math.random(),
          source: 'procedural',
          isPublic: true,
        };
      }
      return {
        id: makeId('proc_tv_e1'),
        competency: 'propositions',
        promptType: 'cross_exam',
        difficulty: 1,
        speaker: pickRandom(['Dimitri', 'Hana']),
        stage: 'forum',
        statement: `Evaluate the statement: "${pFact.text}."`,
        contextClues: ['Determine whether this declarative claim is True or False.'],
        symbolicForm: 'p',
        options: [
          pFact.truth ? 'True' : 'False',
          pFact.truth ? 'False' : 'True',
          'Not a proposition',
        ],
        correctIndex: 0,
        explanation: `"${pFact.text}." is a declarative statement whose factual truth value is ${pFact.truth ? 'True' : 'False'}.`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    if (difficulty === 2) {
      const askWhichIsNotProp = Math.random() < 0.55;
      if (askWhichIsNotProp) {
        const nonProp = pickRandom(EVERYDAY_NON_PROPOSITIONS);
        return {
          id: makeId('proc_prop_n2'),
          competency: 'propositions',
          promptType: 'recall',
          difficulty: 2,
          speaker: pickRandom(['Hana', 'Dimitri', 'Sora']),
          stage: 'forum',
          statement: 'Which sentence below is NOT a logical proposition?',
          contextClues: ['Compare declarative facts against questions, commands, and exclamations.'],
          symbolicForm: 'p ∉ {T, F}',
          options: [
            `"${nonProp.text}"`,
            `"${pFact.text}."`,
            `"${qFact.text}."`,
            `"${rFact.text}."`,
          ],
          correctIndex: 0,
          explanation: `"${nonProp.text}" is a ${nonProp.kind.toLowerCase()} with no truth value, while the other three are declarative statements.`,
          randomSeed: Math.random(),
          source: 'procedural',
          isPublic: true,
        };
      }
      const nonPropA = pickRandom(EVERYDAY_NON_PROPOSITIONS);
      const nonPropB = pickRandom(
        EVERYDAY_NON_PROPOSITIONS.filter((x) => x.text !== nonPropA.text)
      );
      const nonPropC = pickRandom(
        EVERYDAY_NON_PROPOSITIONS.filter((x) => x.text !== nonPropA.text && x.text !== nonPropB.text)
      );
      return {
        id: makeId('proc_prop_f2'),
        competency: 'propositions',
        promptType: 'recall',
        difficulty: 2,
        speaker: pickRandom(['Rose', 'Myles']),
        stage: 'forum',
        statement: 'Which sentence below IS a logical proposition (even if it happens to be False)?',
        contextClues: ['A false declarative sentence is still a valid proposition.'],
        symbolicForm: 'p ∈ {T, F}',
        options: [
          `"${pFact.text}."`,
          `"${nonPropA.text}"`,
          `"${nonPropB.text}"`,
          `"${nonPropC.text}"`,
        ],
        correctIndex: 0,
        explanation: `"${pFact.text}." is a declarative statement (${pFact.truth ? 'True' : 'False'}). False declarations are still propositions.`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    // Difficulty 3: Subtle epistemology / unknown truth value / quantified claim classification
    const subtlePrompts = [
      {
        statement: `Nobody has checked the sealed envelope on the teacher's desk yet. Is "The envelope contains "${pFact.text}" written inside" still a proposition?`,
        options: [
          'Yes — it has a definite True or False value even though we have not seen it yet',
          'No — it becomes a proposition only after someone opens the envelope',
          'No — any unknown claim is automatically a question',
          'Only if the statement turns out to be True',
        ],
        explanation:
          'A sentence only needs a definite truth value in reality—not known to us right now—to qualify as a logical proposition.',
      },
      {
        statement: `Consider the sentence: "Every student in the room brought at least one pen today." Without checking everyone's bag, how is it classified?`,
        options: [
          'It is a proposition (either True or False)',
          'Not a proposition because we have not counted yet',
          'A tautology because it mentions "every"',
          'A command',
        ],
        explanation:
          'Even before inspecting the bags, this declarative claim is factually either True (everyone did) or False (at least one did not), so it is a proposition.',
      },
      {
        statement: `Which statement is an atomic (simple) proposition rather than a compound proposition?`,
        options: [
          `"${pFact.text}."`,
          `"${pFact.text}, and ${qFact.text}."`,
          `"If ${pFact.text}, then ${qFact.text}."`,
          `"${pFact.negatedText}."`,
        ],
        explanation:
          'A simple proposition expresses one single declarative claim with no logical connectives (no ¬, ∧, ∨, →, or ↔).',
      },
    ];
    const chosen = pickRandom(subtlePrompts);
    return {
      id: makeId('proc_prop_d3'),
      competency: 'propositions',
      promptType: 'cross_exam',
      difficulty: 3,
      speaker: pickRandom(['Sora', 'Dimitri', 'Lukas']),
      stage: 'forum',
      statement: chosen.statement,
      contextClues: ['Distinguish simple/compound propositions and objective truth from current knowledge.'],
      symbolicForm: 'p ∈ {T, F}',
      options: chosen.options,
      correctIndex: 0,
      explanation: chosen.explanation,
      randomSeed: Math.random(),
      source: 'procedural',
      isPublic: true,
    };
  }

  if (chosenCompetency === 'connectives') {
    if (difficulty === 1) {
      const mode = pickRandom(['NOT', 'AND', 'OR'] as const);
      if (mode === 'NOT') {
        const truthRes = !pFact.truth;
        return {
          id: makeId('proc_not_e1'),
          competency: 'connectives',
          promptType: 'cross_exam',
          difficulty: 1,
          speaker: 'Marco',
          stage: 'server',
          statement: `Evaluate the negation: "${pFact.negatedText}."`,
          contextClues: [`Let p = "${pFact.text}"`],
          symbolicForm: '¬p',
          options: [truthRes ? 'True' : 'False', truthRes ? 'False' : 'True', 'Not a proposition'],
          correctIndex: 0,
          explanation: `"${pFact.text}" is ${pFact.truth ? 'True' : 'False'}, so its negation ¬p evaluates to ${truthRes ? 'True' : 'False'}.`,
          randomSeed: Math.random(),
          source: 'procedural',
          isPublic: true,
        };
      }

      const formula = mode === 'AND' ? 'p ∧ q' : 'p ∨ q';
      const evalRes = evaluateFormulaAt(formula, { p: pFact.truth, q: qFact.truth });
      const ans = Boolean(evalRes.value);
      const word = mode === 'AND' ? 'AND' : 'OR';
      return {
        id: makeId('proc_conn_e1'),
        competency: 'connectives',
        promptType: 'cross_exam',
        difficulty: 1,
        speaker: pickRandom(['Marco', 'Hana']),
        stage: 'archive',
        statement: `Evaluate: "${pFact.text}, ${word} ${qFact.text}."`,
        contextClues: [`p: ${pFact.text}`, `q: ${qFact.text}`],
        symbolicForm: formula,
        options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Not a proposition'],
        correctIndex: 0,
        explanation:
          mode === 'AND'
            ? `p is ${pFact.truth ? 'True' : 'False'} and q is ${qFact.truth ? 'True' : 'False'}. p ∧ q is True only when both are True → ${ans ? 'True' : 'False'}.`
            : `p is ${pFact.truth ? 'True' : 'False'} and q is ${qFact.truth ? 'True' : 'False'}. p ∨ q is True when at least one is True → ${ans ? 'True' : 'False'}.`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    if (difficulty === 2) {
      const variants = [
        {
          formula: '¬p ∧ q',
          statement: `Evaluate: "${pFact.negatedText}, AND ${qFact.text}."`,
        },
        {
          formula: 'p ∨ ¬q',
          statement: `Evaluate: "${pFact.text}, OR ${qFact.negatedText}."`,
        },
        {
          formula: '¬(p ∧ q)',
          statement: `Evaluate: "It is FALSE that BOTH ${pFact.text} AND ${qFact.text}."`,
        },
      ];
      const chosen = pickRandom(variants);
      const evalRes = evaluateFormulaAt(chosen.formula, { p: pFact.truth, q: qFact.truth });
      const ans = Boolean(evalRes.value);
      return {
        id: makeId('proc_conn_n2'),
        competency: 'connectives',
        promptType: 'cross_exam',
        difficulty: 2,
        speaker: pickRandom(['Marco', 'Dimitri', 'Hana']),
        stage: 'server',
        statement: chosen.statement,
        contextClues: [`p: ${pFact.text}`, `q: ${qFact.text}`],
        symbolicForm: chosen.formula,
        options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Undetermined'],
        correctIndex: 0,
        explanation: `With p = ${pFact.truth ? 'T' : 'F'} and q = ${qFact.truth ? 'T' : 'F'}, evaluating ${chosen.formula} step by step gives ${ans ? 'True' : 'False'}.`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    // Difficulty 3: 3-variable nested evaluation OR De Morgan equivalence
    if (Math.random() < 0.45) {
      const formula = Math.random() < 0.5 ? '(p ∧ ¬q) ∨ r' : '¬(p ∨ q) ∧ r';
      const evalRes = evaluateFormulaAt(formula, {
        p: pFact.truth,
        q: qFact.truth,
        r: rFact.truth,
      });
      const ans = Boolean(evalRes.value);
      return {
        id: makeId('proc_conn_d3'),
        competency: 'connectives',
        promptType: 'cross_exam',
        difficulty: 3,
        speaker: pickRandom(['Hana', 'Lukas']),
        stage: 'server',
        statement: `Let p = "${pFact.text}", q = "${qFact.text}", and r = "${rFact.text}". Evaluate ${formula}.`,
        contextClues: [`Evaluate inner negations and parentheses before combining with r.`],
        symbolicForm: formula,
        options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Contradiction', 'Not a proposition'],
        correctIndex: 0,
        explanation: `Here p = ${pFact.truth ? 'T' : 'F'}, q = ${qFact.truth ? 'T' : 'F'}, r = ${rFact.truth ? 'T' : 'F'}. Substituting into ${formula} yields ${ans ? 'True' : 'False'}.`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    const deMorganVariants = [
      {
        statement: 'According to De Morgan’s Law, which expression is logically equivalent to ¬(p ∧ q)?',
        options: ['¬p ∨ ¬q', '¬p ∧ ¬q', 'p ∨ ¬q', '¬(p ∨ q)'],
        explanation: 'Negating an AND flips it to an OR of the negated parts: ¬(p ∧ q) ≡ ¬p ∨ ¬q.',
      },
      {
        statement: 'Which symbolic formula translates: "It is NOT true that both my phone is charged (p) AND the alarm is set (q)"?',
        options: ['¬(p ∧ q)', '¬p ∧ ¬q', 'p ∧ ¬q', 'p → ¬q'],
        explanation: '"It is not true that both p and q" negates the conjunction p ∧ q, written ¬(p ∧ q) (≡ ¬p ∨ ¬q).',
      },
    ];
    const dm = pickRandom(deMorganVariants);
    return {
      id: makeId('proc_conn_dm3'),
      competency: 'connectives',
      promptType: 'recall',
      difficulty: 3,
      speaker: pickRandom(['Dimitri', 'Hana']),
      stage: 'archive',
      statement: dm.statement,
      contextClues: ['Apply De Morgan’s rules carefully.'],
      symbolicForm: 'Equivalence',
      options: dm.options,
      correctIndex: 0,
      explanation: dm.explanation,
      randomSeed: Math.random(),
      source: 'procedural',
      isPublic: true,
    };
  }

  if (chosenCompetency === 'conditionals') {
    if (difficulty === 1) {
      const evalRes = evaluateFormulaAt('p → q', { p: pFact.truth, q: qFact.truth });
      const ans = Boolean(evalRes.value);
      return {
        id: makeId('proc_cond_e1'),
        competency: 'conditionals',
        promptType: 'cross_exam',
        difficulty: 1,
        speaker: pickRandom(['Sora', 'Rose']),
        stage: 'tribunal',
        statement: `Determine the truth value of: "If ${pFact.text}, then ${qFact.text}."`,
        contextClues: [`p: ${pFact.text}`, `q: ${qFact.text}`],
        symbolicForm: 'p → q',
        options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Undetermined'],
        correctIndex: 0,
        explanation: `Since p is ${pFact.truth ? 'True' : 'False'} and q is ${qFact.truth ? 'True' : 'False'}, p → q is ${ans ? 'True' : 'False'} (only T → F is False).`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    if (difficulty === 2) {
      const isBiconditional = Math.random() < 0.55;
      if (isBiconditional) {
        const evalRes = evaluateFormulaAt('p ↔ q', { p: pFact.truth, q: qFact.truth });
        const ans = Boolean(evalRes.value);
        return {
          id: makeId('proc_cond_n2'),
          competency: 'conditionals',
          promptType: 'cross_exam',
          difficulty: 2,
          speaker: 'Sora',
          stage: 'tribunal',
          statement: `Evaluate the biconditional: "${pFact.text} IF AND ONLY IF ${qFact.text}."`,
          contextClues: [`p: ${pFact.text}`, `q: ${qFact.text}`],
          symbolicForm: 'p ↔ q',
          options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Not a proposition'],
          correctIndex: 0,
          explanation: `p is ${pFact.truth ? 'T' : 'F'} and q is ${qFact.truth ? 'T' : 'F'}. A biconditional p ↔ q is True only when both share the exact same truth value → ${ans ? 'True' : 'False'}.`,
          randomSeed: Math.random(),
          source: 'procedural',
          isPublic: true,
        };
      }

      const formula = '¬p → q';
      const evalRes = evaluateFormulaAt(formula, { p: pFact.truth, q: qFact.truth });
      const ans = Boolean(evalRes.value);
      return {
        id: makeId('proc_cond_neg2'),
        competency: 'conditionals',
        promptType: 'cross_exam',
        difficulty: 2,
        speaker: pickRandom(['Marco', 'Sora']),
        stage: 'tribunal',
        statement: `Evaluate: "If ${pFact.negatedText}, then ${qFact.text}."`,
        contextClues: [`Negate p first, then evaluate (¬p) → q.`],
        symbolicForm: formula,
        options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Undetermined'],
        correctIndex: 0,
        explanation: `Since p is ${pFact.truth ? 'T' : 'F'}, ¬p is ${!pFact.truth ? 'T' : 'F'}, and q is ${qFact.truth ? 'T' : 'F'}. Thus ${!pFact.truth ? 'T' : 'F'} → ${qFact.truth ? 'T' : 'F'} equals ${ans ? 'True' : 'False'}.`,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    // Difficulty 3: Contrapositive / Converse OR 3-variable nested conditional
    if (Math.random() < 0.5) {
      const formQuestions = [
        {
          statement: 'Which conditional form is ALWAYS logically equivalent to p → q?',
          symbolicForm: 'Contrapositive',
          options: ['¬q → ¬p (Contrapositive)', 'q → p (Converse)', '¬p → ¬q (Inverse)', 'p ↔ q (Biconditional)'],
          explanation: 'A conditional p → q and its contrapositive ¬q → ¬p always share identical truth tables.',
        },
        {
          statement: 'What is the INVERSE of the conditional statement p → q?',
          symbolicForm: 'Inverse',
          options: ['¬p → ¬q', 'q → p', '¬q → ¬p', 'p ∧ ¬q'],
          explanation: 'The inverse negates both hypothesis and conclusion in place: ¬p → ¬q.',
        },
      ];
      const fq = pickRandom(formQuestions);
      return {
        id: makeId('proc_cond_d3'),
        competency: 'conditionals',
        promptType: 'recall',
        difficulty: 3,
        speaker: pickRandom(['Lukas', 'Sora']),
        stage: 'tribunal',
        statement: fq.statement,
        contextClues: ['Compare converse, inverse, and contrapositive carefully.'],
        symbolicForm: fq.symbolicForm,
        options: fq.options,
        correctIndex: 0,
        explanation: fq.explanation,
        randomSeed: Math.random(),
        source: 'procedural',
        isPublic: true,
      };
    }

    const formula = '(p ∧ q) → ¬r';
    const evalRes = evaluateFormulaAt(formula, {
      p: pFact.truth,
      q: qFact.truth,
      r: rFact.truth,
    });
    const ans = Boolean(evalRes.value);
    return {
      id: makeId('proc_cond_3var'),
      competency: 'conditionals',
      promptType: 'cross_exam',
      difficulty: 3,
      speaker: pickRandom(['Lukas', 'Dimitri']),
      stage: 'tribunal',
      statement: `Given p = "${pFact.text}", q = "${qFact.text}", and r = "${rFact.text}", evaluate (p ∧ q) → ¬r.`,
      contextClues: ['Compute the compound hypothesis (p ∧ q) and consequent (¬r) first.'],
      symbolicForm: formula,
      options: [ans ? 'True' : 'False', ans ? 'False' : 'True', 'Undetermined', 'Contradiction'],
      correctIndex: 0,
      explanation: `p = ${pFact.truth ? 'T' : 'F'}, q = ${qFact.truth ? 'T' : 'F'}, r = ${rFact.truth ? 'T' : 'F'}, so p ∧ q = ${pFact.truth && qFact.truth ? 'T' : 'F'} and ¬r = ${!rFact.truth ? 'T' : 'F'}, giving ${ans ? 'True' : 'False'}.`,
      randomSeed: Math.random(),
      source: 'procedural',
      isPublic: true,
    };
  }

  if (chosenCompetency === 'inference') {
    const inferenceEasy = [
      {
        statement: `Given: "If it rains (p), I bring an umbrella (q)" and "It is raining (p)." What validly follows by Modus Ponens?`,
        symbolicForm: 'p → q, p ∴ ?',
        options: ['I bring an umbrella (q)', 'I do not bring an umbrella (~q)', 'It is not raining (~p)', 'Nothing follows'],
        explanation: 'Modus Ponens states that from p → q and p, the consequent q follows necessarily.',
      },
      {
        statement: `Given: "If the bakery is open (p), we buy bread (q)" and "We did NOT buy bread (~q)." What validly follows by Modus Tollens?`,
        symbolicForm: 'p → q, ~q ∴ ?',
        options: ['The bakery is not open (~p)', 'The bakery is open (p)', 'We bought cake (r)', 'Fallacy'],
        explanation: 'Modus Tollens denies the consequent (~q) to deduce ~p.',
      },
      {
        statement: `Given: "Either I ride the jeepney (p) OR I walk home (q)" and "I did NOT ride the jeepney (~p)." What validly follows?`,
        symbolicForm: 'p ∨ q, ~p ∴ ?',
        options: ['I walk home (q)', 'I ride the jeepney (p)', 'I neither ride nor walk (~q)', 'Nothing follows'],
        explanation: 'By Disjunctive Syllogism, ruling out p from p ∨ q forces q to be true.',
      },
    ];
    const inferenceNormal = [
      {
        statement: `By De Morgan’s Law (Rule of Replacement), which expression cleanly replaces ~(p ∧ q)?`,
        symbolicForm: '~(p ∧ q) ≡ ?',
        options: ['~p ∨ ~q', '~p ∧ ~q', 'p ∨ ~q', '~p → ~q'],
        explanation: 'De Morgan’s Law distributes ~ across ∧ while flipping ∧ to ∨: ~(p ∧ q) ≡ ~p ∨ ~q.',
      },
      {
        statement: `Given: "If Maya studies (p), she finishes her review (q)" and "If she finishes her review (q), she sleeps early (r)." Which conclusion follows by Hypothetical Syllogism?`,
        symbolicForm: 'p → q, q → r ∴ ?',
        options: ['If Maya studies, she sleeps early (p → r)', 'If she sleeps early, she studied (r → p)', 'Maya sleeps early (r)', 'Maya does not study (~p)'],
        explanation: 'Hypothetical Syllogism chains two conditionals (p → q and q → r) into p → r.',
      },
      {
        statement: `Using Material Implication (Rule of Replacement), which formula is logically equivalent to p → q?`,
        symbolicForm: 'p → q ≡ ?',
        options: ['~p ∨ q', 'p ∧ ~q', '~p ∧ q', 'p ∨ ~q'],
        explanation: 'Material Implication defines p → q ≡ ~p ∨ q (either p fails or q holds).',
      },
    ];
    const inferenceHard = [
      {
        statement: `Evaluate the argument: "If the bus arrives late (p), I miss the bell (q). I missed the bell (q). Therefore, the bus arrived late (p)." Is this valid?`,
        symbolicForm: 'p → q, q ∴ p',
        options: [
          'Invalid — Fallacy of Affirming the Consequent',
          'Valid — Modus Ponens',
          'Valid — Modus Tollens',
          'Valid — Contraposition',
        ],
        explanation: 'Affirming q does not force p; you could have missed the bell for another reason (Affirming the Consequent).',
      },
      {
        statement: `Combine Contraposition and Double Negation to replace ~p → ~q with an equivalent conditional:`,
        symbolicForm: '~p → ~q ≡ ?',
        options: ['q → p', 'p → q', '~q → ~p', '~p ∧ q'],
        explanation: 'Contraposition flips and negates both parts (~(~q) → ~(~p)), simplifying via Double Negation to q → p.',
      },
      {
        statement: `Premises: (1) p → q, (2) q → r, (3) ~r. Deduce the final guaranteed truth about p:`,
        symbolicForm: 'p → q, q → r, ~r ∴ ?',
        options: ['~p (via Hypothetical Syllogism + Modus Tollens)', 'p (via Modus Ponens)', 'r (via Simplification)', 'p ∨ r'],
        explanation: 'First chain p → q and q → r into p → r (Hypothetical Syllogism), then combine with ~r to deduce ~p (Modus Tollens).',
      },
    ];
    const pool =
      difficulty === 1 ? inferenceEasy : difficulty === 2 ? inferenceNormal : inferenceHard;
    const item = pickRandom(pool);
    return {
      id: makeId(`proc_inf_d${difficulty}`),
      competency: 'inference',
      promptType: 'cross_exam',
      difficulty,
      speaker: pickRandom(['Dimitri', 'Sora', 'Lukas']),
      stage: 'tribunal',
      statement: item.statement,
      contextClues: ['Check formal Rules of Inference & Replacement carefully.'],
      symbolicForm: item.symbolicForm,
      options: item.options,
      correctIndex: 0,
      explanation: item.explanation,
      randomSeed: Math.random(),
      source: 'procedural',
      isPublic: true,
    };
  }

  // Tautologies & Contradictions — tiered strictly by difficulty
  const easyCandidates = [
    {
      formula: 'p ∨ ¬p',
      text: `"Either ${pFact.text}, OR ${pFact.negatedText}."`,
    },
    {
      formula: 'p ∧ ¬p',
      text: `"${pFact.text} AND ${pFact.negatedText}."`,
    },
    {
      formula: 'p ∨ q',
      text: `"Either ${pFact.text}, OR ${qFact.text}."`,
    },
  ];
  const normalCandidates = [
    {
      formula: '(p ∧ q) → p',
      text: `"If both p and q hold, then p holds."`,
    },
    {
      formula: 'p → (p ∨ q)',
      text: `"If p holds, then p or q holds."`,
    },
    {
      formula: 'p ↔ ¬p',
      text: `"p holds if and only if ¬p holds."`,
    },
    {
      formula: 'p → ¬p',
      text: `"If p holds, then p does not hold."`,
    },
  ];
  const difficultCandidates = [
    {
      formula: '((p → q) ∧ p) → q',
      text: `"If (p → q) and p both hold, then q follows."`,
    },
    {
      formula: '(p → q) ∧ (p ∧ ¬q)',
      text: `"If p then q, AND p holds while q fails."`,
    },
    {
      formula: '(p → q) ∨ (q → p)',
      text: `"Either (if p then q) OR (if q then p)."`,
    },
    {
      formula: '(p ↔ q) ∧ (p ∧ ¬q)',
      text: `"p iff q, while p holds and q fails."`,
    },
  ];

  const poolByDiff =
    difficulty === 1
      ? easyCandidates
      : difficulty === 2
        ? normalCandidates
        : difficultCandidates;
  const picked = pickRandom(poolByDiff);
  const table = generateTruthTable(picked.formula);
  const cls = table.classification ?? 'CONTINGENCY';
  const labelMap: Record<FormulaClassification, string> = {
    TAUTOLOGY: 'Tautology',
    CONTRADICTION: 'Contradiction',
    CONTINGENCY: 'Contingency',
  };

  return {
    id: makeId(`proc_taut_d${difficulty}`),
    competency: 'tautologies',
    promptType: 'cross_exam',
    difficulty,
    speaker: pickRandom(['Myles', 'Lukas', 'Dimitri']),
    stage: 'tribunal',
    statement: `Classify the logical form ${picked.formula}: ${picked.text}`,
    contextClues: [`Formula: ${table.normalized}`],
    symbolicForm: table.normalized,
    options: [
      labelMap[cls],
      ...(['TAUTOLOGY', 'CONTRADICTION', 'CONTINGENCY'] as const)
        .filter((c) => c !== cls)
        .map((c) => labelMap[c]),
    ],
    correctIndex: 0,
    explanation: `Evaluating all ${table.rows.length} truth-table rows of ${table.normalized} yields ${
      cls === 'TAUTOLOGY'
        ? 'True in every row (Tautology).'
        : cls === 'CONTRADICTION'
          ? 'False in every row (Contradiction).'
          : 'a mix of True and False rows (Contingency).'
    }`,
    randomSeed: Math.random(),
    source: 'procedural',
    isPublic: true,
  };
}
