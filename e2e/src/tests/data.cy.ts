import { savedData } from '../support/data'

function exportName() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `kinder-ready-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

describe('export, import and reset', () => {
  it('exports, resets with confirmation, then imports the file back', () => {
    cy.visit('/')
    cy.seed(
      savedData(
        [
          ['letters:A', 'correct'],
          ['letters:A', 'correct'],
          ['letters:A', 'correct'],
          ['letters:B', 'incorrect'],
        ],
        { sessionLength: 30 },
      ),
    )
    cy.visitApp('/progress/')
    cy.get('[data-test=item-grid-letters] [data-item="letters:A"]').should(
      'have.attr',
      'data-status',
      'mastered',
    )

    cy.visitApp('/')
    cy.get('[data-test=length-30]').should('have.attr', 'aria-checked', 'true')
    cy.visitApp('/settings/')
    cy.get('[data-test=export]').click()
    const file = `${Cypress.config('downloadsFolder')}/${exportName()}`
    cy.readFile(file).then(exported => {
      expect(exported.app).to.equal('kinder-ready')
      expect(exported.data.attempts).to.have.length(4)
    })

    cy.get('[data-test=reset]').click()
    cy.get('[data-test=reset-confirm]').should('be.visible')
    cy.get('[data-test=reset-confirm-yes]').click()
    cy.visitApp('/')
    cy.get('[data-test=length-30]').should('have.attr', 'aria-checked', 'false')
    cy.visitApp('/progress/')
    cy.get('[data-test=progress-empty]').should('be.visible')

    cy.visitApp('/settings/')
    cy.get('[data-test=import-file]').selectFile(file, { force: true })
    cy.get('[data-test=import-confirm]').should('contain', '4 answers')
    cy.get('[data-test=import-confirm-yes]').click()
    cy.get('[data-test=settings-message]').should('contain', 'Import complete')

    cy.reload()
    cy.visitApp('/')
    cy.get('[data-test=length-30]').should('have.attr', 'aria-checked', 'true')
    cy.visitApp('/progress/')
    cy.get('[data-test=item-grid-letters] [data-item="letters:A"]').should(
      'have.attr',
      'data-status',
      'mastered',
    )
    cy.get('[data-test=item-grid-letters] [data-item="letters:B"]').should(
      'have.attr',
      'data-status',
      'needs-work',
    )
  })

  it('rejects a file that is not an export', () => {
    cy.visitApp('/settings/')
    cy.get('[data-test=import-file]').selectFile(
      {
        contents: Cypress.Buffer.from('{"hello": "world"}'),
        fileName: 'other.json',
      },
      { force: true },
    )
    cy.get('[data-test=settings-message]').should('contain', 'Could not import')
    cy.get('[data-test=import-confirm]').should('not.exist')
  })

  it('recovers from unreadable saved data without crashing', () => {
    cy.visit('/')
    cy.window().then(win => win.localStorage.setItem('kinder-ready', '{oops'))
    cy.visitApp('/')
    cy.get('[data-test=storage-notice]').should('contain', 'could not be read')
    cy.window().then(win => {
      const keys = Object.keys(win.localStorage)
      expect(keys.some(k => k.startsWith('kinder-ready:backup:'))).to.equal(true)
    })
  })
})
