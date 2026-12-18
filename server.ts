import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  evaluateFormulaAt,
  generateTruthTable,
  shuffleOptions,
} from './src/lib/logicEngine.ts';
import type {
  CharacterId,
  CompetencyId,
  StageId,
  TrialQuestion,
} from './src/types/app.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const VALID_COMPETENCIES: CompetencyId[] = [
  'propositions',
  'connectives',
  'conditionals',
  'tautologies',
  'inference',
  'mixed',
];

const VALID_SPEAKERS: CharacterId[] = [
  'Alex',
  'Rose',
  'Marco',
  'Sora',
  'Myles',
  'Hana',
  'Dimitri',
  'Lukas',
  'AXIOM',
];

const VALID_STAGES: StageId[] = ['forum', 'tribunal', 'server', 'archive'];

interface GeminiRawItem {
  competency: CompetencyId;
  promptType: 'recall' | 'cross_exam';
  speaker: CharacterId;
  stage: StageId;
  mode: 'classify_proposition' | 'evaluate_formula' | 'classify_validity';
  utterance: string;
  nonPropKind?: string;
  pText?: string;
  pTruth?: boolean;
  qText?: string;
  qTruth?: boolean;
  formula?: string;
  questionPrompt: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function verifyAndBuildQuestion(
  raw: GeminiRawItem,
  difficulty: 1 | 2 | 3,
  idx: number
): TrialQuestion | null {
  const speaker = VALID_SPEAKERS.includes(raw.speaker) ? raw.speaker : 'AXIOM';
  const stage = VALID_STAGES.includes(raw.stage) ? raw.stage : 'tribunal';
  const competency = VALID_COMPETENCIES.includes(raw.competency)
    ? raw.competency
    : 'mixed';
  const id = `gem_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`;

  if (raw.mode === 'classify_proposition') {
    const isProp = Boolean(raw.pTruth);
    const kind = raw.nonPropKind?.trim() || 'Question or Command';
    const options = isProp
      ? [
          'Logical Proposition',
          'Question',
          'Command / Request',
          'Exclamation',
        ]
      : [
          'Not a proposition',
          'True',
          'False',
          'Biconditional',
        ];

    return shuffleOptions({
      id,
      competency: 'propositions',
      promptType: raw.promptType === 'recall' ? 'recall' : 'cross_exam',
      difficulty,
      speaker,
      stage,
      statement: raw.questionPrompt.slice(0, 580),
      contextClues: [`Statement: "${raw.utterance.slice(0, 200)}"`],
      symbolicForm: isProp ? 'p ∈ {T, F}' : 'Classify',
      options,
      correctIndex: 0,
      explanation: isProp
        ? `"${raw.utterance}" is a declarative statement that can be objectively verified as True or False.`
        : `"${raw.utterance}" is a ${kind.toLowerCase()}, not a declarative statement, so it holds no truth value.`,
      randomSeed: Math.random(),
      source: 'gemini_verified',
      isPublic: true,
    });
  }

  if (raw.mode === 'classify_validity' && raw.formula) {
    const table = generateTruthTable(raw.formula);
    if (!table.valid || !table.classification) return null;
    const labels = {
      TAUTOLOGY: 'Tautology',
      CONTRADICTION: 'Contradiction',
      CONTINGENCY: 'Contingency',
    } as const;
    const cls = table.classification;
    const clues: string[] = [`Formula: ${table.normalized}`];
    if (raw.pText) clues.push(`p: ${raw.pText.slice(0, 180)}`);
    if (raw.qText) clues.push(`q: ${raw.qText.slice(0, 180)}`);

    return shuffleOptions({
      id,
      competency: competency === 'mixed' ? 'tautologies' : competency,
      promptType: 'cross_exam',
      difficulty,
      speaker,
      stage,
      statement: raw.questionPrompt.slice(0, 580),
      contextClues: clues.slice(0, 4),
      symbolicForm: table.normalized.slice(0, 110),
      options: [
        labels[cls],
        ...(['TAUTOLOGY', 'CONTRADICTION', 'CONTINGENCY'] as const)
          .filter((k) => k !== cls)
          .map((k) => labels[k]),
      ],
      correctIndex: 0,
      explanation: `Testing all ${table.rows.length} rows of ${table.normalized} proves it is a ${cls.toLowerCase()}.`,
      randomSeed: Math.random(),
      source: 'gemini_verified',
      isPublic: true,
    });
  }

  if (raw.mode === 'evaluate_formula' && raw.formula) {
    const pVal = Boolean(raw.pTruth);
    const qVal = Boolean(raw.qTruth);
    const evalRes = evaluateFormulaAt(raw.formula, { p: pVal, q: qVal });
    if (!evalRes.valid || evalRes.value === null) return null;

    const resultStr = evalRes.value ? 'True' : 'False';
    const oppositeStr = evalRes.value ? 'False' : 'True';
    const clues: string[] = [];
    if (raw.pText) clues.push(`p (${pVal ? 'T' : 'F'}): ${raw.pText.slice(0, 180)}`);
    if (raw.qText && evalRes.normalized.includes('q')) {
      clues.push(`q (${qVal ? 'T' : 'F'}): ${raw.qText.slice(0, 180)}`);
    }

    return shuffleOptions({
      id,
      competency,
      promptType: raw.promptType === 'recall' ? 'recall' : 'cross_exam',
      difficulty,
      speaker,
      stage,
      statement: raw.questionPrompt.slice(0, 580),
      contextClues: clues.slice(0, 4),
      symbolicForm: evalRes.normalized.slice(0, 110),
      options: [
        resultStr,
        oppositeStr,
        'Not a proposition',
      ],
      correctIndex: 0,
      explanation: `Substituting p = ${pVal ? 'True' : 'False'}${
        evalRes.normalized.includes('q') ? ` and q = ${qVal ? 'True' : 'False'}` : ''
      } into ${evalRes.normalized} evaluates deterministically to ${resultStr}.`,
      randomSeed: Math.random(),
      source: 'gemini_verified',
      isPublic: true,
    });
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lockdown-logic-gates' });
  });

