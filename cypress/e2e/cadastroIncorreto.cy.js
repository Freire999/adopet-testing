describe('Página de cadastro - dados inválidos', () => {
  beforeEach(() => cy.visit('https://adopet-frontend-cypress.vercel.app/'))

  it('Não deve cadastrar com formulário vazio', () => {
    cy.get('[data-test="register-button"]').click()
    cy.get('[data-test="submit-button"]').click()
    cy.get('[data-test="submit-button"]').should('be.visible')
  })

  it('Não deve cadastrar com nome vazio, email inválido e senhas divergentes', () => {
    cy.get('[data-test="register-button"]').click()
    cy.get('[data-test="input-name"]').type(' ')
    cy.get('[data-test="input-email"]').type('Mateus')
    cy.get('[data-test="input-password"]').type('123')
    cy.get('[data-test="input-confirm-password"]').type('456')
    cy.get('[data-test="submit-button"]').click()
    cy.get('[data-test="submit-button"]').should('be.visible')
  })
})