/** Picks only these letters on the Learn setup screen (a, m, s, t start on). */
function pickLetters(wanted: string[]) {
  for (const letter of wanted)
    cy.get(`[data-test=learn-letter-${letter}]`).then($tile => {
      if ($tile.attr('aria-checked') !== 'true') cy.wrap($tile).click()
    })
  for (const letter of ['a', 'm', 's', 't'].filter(l => !wanted.includes(l)))
    cy.get(`[data-test=learn-letter-${letter}]`).then($tile => {
      if ($tile.attr('aria-checked') === 'true') cy.wrap($tile).click()
    })
}

describe('Learn letter sounds', () => {
  it('says so when the sounds were not generated', () => {
    cy.serveSounds({ missing: true })
    cy.visitApp('/learn/')
    cy.get('[data-test=sounds-missing]')
      .should('be.visible')
      .and('contain', 'not generated')
    cy.get('[data-test=learn-start]').should('be.disabled')
    cy.get('[data-test=voice-picker]').should('not.exist')
    // The lessons can still be looked at and chosen.
    cy.get('[data-test=learn-mode-words]')
      .should('have.css', 'cursor', 'pointer')
      .click()
      .should('have.attr', 'aria-checked', 'true')
  })

  it('teaches a sound with the mouth, in the pinned voice', () => {
    cy.serveSounds()
    cy.visitApp('/learn/')
    cy.get('[data-test=sounds-missing]').should('not.exist')
    // Ana is the default voice; only generated voices are offered.
    cy.get('[data-test=voice-ana]').should('have.attr', 'aria-checked', 'true')
    cy.get('[data-test=voice-guy]').should('not.exist')
    cy.get('[data-test=voice-jenny]')
      .should('have.css', 'cursor', 'pointer')
      .click()
      .should('have.attr', 'aria-checked', 'true')
    pickLetters(['m', 's'])
    cy.get('[data-test=learn-mode-sound]').click()
    cy.get('[data-test=learn-start]').click()

    cy.get('[data-test=lesson]')
      .should('have.attr', 'data-letter', 'm')
      .and('have.attr', 'data-voice', 'jenny')
    cy.get('[data-test=progress]').should('have.text', '1 / 2')
    cy.get('[data-test=sound-label]').should('have.text', '/m/')
    cy.get('[data-test=mouth-tip]').should('contain', 'Close your lips')
    cy.get('[data-test=stage]').should('have.attr', 'data-ready', 'true')
    // The mouth's own clock is stopped: only the audio moves it.
    cy.get('[data-test=mouth] svg').should($svg => {
      const svg = $svg[0] as unknown as SVGSVGElement
      expect(svg.animationsPaused()).to.equal(true)
    })

    cy.get('[data-test=play-sound]').click()
    cy.get('[data-test=stage]').should('have.attr', 'data-playing', 'true')
    cy.get('[data-test=stage]').should('have.attr', 'data-playing', 'false')
    cy.get('[data-test=play-name]').should('be.enabled')

    cy.get('[data-test=lesson-next]').click()
    cy.get('[data-test=lesson]').should('have.attr', 'data-letter', 's')
    cy.get('[data-test=lesson-next]').should('contain', 'Finish').click()
    cy.get('[data-test=lesson-summary]').should('contain', 'Great listening')

    // The voice choice is saved with the other settings.
    cy.reload()
    cy.get('[data-test=voice-jenny]').should(
      'have.attr',
      'aria-checked',
      'true',
    )
  })

  it('lights up each letter of a word as it is said', () => {
    cy.serveSounds()
    cy.visitApp('/learn/')
    pickLetters(['m'])
    cy.get('[data-test=learn-mode-words]').click()
    cy.get('[data-test=learn-start]').click()

    cy.get('[data-test=lesson-word]').should('have.attr', 'data-word', 'mom')
    cy.get('[data-test=cue]').should(
      'contain',
      'What other word starts with /m/?',
    )
    cy.get('[data-test=spoken-text] [data-target=true]').should(
      'have.text',
      'm',
    )
    cy.get('[data-test=stage]').should('have.attr', 'data-ready', 'true')
    cy.get('[data-test=play-word]').click()
    cy.get('[data-test=spoken-text] [data-active=true]').should('exist')
    cy.get('[data-test=stage]').should('have.attr', 'data-playing', 'false')
    cy.get('[data-test=spoken-text] [data-active=true]').should('not.exist')

    cy.get('[data-test=word-map]').click()
    cy.get('[data-test=lesson-word]').should('have.attr', 'data-word', 'map')
  })

  it('saves Say it back marks under Letter sounds', () => {
    cy.serveSounds()
    cy.visitApp('/learn/')
    pickLetters(['m', 's'])
    cy.get('[data-test=voice-mix]').click()
    cy.get('[data-test=learn-mode-say]').click()
    cy.get('[data-test=learn-start]').click()

    cy.get('[data-test=cue]').should('contain', 'Now you say it')
    cy.get('[data-test=mark-correct]').click()
    cy.get('[data-test=progress]').should('have.text', '2 / 2')
    // Incorrect shows the sound again before going on.
    cy.get('[data-test=mark-incorrect]').click()
    cy.get('[data-test=cue]').should('contain', 'Listen again')
    cy.get('[data-test=mouth-tip]').should('be.visible')
    cy.get('[data-test=lesson-next]').click()
    cy.get('[data-test=lesson-score]').should('contain', '1 of 2')

    cy.visitApp('/progress/')
    cy.get('[data-test=category-summary-sounds]').within(() => {
      cy.get('[data-test=accuracy]').should('have.text', '50%')
      cy.get('[data-test=attempts]').should('have.text', '2')
    })
  })
})
