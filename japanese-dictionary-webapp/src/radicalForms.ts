import { strings } from './strings'

/** Display-only map from radkfile's stand-in characters to the real radical forms (R39.5, D211).
 * The API and the URL keep the stand-in; meanings live in strings.ts (N4.5). */
const forms: Record<string, string> = {
  化: '亻',
  个: '𠆢',
  并: '丷',
  刈: '刂',
  込: '辶',
  尚: '⺌',
  忙: '忄',
  扎: '扌',
  汁: '氵',
  犯: '犭',
  艾: '艹',
  邦: '⻏',
  阡: '⻖',
  老: '耂',
  杰: '灬',
  礼: '礻',
  疔: '疒',
  初: '衤',
  買: '罒',
}

/** The form to show for a radkfile character; a character not in the map shows as it is. */
export function radicalForm(standIn: string): string {
  return forms[standIn] ?? standIn
}

/** Accessible name: the form and, when known, its meaning, like '亻 (person)'. */
export function radicalName(standIn: string): string {
  const form = radicalForm(standIn)
  const meaning = strings.radicalMeanings[standIn]
  return meaning ? strings.radicalName(form, meaning) : form
}
