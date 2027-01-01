import { exercise } from '../domain/exercises'
import { BodyMap, MUSCLE_LABEL } from '../figures/BodyMap'
import { MovingFigure } from '../figures/Figure'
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

export function Cues({ id }: { id: string }) {
  return <ol className="steps">{exercise(id).cues.map((c) => <li key={c}>{c}</li>)}</ol>
}

export function ExerciseSheet({ id, onClose }: { id: string; onClose: () => void }) {
  return (
    <Sheet title={exercise(id).name} onClose={onClose}>
      <ExerciseArt id={id} />
      <Cues id={id} />
    </Sheet>
  )
}
