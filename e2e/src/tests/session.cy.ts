describe('a practice session', () => {
  it('records answers, updates progress and keeps it after a reload', () => {
    cy.visitApp('/')
    cy.get('[data-test=flow-categories]').should(
      'have.attr',
      'aria-checked',
      'true',
    )
    cy.get('[data-test=category-letters]').should(
      'have.attr',
      'aria-pressed',
      'true',
    )
    cy.get('[data-test=length-10]').click()
    cy.get('[data-test=start]').click()

    cy.get('[data-test=session]').should('be.visible')
    cy.get('[data-test=progress]').should('have.text', '1 / 10')
    cy.get('[data-test=cue]').should('contain', 'What letter is this?')
    cy.get('[data-test=card]').should('have.attr', 'data-category', 'letters')

    // Only the two marks are on the card; the rest is in the More menu.
    cy.get('[data-test=mark-skip]').should('not.be.visible')
    // The answer stays hidden until the parent peeks from the menu.
    cy.get('[data-test=card]')
      .invoke('attr', 'data-item')
      .then(itemId => {
        const letter = String(itemId).split(':')[1]
        cy.get('[data-test=cue]').should('not.contain', 'Answer:')
        cy.sessionAction('peek')
        cy.get('[data-test=session-menu]').should('not.be.visible')
        // A lowercase-only card answers "f", so match either case.
        cy.get('[data-test=cue]')
          .invoke('text')
          .should('match', new RegExp(`Answer:.*${letter}`, 'i'))
        cy.sessionAction('peek')
        cy.get('[data-test=cue]').should('not.contain', 'Answer:')
      })

    const mark = (what: 'correct' | 'incorrect' | 'skip') =>
      what === 'skip'
        ? cy.sessionAction('mark-skip')
        : cy.get(`[data-test=mark-${what}]`).click()

    mark('correct')
    mark('correct')
    cy.get('[data-test=progress]').should('have.text', '3 / 10')
    mark('incorrect')
    cy.get('[data-test=progress]').should('have.text', '4 / 10')
    cy.sessionAction('undo')
    cy.get('[data-test=progress]').should('have.text', '3 / 10')
    // Final marks: 6 correct, 3 incorrect, 1 skipped.
    mark('correct')
    mark('incorrect')
    mark('correct')
    mark('incorrect')
    mark('correct')
    mark('skip')
    mark('correct')
    mark('incorrect')

    cy.get('[data-test=summary]').should('be.visible')
    cy.get('[data-test=summary-score]').should(
      'have.text',
      '6 correct out of 9 (1 skipped)',
    )

    cy.get('[data-test=see-progress]').click()
    cy.location('pathname').should('eq', '/progress/')
    const checkProgress = () => {
      cy.get('[data-test=category-summary-letters]').within(() => {
        cy.get('[data-test=attempts]').should('have.text', '9')
        cy.get('[data-test=accuracy]').should('have.text', '67%')
      })
      cy.get('[data-test=category-summary-shapes]')
        .find('[data-test=attempts]')
        .should('have.text', '0')
      cy.get('[data-test=item-grid-letters] [data-test=item-cell]')
        .not('[data-status=new]')
        .should('have.length.at.least', 1)
      cy.get('[data-test=trend]').should('be.visible')
      cy.get('[data-test=mastery-rule]').should(
        'contain',
        'at least 3 of the last 4 answers correct',
      )
    }
    checkProgress()

    cy.reload()
    cy.get('[data-loaded="true"]').should('exist')
    checkProgress()
  })

  it('ends early and shows what was answered', () => {
    cy.visitApp('/')
    cy.get('[data-test=start]').click()
    cy.get('[data-test=mark-correct]').click()
    cy.sessionAction('end-session')
    // With a card marked, ending asks first.
    cy.get('[data-test=confirm-end]').click()
    cy.get('[data-test=summary-score]').should(
      'have.text',
      '1 correct out of 1',
    )
    cy.get('[data-test=summary-done]').click()
    cy.get('[data-test=setup]').should('be.visible')
  })

  it('keeps the extra actions in a menu that closes every usual way', () => {
    cy.visitApp('/')
    cy.get('[data-test=start]').click()
    const open = () => {
      cy.get('[data-test=session-menu-open]').click()
      cy.get('[data-test=session-menu]').should('be.visible')
    }
    const closed = () =>
      cy.get('[data-test=session-menu]').should('not.be.visible')

    // Nothing to undo yet, so Undo is off.
    open()
    cy.get('[data-test=undo]')
      .should('be.disabled')
      .and('have.css', 'cursor', 'not-allowed')
    // Every enabled control shows the pointer.
    for (const control of ['mark-skip', 'peek', 'end-session', 'menu-close'])
      cy.get(`[data-test=${control}]`).should('have.css', 'cursor', 'pointer')
    // The close button, Escape and a tap outside each close it.
    cy.get('[data-test=menu-close]').click()
    closed()
    open()
    // Focus starts inside the menu.
    cy.focused().should('have.attr', 'data-test', 'menu-close').type('{esc}')
    closed()
    open()
    cy.get('[data-test=session-menu]').click(5, 5)
    closed()

    // After a mark, End asks first, and Keep going returns to the same card.
    cy.get('[data-test=mark-correct]').click()
    cy.get('[data-test=card]')
      .invoke('attr', 'data-item')
      .then(item => {
        open()
        cy.get('[data-test=undo]').should('not.be.disabled')
        cy.get('[data-test=end-session]').click()
        cy.get('[data-test=cancel-end]').click()
        cy.get('[data-test=menu-close]').click()
        closed()
        cy.get('[data-test=card]').should('have.attr', 'data-item', item)
        cy.get('[data-test=progress]').should('have.text', '2 / 10')
      })
  })
})
