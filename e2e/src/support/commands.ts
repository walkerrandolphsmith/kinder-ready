/// <reference types="cypress" />

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Visits a page and waits until it has read localStorage. */
      visitApp(path?: string): Chainable<void>
      /** Seeds localStorage with saved data before the page loads. */
      seed(data: unknown): Chainable<void>
      /** Opens the session's More menu and taps one of its actions. */
      sessionAction(
        action: 'mark-skip' | 'peek' | 'undo' | 'end-session',
      ): Chainable<void>
      /**
       * Serves the synthetic sound bundle in src/fixtures/sounds at /sounds
       * (tones and a made-up mouth, not Azure output), or a 404 for the
       * manifest when `missing` is set, as on a build without the key.
       */
      serveSounds(options?: { missing?: boolean }): Chainable<void>
    }
  }
}

Cypress.Commands.add('visitApp', (path = '/') => {
  cy.visit(path)
  cy.get('[data-loaded="true"]').should('exist')
})

Cypress.Commands.add('seed', (data: unknown) => {
  cy.window().then(win => {
    win.localStorage.setItem('kinder-ready', JSON.stringify(data))
  })
})

Cypress.Commands.add('sessionAction', action => {
  cy.get('[data-test=session-menu-open]').click()
  cy.get('[data-test=session-menu]').should('be.visible')
  cy.get(`[data-test=${action}]`).click()
})

const CONTENT_TYPES: Record<string, string> = {
  json: 'application/json',
  svg: 'image/svg+xml',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
}

Cypress.Commands.add('serveSounds', ({ missing = false } = {}) => {
  if (missing) {
    cy.intercept('GET', '/sounds/**', { statusCode: 404, body: 'Not found' })
    return
  }
  cy.intercept('GET', '/sounds/**', req => {
    const rel = new URL(req.url).pathname.replace(/^\/sounds\//, '')
    const ext = rel.split('.').pop() ?? ''
    const binary = ext === 'wav' || ext === 'mp3'
    req.reply({
      fixture: `sounds/${rel}${binary ? ',null' : ''}`,
      headers: { 'content-type': CONTENT_TYPES[ext] ?? 'text/plain' },
    })
  })
})

export {}
