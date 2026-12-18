import { z } from 'zod'
import { widgetIntegritySchema } from './widget-integrity.ts'

const widgetOriginPattern = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*(?::[0-9]+)?$/
export const widgetOriginSchema = z
  .string()
  .regex(widgetOriginPattern)
  .refine(
    (value) => URL.parse(value)?.origin === value,
    'Use a canonical HTTPS origin without a path',
  )

export const artifactFields = {
  url: z
    .string()
    .regex(/^https:\/\/[^\s@?#\\]+\/[^\s?#\\]+$/)
    .refine((value) => {
      const url = URL.parse(value)
      return (
        url &&
        value === url.href &&
        !url.username &&
        !url.password &&
        widgetOriginSchema.safeParse(url.origin).success
      )
    }, 'Use a canonical HTTPS artifact URL without credentials, query or fragment'),
  integrity: widgetIntegritySchema,
}
export const widgetSchema = z.strictObject({
  ...artifactFields,
  security_policy: z.strictObject(artifactFields, {
    error: 'Add security_policy with the reviewed HTTPS url and SHA-256 integrity or remove widget',
  }),
  connect: z.array(widgetOriginSchema).max(16).optional(),
  config: z.record(z.string(), z.union([z.string(), z.boolean(), z.number()])).optional(),
})

const fieldName = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/)
const operationSchema = z
  .strictObject({
    name: fieldName,
    method: z.literal('POST'),
    body: z.record(fieldName, z.string()),
    parameters: fieldName,
    resource: fieldName,
    inputs: z.record(fieldName, z.array(z.string().min(1).max(128)).min(1)),
    disclosure: z.literal('full-json'),
  })
  .refine(
    (op) => !Object.hasOwn(op.body, op.parameters) && !Object.hasOwn(op.inputs, op.resource),
    'Keep resource, parameter and literal bindings distinct',
  )
const manifestSchema = z.strictObject({
  widget: widgetSchema.pick({ url: true, integrity: true, security_policy: true }),
  operations: z
    .array(operationSchema)
    .min(1)
    .max(16)
    .refine((ops) => new Set(ops.map((op) => op.name)).size === ops.length),
})
export function readWidgetManifest(text: string) {
  try {
    if (new TextEncoder().encode(text).length > 65536) return
    return manifestSchema.safeParse(JSON.parse(text)).data
  } catch {
    return undefined
  }
}