  app.post('/api/questions/generate', async (req, res) => {
    const competency = VALID_COMPETENCIES.includes(req.body?.competency)
      ? (req.body.competency as CompetencyId)
      : 'mixed';
    const rawDiff = Number(req.body?.difficulty);
    const difficulty: 1 | 2 | 3 =
      rawDiff === 3 ? 3 : rawDiff === 2 ? 2 : 1;
    const count = Math.min(5, Math.max(1, Number(req.body?.count) || 3));

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Configure it to generate AI-authored scenarios, or use the Instant Procedural Generator.',
      });
      return;
    }

    const topicGuide: Record<CompetencyId, string> = {
      propositions:
        'Use mode="classify_proposition" (where pTruth=true means declarative proposition and pTruth=false means question/command/exclamation) or mode="evaluate_formula" with formula="p".',
      connectives:
        'Use mode="evaluate_formula" with formulas using negation (~p), conjunction (p & q), or disjunction (p | q), plus compound forms like ~(p & q) or (~p | q) for higher difficulty.',
      conditionals:
        'Use mode="evaluate_formula" with conditional (p -> q) or biconditional (p <-> q), highlighting T -> F false traps, F -> T vacuous truths, or converse errors.',
      tautologies:
        'Use mode="classify_validity" with formulas like "p | ~p", "p & ~p", "(p & q) -> p", "(p -> q) & (p & ~q)", or "p & q".',
      inference:
        'Use mode="evaluate_formula" or mode="classify_validity" testing Rules of Inference (Modus Ponens, Modus Tollens, Disjunctive Syllogism) and Replacement (De Morgan, Double Negation) with ~p and ~q.',
      mixed:
        'Mix across propositions, connectives (~p, p & q, p | q), conditionals/biconditionals (p -> q, p <-> q), tautologies/contradictions, and rules of inference.',
    };

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate ${count} distinct Grade 11 General Mathematics propositional logic trial items using relatable everyday Senior High School situations (school, chores, weather, phones, math, sports, weekend plans — NOT sci-fi or mystery lore).
Competency focus: ${competency}. Difficulty level: ${difficulty} (1=foundational, 2=multi-premise, 3=tricky edge cases).
Rules:
- ${topicGuide[competency]}
- Write "questionPrompt" in direct first-person spoken dialogue or direct question text. NEVER start "questionPrompt" with speaker narration like "Dmitri asks:" or "Rose shouts:".
- Use ASCII logic operators inside "formula": ~ (not), & (and), | (or), -> (implies), <-> (iff), and only variables p and q.
- Keep all text concise, clear, and strictly in Pure English.
- Vary speakers among Rose, Marco, Sora, Myles, Hana, Dimitri, and Lukas.`,
        config: {
          systemInstruction:
            'You are a senior Grade 11 General Mathematics curriculum writer creating rigorous propositional logic items. Output valid JSON strictly adhering to the response schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                competency: { type: Type.STRING },
                promptType: { type: Type.STRING },
                speaker: { type: Type.STRING },
                stage: { type: Type.STRING },
                mode: { type: Type.STRING },
                utterance: { type: Type.STRING },
                nonPropKind: { type: Type.STRING },
                pText: { type: Type.STRING },
                pTruth: { type: Type.BOOLEAN },
                qText: { type: Type.STRING },
                qTruth: { type: Type.BOOLEAN },
                formula: { type: Type.STRING },
                questionPrompt: { type: Type.STRING },
              },
              required: [
                'competency',
                'promptType',
                'speaker',
                'stage',
                'mode',
                'utterance',
                'questionPrompt',
              ],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText) as GeminiRawItem[];
      const verified: TrialQuestion[] = [];

      for (let i = 0; i < parsed.length; i++) {
        const built = verifyAndBuildQuestion(parsed[i], difficulty, i);
        if (built) verified.push(built);
      }

      if (verified.length === 0) {
        res.status(422).json({
          error:
            'Generated items failed mathematical formula verification. Please retry.',
        });
        return;
      }

      res.json({ questions: verified });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini request failed.';
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LOCKDOWN: Logic Gates running on http://localhost:${PORT}`);
  });
}

startServer();
