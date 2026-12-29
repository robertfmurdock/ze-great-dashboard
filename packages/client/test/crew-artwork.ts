import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'yaml'

export const approval = `sha256-${'B'.repeat(43)}=`
export function crewArtwork() {
  const board = parse(
    readFileSync(resolve(import.meta.dirname, '../../../boards/crew-art.yaml'), 'utf8'),
  ).boards.builds
  const panel = board.panels[0]
  panel.detail_widget.approved = approval
  return panel
}
