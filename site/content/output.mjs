// What the command printed for real apps, kept as text because compiling them takes a while.
// The shop is site/demo, with a price in #B8B8BC or a wrong field name. Long lines are cut at `…`.
export const output = {
  contrast: `✗ price/sale (light)
  Elements must meet minimum color contrast ratio thresholds (color-contrast)
  <span class="bn-raw">R$ 48</span>

4 stories opened, light and dark. 1 with problems.`,
  looks: `✗ price/sale (dark)
  It looks different.
  before: stories/pictures/win32/dark/price/sale.png
  now: .rubrica/pictures/dark/price/sale.png`,
  refused: `✗ button
    button/primary
    button/danger
    button/busy
  price
    price/sale

[check] rejected unknown_field: no \`stat\` field on stories.button.State:
did you mean \`state\`? it has \`state\`, \`label\`, \`kind\`
  --> stories/button.blood:18:84`,
  rubro: `120 stories opened, light and dark. No problems.`,
}
