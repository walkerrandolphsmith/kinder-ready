describe('backstage', () => {
  it('opens from the setup screen and shows every section', () => {
    cy.visitApp('/')
    cy.get('nav[aria-label=Main] a')
      .contains('Backstage')
      .should('have.css', 'cursor', 'pointer')
      .click()
    cy.location('pathname').should('eq', '/backstage/')
    cy.get('[data-test=backstage]').should('be.visible')
    cy.get('nav[aria-label=Main] a')
      .contains('Backstage')
      .should('have.attr', 'aria-current', 'page')

    for (const id of ['terms', 'teaching-order', 'difficulty', 'speech'])
      cy.get(`[data-test=backstage-${id}]`).should('exist')

    cy.get('[data-test=term-consonant-digraph]')
      .should('contain', 'shhhh')
      .and('contain', 'In the app')
    cy.get('[data-test=backstage-teaching-order] ol > li').should(
      'have.length',
      6,
    )
    cy.get('[data-test=speech-age]').should('have.length', 4)
    cy.get('[data-test=scoring-guidance]').should('contain', 'wabbit')
  })

  it('jumps to a section from its link', () => {
    cy.visit('/backstage/')
    cy.get('[data-test=backstage-link-speech]')
      .should('have.css', 'cursor', 'pointer')
      .click()
    cy.location('hash').should('eq', '#speech')
    cy.get('[data-test=backstage-speech]').should('be.visible')
  })

  it('stays out of the practice session', () => {
    cy.visitApp('/')
    cy.get('[data-test=start]').click()
    cy.get('[data-test=card]').should('be.visible')
    cy.contains('a', 'Backstage').should('not.exist')
  })
})
