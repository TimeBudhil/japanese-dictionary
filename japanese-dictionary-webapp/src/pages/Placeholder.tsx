import { strings } from '../strings'

/** A route that exists so the top bar can link to it; its page arrives in a later task. */
export function Placeholder({ heading }: { heading: string }) {
  return (
    <section>
      <h2>{heading}</h2>
      <p>{strings.placeholderSoon}</p>
    </section>
  )
}
