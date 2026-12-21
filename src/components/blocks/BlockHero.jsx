import { Container, FactGrid, PageHero } from '../ui'
import { Actions } from './BlockSection'

export default function BlockHero({ hero, fallbackTitle }) {
  const title = hero?.title || fallbackTitle
  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow}
        title={
          <>
            {title}
            {hero?.subtitle && <span className="du-hero__subtitle">{hero.subtitle}</span>}
          </>
        }
        lead={hero?.lead}
        image={hero?.image}
        size={hero?.image ? 'lg' : 'md'}
        actions={hero?.actions && <Actions actions={hero.actions} light={Boolean(hero.image)} />}
      />
      {hero?.facts && (
        <Container className="du-hero-facts">
          <FactGrid items={hero.facts} />
        </Container>
      )}
    </>
  )
}
