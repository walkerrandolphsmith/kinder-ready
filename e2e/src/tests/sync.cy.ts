import { savedData } from '../support/data'

/**
 * Another tab writing to localStorage fires a `storage` event in this tab.
 * The open page must pick that write up, so its next save does not put back
 * an old copy and erase the other tab's answers.
 */
describe('two tabs open at once', () => {
  it('keeps answers saved in another tab when this tab changes a setting', () => {
    cy.visitApp('/')
    // This tab loaded with nothing saved. Now "another tab" saves 3 answers.
    const fromOtherTab = savedData([
      ['letters:A', 'correct'],
      ['letters:B', 'incorrect'],
      ['numbers:7', 'correct'],
    ])
    cy.window().then(win => {
      const value = JSON.stringify(fromOtherTab)
      const oldValue = win.localStorage.getItem('kinder-ready')
      win.localStorage.setItem('kinder-ready', value)
      win.dispatchEvent(
        new win.StorageEvent('storage', {
          key: 'kinder-ready',
          oldValue,
          newValue: value,
          storageArea: win.localStorage,
        }),
      )
    })
    // This (stale) tab changes a setting, which saves.
    cy.get('[data-test=length-20]').click()
    cy.window().then(win => {
      const saved = JSON.parse(win.localStorage.getItem('kinder-ready')!)
      expect(saved.attempts.map((a: { itemId: string }) => a.itemId)).to.deep.equal([
        'letters:A',
        'letters:B',
        'numbers:7',
      ])
      expect(saved.settings.sessionLength).to.equal(20)
    })
    cy.visitApp('/progress')
    cy.get('body').should('contain.text', 'A')
    cy.screenshot('sync-progress-after-other-tab', { capture: 'viewport' })
  })
})
