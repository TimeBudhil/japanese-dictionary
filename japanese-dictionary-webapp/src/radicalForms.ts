import { strings } from './strings'

/** The form to show for a radkfile character; a character not in the table shows as it is (R39.5, D211). */
export function radicalForm(standIn: string): string {
  return strings.radicals[standIn]?.form ?? standIn
}

/** Accessible name: the form and, when known, its meaning, like '亻 (person)'. */
export function radicalName(standIn: string): string {
  const meaning = strings.radicals[standIn]?.meaning
  const form = radicalForm(standIn)
  return meaning ? strings.radicalName(form, meaning) : form
}
