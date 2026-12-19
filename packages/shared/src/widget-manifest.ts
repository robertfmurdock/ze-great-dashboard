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

const artifactFields = {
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

export const widgetBindingSchema = z.strictObject({
  integrity: widgetIntegritySchema,
  endpoint: artifactFields.url,
  resource: z.string().min(1).max(128),
})
type WidgetBinding = z.infer<typeof widgetBindingSchema>
const bindingFields = widgetBindingSchema.keyof().options

export function sameWidgetBinding(a: WidgetBinding, b: WidgetBinding) {
  return bindingFields.every((field) => a[field] === b[field])
}

// Grants also hold a credential name and board entries hold the full manifest.
export function publicWidgetBinding({
  integrity,
  endpoint,
  resource,
}: WidgetBinding): WidgetBinding {
  return { integrity, endpoint, resource }
}

export const widgetSchema = z.strictObject({
  ...artifactFields,
  security_policy: z.strictObject(artifactFields, {
    error: 'Add security_policy with the reviewed HTTPS url and SHA-256 integrity or remove widget',
  }),
  connect: z.array(widgetOriginSchema).max(16).optional(),
  config: z.record(z.string(), z.union([z.string(), z.boolean(), z.number()])).optional(),
})

const manifestSchema = z.strictObject({
  widget: widgetSchema
    .pick({ url: true, integrity: true, security_policy: true })
    .extend({
      imports: z
        .array(
          z.strictObject({
            name: z
              .string()
              .regex(/^[a-z][a-z0-9-]{0,63}$/)
              .optional(),
            ...artifactFields,
          }),
        )
        .max(15)
        .optional(),
    })
    .refine(
      ({ url, security_policy, imports = [] }) =>
        !imports.length ||
        (new Set(imports.map((file) => file.name ?? file.url)).size === imports.length &&
          new Set([url, security_policy.url, ...imports.map((file) => file.url)]).size ===
            imports.length + 2),
      'Use distinct artifact URLs and import names',
    ),
  images: z
    .strictObject({
      origins: z.array(widgetOriginSchema).min(1).max(16),
      reason: z.string().trim().min(1).max(512),
    })
    .optional(),
  disclosure: z.literal('full-json'),
})
export function readWidgetManifest(text: string) {
  try {
    if (new TextEncoder().encode(text).length > 65536) return
    return manifestSchema.safeParse(JSON.parse(text)).data
  } catch {
    return undefined
  }
}

export type SessionWidget = z.infer<typeof widgetSchema> & { imageBinding?: WidgetBinding } & Pick<
    z.infer<typeof manifestSchema>['widget'],
    'imports'
  >

export function requestPublishers(widget: SessionWidget) {
  return [...new Set([widget, ...(widget.imports ?? [])].map((file) => new URL(file.url).origin))]
}
