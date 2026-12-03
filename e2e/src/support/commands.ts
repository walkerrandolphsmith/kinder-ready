/// <reference types="cypress" />

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Visits a page and waits until it has read localStorage. */
      visitApp(path?: string): Chainable<void>
      /** Seeds localStorage with saved data before the page loads. */
      seed(data: unknown): Chainable<void>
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

export {}
