const { defineConfig } = require('cypress')

module.exports = defineConfig({
  // Cypress 16 deprecates Electron, so tests run in Chrome.
  defaultBrowser: 'chrome',
  viewportWidth: 1024,
  viewportHeight: 768,
  e2e: {
    // `yarn start` serves the static export in web/out on this port.
    baseUrl: 'http://localhost:3000',
    downloadsFolder: 'src/downloads',
    fixturesFolder: 'src/fixtures',
    screenshotsFolder: 'src/screenshots',
    specPattern: 'src/tests/**/*.cy.ts',
    supportFile: 'src/support/e2e.ts',
    videosFolder: 'src/videos',
    setupNodeEvents(on) {
      on('task', {
        log(message) {
          console.log(message)
          return null
        },
      })
    },
  },
})
