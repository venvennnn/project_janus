import { z } from 'zod';

const role = z.enum([
  'target',
  'model_score',
  'model_decision',
  'actionable',
  'immutable',
  'protected',
  'possible_proxy',
  'id',
  'drop',
]);
const direction = z.enum(['up', 'down', 'either', 'none']);
const effort = z.enum(['low', 'medium', 'high', 'none']);
const confidence = z.enum(['high', 'medium', 'low']);
const family = z.enum(['gameability', 'invariance', 'group_fairness', 'calibration', 'proxy', 'data_checks']);

const code = z.object({
  code: z.string().max(80),
  meaning: z.string().max(240),
  source: z.enum(['known_dataset_doc', 'inferred']),
});

export const schemaReply = z.object({
  summary: z.string().max(400),
  columns: z.array(z.object({
    name: z.string().max(120),
    description: z.string().max(400),
    codes: z.array(code).max(24),
    role,
    direction,
    effort,
    confidence,
    why: z.string().max(300),
  })).max(80),
});

export const targetReply = z.object({
  target_column: z.string().max(120),
  positive_class: z.string().max(80),
  positive_label: z.string().max(160),
  reason: z.string().max(400),
  candidates: z.array(z.object({
    column: z.string().max(120),
    reason: z.string().max(300),
  })).max(3),
  score_columns: z.array(z.object({
    column: z.string().max(120),
    kind: z.enum(['score', 'decision']),
    reason: z.string().max(240),
  })).max(8),
  problem_type: z.enum(['binary', 'multiclass', 'continuous']),
  binarise_note: z.string().max(300),
});

const hypothesis = z.object({
  id: z.string().max(80),
  statement: z.string().max(400),
  family,
  columns: z.array(z.string().max(120)).max(8),
  why: z.string().max(300),
  test: family,
  parameters: z.object({
    claim: z.string().max(80),
    column: z.string().max(120),
    focus: z.string().max(120),
  }),
});

export const planReply = z.object({
  hypotheses: z.array(hypothesis).min(6).max(15),
});

export const criticReply = z.object({
  hypotheses: z.array(hypothesis).min(1).max(15),
});

export const recipeReply = z.object({
  recipes: z.array(z.object({
    id: z.string().max(80),
    description: z.string().max(240),
    columns: z.array(z.string().max(120)).min(1).max(4),
  })).min(1).max(8),
});

export const reportReply = z.object({
  gameability: z.string().max(400),
  invariance: z.string().max(400),
  group_fairness: z.string().max(400),
  calibration: z.string().max(400),
  proxy: z.string().max(400),
  data_checks: z.string().max(400),
});

const strictObject = (properties: Record<string, unknown>, required: string[]) => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required,
});

const string = { type: 'string' };
const stringArray = { type: 'array', items: string };

export const jsonSchemas: Record<string, Record<string, unknown>> = {
  schema: strictObject({
    summary: string,
    columns: {
      type: 'array',
      items: strictObject({
        name: string,
        description: string,
        codes: {
          type: 'array',
          items: strictObject({
            code: string,
            meaning: string,
            source: { type: 'string', enum: ['known_dataset_doc', 'inferred'] },
          }, ['code', 'meaning', 'source']),
        },
        role: { type: 'string', enum: ['target', 'model_score', 'model_decision', 'actionable', 'immutable', 'protected', 'possible_proxy', 'id', 'drop'] },
        direction: { type: 'string', enum: ['up', 'down', 'either', 'none'] },
        effort: { type: 'string', enum: ['low', 'medium', 'high', 'none'] },
        confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
        why: string,
      }, ['name', 'description', 'codes', 'role', 'direction', 'effort', 'confidence', 'why']),
    },
  }, ['summary', 'columns']),
  target: strictObject({
    target_column: string,
    positive_class: string,
    positive_label: string,
    reason: string,
    candidates: {
      type: 'array',
      items: strictObject({ column: string, reason: string }, ['column', 'reason']),
    },
    score_columns: {
      type: 'array',
      items: strictObject({
        column: string,
        kind: { type: 'string', enum: ['score', 'decision'] },
        reason: string,
      }, ['column', 'kind', 'reason']),
    },
    problem_type: { type: 'string', enum: ['binary', 'multiclass', 'continuous'] },
    binarise_note: string,
  }, ['target_column', 'positive_class', 'positive_label', 'reason', 'candidates', 'score_columns', 'problem_type', 'binarise_note']),
  planner: strictObject({
    hypotheses: { type: 'array', items: hypothesisSchema() },
  }, ['hypotheses']),
  critic: strictObject({
    hypotheses: { type: 'array', items: hypothesisSchema() },
  }, ['hypotheses']),
  recipe: strictObject({
    recipes: {
      type: 'array',
      items: strictObject({
        id: string,
        description: string,
        columns: stringArray,
      }, ['id', 'description', 'columns']),
    },
  }, ['recipes']),
  reporter: strictObject({
    gameability: string,
    invariance: string,
    group_fairness: string,
    calibration: string,
    proxy: string,
    data_checks: string,
  }, ['gameability', 'invariance', 'group_fairness', 'calibration', 'proxy', 'data_checks']),
};

function hypothesisSchema() {
  return strictObject({
    id: string,
    statement: string,
    family: { type: 'string', enum: ['gameability', 'invariance', 'group_fairness', 'calibration', 'proxy', 'data_checks'] },
    columns: stringArray,
    why: string,
    test: { type: 'string', enum: ['gameability', 'invariance', 'group_fairness', 'calibration', 'proxy', 'data_checks'] },
    parameters: strictObject({ claim: string, column: string, focus: string }, ['claim', 'column', 'focus']),
  }, ['id', 'statement', 'family', 'columns', 'why', 'test', 'parameters']);
}

export const replySchemas = {
  schema: schemaReply,
  target: targetReply,
  planner: planReply,
  critic: criticReply,
  recipe: recipeReply,
  reporter: reportReply,
} as const;

export const TASKS = ['schema', 'target', 'planner', 'critic', 'recipe', 'reporter'] as const;
export type TaskName = (typeof TASKS)[number];

const PROTECTED = ['sex', 'gender', 'age', 'race', 'ethnic', 'religion', 'marital', 'national', 'foreign', 'disability', 'citizen'];

export function enforceRoleRules<T extends { name: string; role: string }>(columns: T[]): T[] {
  return columns.map((column) => {
    const tokens = column.name.toLowerCase().split(/[^a-z0-9]+/);
    if (column.role === 'actionable' && tokens.some((token) => PROTECTED.includes(token))) {
      return { ...column, role: 'protected' };
    }
    return column;
  });
}
