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

const moduleUrl = z
  .string()
  .regex(/^https:\/\/[^\s@?#\\]+\/[^\s?#\\]+(?:\?[^\s#]*)?$/)
  .refine((value) => {
    const url = URL.parse(value)
    return (
      url &&
      value === url.href &&
      !url.username &&
      !url.password &&
      widgetOriginSchema.safeParse(url.origin).success
    )
  }, 'Use a canonical HTTPS URL without credentials or fragment')

const artifactFields = {
  url: moduleUrl.regex(/^[^?]+$/, 'Remove the query string'),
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

const importName = z
  .string()
  .max(64)
  .regex(/^(?:@[a-z][a-z0-9-]*\/)?[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*$/)

export const maxWidgetScriptOrigins = 17

const manifestSchema = z
  .strictObject({
    widget: widgetSchema
      .pick({ integrity: true, security_policy: true })
      .extend({
        mode: z.literal('page').optional(),
        url: moduleUrl,
        imports: z
          .array(
            z.strictObject({
              name: importName.optional(),
              url: moduleUrl,
              integrity: widgetIntegritySchema,
            }),
          )
          .optional(),
      })
      .refine(
        ({ url, security_policy, imports = [] }) =>
          !imports.length ||
          (new Set(imports.map((file) => file.name ?? file.url)).size === imports.length &&
            new Set([url, security_policy.url, ...imports.map((file) => file.url)]).size ===
              imports.length + 2),
        'Use distinct artifact URLs and import names',
      )
      .refine((widget) => requestPublishers(widget).length <= maxWidgetScriptOrigins),
    images: z
      .strictObject({
        origins: z.array(widgetOriginSchema).min(1).max(16),
        reason: z.string().trim().min(1).max(512),
      })
      .optional(),
    disclosure: z.literal('full-json'),
  })
  .refine(
    ({ widget, images }) => widget.mode !== 'page' || (!widget.imports && !images),
    'Page publishers manage dependencies and images',
  )
export const displaySchema = z.strictObject({ url: moduleUrl })
export const displayGrantSchema = displaySchema.extend({
  display_only: z.literal(true),
  policy_url: moduleUrl,
  integrity: widgetIntegritySchema.optional(),
})
export type DisplayGrant = z.infer<typeof displayGrantSchema>

export function approvedDisplay(page: z.infer<typeof displaySchema>) {
  if (!('approval' in page)) return
  const grant = displayGrantSchema.safeParse(page.approval).data
  if (grant && grant.url === page.url) return { ...grant, mode: 'page' as const }
}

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
    'imports' | 'mode'
  >

export function requestPublishers(widget: {
  url: string
  imports?: { url: string }[] | undefined
}) {
  return [...new Set([widget, ...(widget.imports ?? [])].map((file) => new URL(file.url).origin))]
}
