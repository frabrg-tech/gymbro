import { exercise } from '../domain/exercises'
import { BodyMap, MUSCLE_LABEL } from '../figures/BodyMap'
import { MistakePictures, MovingFigure } from '../figures/Figure'
import { MISTAKES } from '../figures/mistakes'
import { Sheet } from '../ui/kit'

/** How the exercise moves and which muscles it trains. */
export function ExerciseArt({ id }: { id: string }) {
  const [main, ...helpers] = exercise(id).muscles
  return (
    <div className="art">
      <MovingFigure id={id} />
      <BodyMap main={[main!]} helpers={helpers} />
      <p><i className="dot main" /><b>{MUSCLE_LABEL[main!]}</b>{helpers.length > 0 && <><i className="dot helper" />{helpers.map((m) => MUSCLE_LABEL[m]).join(', ')}</>}</p>
    </div>
  )
}

/** The steps, then the mistake to avoid. */
export function HowTo({ id }: { id: string }) {
  const mistake = MISTAKES[id]
  return (
    <div className="how-to">
      <ol className="steps">{exercise(id).cues.map((c) => <li key={c}>{c}</li>)}</ol>
      {mistake && (
        <section aria-label="What to avoid">
          <h3>What to avoid</h3>
          <MistakePictures id={id} />
          <p><b>{mistake.avoid}</b> {mistake.instead}</p>
          <p><b>Also watch out for:</b> {mistake.also}</p>
        </section>
      )}
      <p className="muted">Stop if you feel sharp pain. Tired muscles are fine, painful joints are not.</p>
    </div>
  )
}

export function ExerciseSheet({ id, onClose }: { id: string; onClose: () => void }) {
  return (
    <Sheet title={exercise(id).name} onClose={onClose}>
      <ExerciseArt id={id} />
      <HowTo id={id} />
    </Sheet>
  )
}
