import { strings } from '../strings'

/** Credits every data source with its licence link, plus contact information (R25.1). */
export function AboutPage() {
  return (
    <section>
      <h2>{strings.aboutHeading}</h2>
      <p>{strings.aboutIntro}</p>
      <ul aria-label={strings.aboutSourcesLabel}>
        {strings.aboutSources.map((s) => (
          <li key={s.name}>
            <strong>{s.name}</strong>{' '}
            {s.use}{' '}
            <a href={s.href} rel="noreferrer">
              {s.licence}
            </a>
            {'note' in s && <> {s.note}</>}
          </li>
        ))}
      </ul>
      <h3>{strings.aboutContactLabel}</h3>
      <p>
        <a href={strings.aboutContactValue} rel="noreferrer">
          {strings.aboutContactValue}
        </a>
      </p>
    </section>
  )
}
