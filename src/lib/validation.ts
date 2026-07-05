/**
 * Zod validation schemas for all API request payloads.
 *
 * Every mutating API route parses its body through one of these schemas
 * before touching the database. This guards against malformed input,
 * invalid enum values, unsafe image URLs (e.g. `javascript:`), and
 * missing required fields.
 *
 * On validation failure the route returns HTTP 400 with a JSON body
 * `{ error: string, issues?: ZodIssue[] }`.
 */

import { z } from 'zod'

export { z } from 'zod'

/* ============================================================
   PRIMITIVES
   ============================================================ */

/** Hex color string — #RGB or #RRGGBB (case-insensitive). */
const hexColor = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Invalid hex color (use #RGB or #RRGGBB)')

/**
 * Image URL — must be a relative path, an http(s) URL, or a data: URL.
 * Rejects `javascript:`, `vbscript:`, and other dangerous schemes to
 * prevent XSS via the image src attribute.
 */
const safeImageUrl = z
  .string()
  .max(2048)
  .refine((url) => {
    const trimmed = url.trim()
    if (!trimmed) return false
    // Allow relative paths (e.g. /quiz-images/fire.webp)
    if (trimmed.startsWith('/')) return true
    // Allow data: URLs (base64 images uploaded as logos)
    if (trimmed.startsWith('data:image/')) return true
    // Allow http(s) URLs
    if (/^https?:\/\//i.test(trimmed)) return true
    // Reject everything else (javascript:, vbscript:, file:, etc.)
    return false
  }, 'Image URL must be a relative path, http(s) URL, or data:image URL')

/** Non-empty trimmed string. */
const nonEmptyString = z.string().trim().min(1)

/* ============================================================
   ENUMS
   ============================================================ */

export const QUESTION_TYPES = ['text', 'image', 'oral'] as const
export const DIFFICULTIES = ['easy', 'average', 'difficult'] as const
export const COMPETITION_STATUSES = ['IDLE', 'RUNNING', 'PAUSED', 'ENDED'] as const

const questionTypeSchema = z.enum(QUESTION_TYPES)
const difficultySchema = z.enum(DIFFICULTIES).nullable()

/* ============================================================
   CATEGORY SCHEMAS
   ============================================================ */

export const createCategorySchema = z.object({
  name: nonEmptyString.max(100),
  color: hexColor.default('#FFD700'),
  description: z.string().max(500).nullable().optional(),
})

export const updateCategorySchema = z.object({
  name: nonEmptyString.max(100).optional(),
  color: hexColor.optional(),
  description: z.string().max(500).nullable().optional(),
})

/* ============================================================
   QUESTION SCHEMAS
   ============================================================ */

export const createQuestionSchema = z.object({
  categoryId: nonEmptyString,
  text: nonEmptyString.max(2000),
  tagalog: z.string().max(2000).nullable().optional(),
  questionType: questionTypeSchema.default('text'),
  imageUrl: safeImageUrl.nullable().optional(),
  answerText: z.string().max(1000).nullable().optional(),
  explanation: z.string().max(2000).nullable().optional(),
  options: z.array(z.string()).optional(),
  correctAnswer: z.number().int().min(0).max(3).optional(),
  points: z.number().int().min(0).max(10000).default(100),
  difficulty: difficultySchema.optional(),
}).superRefine((val, ctx) => {
  if (val.questionType !== 'oral') {
    if (!val.options || val.options.length !== 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '4 options are required for text/image questions',
        path: ['options'],
      })
    }
    if (typeof val.correctAnswer !== 'number' || val.correctAnswer < 0 || val.correctAnswer > 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'correctAnswer must be 0-3 for text/image questions',
        path: ['correctAnswer'],
      })
    }
  }
  if (val.questionType === 'image' && !val.imageUrl) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'imageUrl is required for image questions',
      path: ['imageUrl'],
    })
  }
  if (val.questionType === 'oral' && !val.answerText) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'answerText is required for oral questions',
      path: ['answerText'],
    })
  }
})

