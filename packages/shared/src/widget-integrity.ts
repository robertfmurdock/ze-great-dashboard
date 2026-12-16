import { z } from 'zod'
export const widgetIntegritySchema = z
  .string()
  .regex(
    /^sha256-[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/,
    'Pin the file with a base64 SHA-256 digest',
  )
