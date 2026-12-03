import { savedData } from '../support/data'

/** Marks every card correct and collects what was shown. */
function collectCards(count: number) {
  const seen: { item: string; category: string; variant: string }[] = []
  for (let i = 0; i < count; i++) {
    cy.get('[data-test=card]').then($card => {
      seen.push({
        item: String($card.attr('data-item')),
        category: String($card.attr('data-category')),
        variant: String($card.attr('data-variant')),
      })
    })
    cy.get('[data-test=mark-skip]').click()
  }
  return cy.wrap(seen)
}

describe('practice flows', () => {
  it('mixes the chosen categories', () => {
    cy.visitApp('/')
    cy.get('[data-test=category-numbers]').click()
    cy.get('[data-test=length-30]').click()
    cy.get('[data-test=start]').click()
    collectCards(30).then(seen => {
      const categories = new Set(seen.map(s => s.category))
      expect([...categories].sort()).to.deep.equal(['letters', 'numbers'])
      seen.slice(1).forEach((s, i) => expect(s.item).not.to.equal(seen[i]!.item))
    })
  })

  it('uses only the enabled card styles', () => {
    cy.visitApp('/')
    cy.get('[data-test=category-letters]').click()
    cy.get('[data-test=category-numbers]').click()
    cy.get('[data-test=card-styles] summary').click()
    cy.get('[data-test=variant-numbers-numeral]').uncheck()
    cy.get('[data-test=variant-numbers-objects]').uncheck()
    // The last style in a category cannot be turned off.
    cy.get('[data-test=variant-numbers-fingers]').should('be.disabled')
    cy.get('[data-test=start]').click()
    collectCards(10).then(seen => {
      seen.forEach(s => {
        expect(s.variant).to.equal('fingers')
        expect(Number(s.item.split(':')[1])).to.be.at.most(10)
      })
    })
  })

  it('falls back to everything when Focus has no history', () => {
    cy.visitApp('/')
    cy.get('[data-test=flow-focus]').click()
    cy.get('[data-test=pool-notice]').should('contain', 'mixes all categories')
    cy.get('[data-test=start]').should('be.enabled')
  })

  it('focuses on items that are learning or need work', () => {
    cy.visit('/')
    cy.seed(
      savedData([
        ['letters:B', 'incorrect'],
        ['numbers:7', 'incorrect'],
        ['shapes:oval', 'correct'],
        ['shapes:oval', 'incorrect'],
        ['sight:the', 'correct'],
        ['sight:the', 'correct'],
        ['sight:the', 'correct'],
      ]),
    )
    cy.visitApp('/')
    cy.get('[data-test=flow-focus]').click()
    cy.get('[data-test=pool-notice]').should('not.exist')
    cy.get('[data-test=start]').click()
    collectCards(10).then(seen => {
      seen.forEach(s =>
        expect(['letters:B', 'numbers:7', 'shapes:oval']).to.include(s.item),
      )
    })
  })
})