export const updateQuestionSchema = z.object({
  categoryId: nonEmptyString.optional(),
  text: nonEmptyString.max(2000).optional(),
  tagalog: z.string().max(2000).nullable().optional(),
  questionType: questionTypeSchema.optional(),
  imageUrl: safeImageUrl.nullable().optional(),
  answerText: z.string().max(1000).nullable().optional(),
  explanation: z.string().max(2000).nullable().optional(),
  options: z.array(z.string().trim().min(1).max(500)).optional(),
  correctAnswer: z.number().int().min(0).max(3).optional(),
  points: z.number().int().min(0).max(10000).optional(),
  used: z.boolean().optional(),
  difficulty: difficultySchema.optional(),
}).superRefine((val, ctx) => {
  if (val.options !== undefined && val.options.length !== 4) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'options must have exactly 4 entries',
      path: ['options'],
    })
  }
})

/* ============================================================
   PARTICIPANT SCHEMAS
   ============================================================ */

export const createParticipantSchema = z.object({
  name: nonEmptyString.max(100),
  team: z.string().max(100).nullable().optional(),
  color: hexColor.default('#FF6B35'),
})

export const updateParticipantSchema = z.object({
  name: nonEmptyString.max(100).optional(),
  team: z.string().max(100).nullable().optional(),
  color: hexColor.optional(),
  score: z.number().int().min(0).optional(),
})

export const resetScoreSchema = z.object({
  resetScore: z.boolean().optional(),
}).strict()

/* ============================================================
   COMPETITION META SCHEMA
   ============================================================ */

export const competitionMetaSchema = z.object({
  title: z.string().max(200).optional(),
  subtitle: z.string().max(200).optional(),
}).strict()

/* ============================================================
   ACTION SCHEMA (POST /api/action)
   ============================================================ */

export const actionSchema = z.object({
  type: nonEmptyString.max(50),
  payload: z.any().optional(),
})

/* ============================================================
   IMPORT / EXPORT SCHEMAS
   ============================================================ */

export const importCategorySchema = z.object({
  name: nonEmptyString.max(100),
  color: hexColor.default('#FFD700'),
  description: z.string().max(500).nullable().optional(),
})

export const importQuestionSchema = z.object({
  question: z.string().optional(),
  text: z.string().optional(),
  category: z.string().optional(),
  tagalog: z.string().max(2000).optional(),
  questionType: questionTypeSchema.optional(),
  imageUrl: z.string().max(2048).optional(),
  answerText: z.string().max(1000).optional(),
  explanation: z.string().max(2000).optional(),
  optionA: z.string().optional(),
  optionB: z.string().optional(),
  optionC: z.string().optional(),
  optionD: z.string().optional(),
  correctAnswer: z.union([z.string(), z.number()]).optional(),
  points: z.number().int().min(0).max(10000).optional(),
})

export const importParticipantSchema = z.object({
  name: nonEmptyString.max(100),
  team: z.string().max(100).nullable().optional(),
  color: hexColor.optional(),
})

export const importPayloadSchema = z.object({
  questions: z.array(importQuestionSchema).optional(),
  participants: z.array(importParticipantSchema).optional(),
  categories: z.array(importCategorySchema).optional(),
  replace: z.boolean().optional(),
}).strict()

/* ============================================================
   HELPER — parse + format errors
   ============================================================ */

import { NextResponse } from 'next/server'

/**
 * Parse a request body against a zod schema. On success returns the
 * parsed data; on failure returns a NextResponse (400) the caller can
 * return directly.
 *
 * Usage:
 *   const parsed = parseBody(await req.json(), createCategorySchema)
 *   if (parsed instanceof NextResponse) return parsed
 *   // parsed is now the validated data
 */
export function parseBody<T>(
  body: unknown,
  schema: z.ZodType<T>,
): { ok: true; data: T } | { ok: false; response: NextResponse } {
  const result = schema.safeParse(body)
  if (result.success) {
    return { ok: true, data: result.data }
  }
  return {
    ok: false,
    response: NextResponse.json(
      {
        error: 'Validation failed',
        issues: result.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 },
    ),
  }
}
