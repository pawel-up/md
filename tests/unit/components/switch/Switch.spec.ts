import { fixture, html, nextFrame, test, type TestContext } from '@pawel-up/lupa/testing'
import { UiSwitchElement } from '../../../../src/components/switch/ui-switch.js'

import '../../../../src/components/switch/ui-switch.js'

test.group('Switch', () => {
  async function basicFixture(): Promise<UiSwitchElement> {
    return fixture(html`<ui-switch></ui-switch>`)
  }

  async function checkedFixture(): Promise<UiSwitchElement> {
    return fixture(html`<ui-switch checked></ui-switch>`)
  }

  async function formFixture(): Promise<HTMLFormElement> {
    return fixture(html`
      <form>
        <ui-switch name="notifications" value="enabled" checked></ui-switch>
      </form>
    `)
  }

  function assertConcentricAlignment(
    assert: TestContext['assert'],
    sw: UiSwitchElement,
    expectedOffsetX: number,
    expectedOffsetY: number
  ): void {
    const hostRect = sw.getBoundingClientRect()
    const track = sw.shadowRoot?.querySelector('.track')
    const thumb = sw.shadowRoot?.querySelector('.thumb')
    const state = sw.shadowRoot?.querySelector('.state')
    assert.isOk(track)
    assert.isOk(thumb)
    assert.isOk(state)

    if (track && thumb && state) {
      const trackRect = track.getBoundingClientRect()
      const thumbRect = thumb.getBoundingClientRect()
      const stateRect = state.getBoundingClientRect()

      const expectedCenterX = hostRect.left + expectedOffsetX
      const expectedCenterY = hostRect.top + expectedOffsetY

      assert.closeTo(trackRect.top + trackRect.height / 2, expectedCenterY, 0.5)
      assert.closeTo(thumbRect.top + thumbRect.height / 2, expectedCenterY, 0.5)
      assert.closeTo(stateRect.top + stateRect.height / 2, expectedCenterY, 0.5)
      assert.closeTo(thumbRect.left + thumbRect.width / 2, expectedCenterX, 0.5)
      assert.closeTo(stateRect.left + stateRect.width / 2, expectedCenterX, 0.5)
    }
  }

  test('is off by default', async ({ assert }) => {
    const sw = await basicFixture()
    assert.isFalse(sw.checked)
    assert.equal(sw.value, 'on')
  }).tags(['@md', '@switch'])

  test('is checked via attribute', async ({ assert }) => {
    const sw = await checkedFixture()
    assert.isTrue(sw.checked)
  }).tags(['@md', '@switch'])

  test('toggles check state on click', async ({ assert }) => {
    const sw = await basicFixture()
    sw.click()
    await nextFrame()
    assert.isTrue(sw.checked)

    sw.click()
    await nextFrame()
    assert.isFalse(sw.checked)
  }).tags(['@md', '@switch'])

  test('sets disabled and updates tabindex', async ({ assert }) => {
    const sw = await basicFixture()
    assert.equal(sw.getAttribute('tabindex'), '0')

    sw.disabled = true
    await nextFrame()
    assert.isFalse(sw.hasAttribute('tabindex'))

    sw.disabled = false
    await nextFrame()
    assert.equal(sw.getAttribute('tabindex'), '0')
  }).tags(['@md', '@switch'])

  test('integrates with form data', async ({ assert }) => {
    const form = await formFixture()
    const formData = new FormData(form)
    assert.equal(formData.get('notifications'), 'enabled')
  }).tags(['@md', '@switch'])

  test('is accessible with aria-label', async ({ assert }) => {
    const sw = await fixture(html`<ui-switch aria-label="Notifications"></ui-switch>`)
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('is accessible with a for attribute', async ({ assert }) => {
    const sw = await fixture(html`<label for="sw">Notifications</label><ui-switch id="sw"></ui-switch>`)
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('is accessible when surrounded by a label', async ({ assert }) => {
    const sw = await fixture(
      html`<label id="sw-lbl"><ui-switch aria-labelledby="sw-lbl"></ui-switch>Notifications</label>`
    )
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('is accessible when checked', async ({ assert }) => {
    const sw = await fixture(html`<ui-switch aria-label="Notifications" checked></ui-switch>`)
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('is accessible when required', async ({ assert }) => {
    const sw = await fixture(html`<ui-switch aria-label="Notifications" required></ui-switch>`)
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('is accessible when disabled', async ({ assert }) => {
    const sw = await fixture(html`<ui-switch aria-label="Notifications" disabled></ui-switch>`)
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('is accessible with icons', async ({ assert }) => {
    const sw = await fixture(html`<ui-switch aria-label="Notifications" onIcon offIcon checked></ui-switch>`)
    await assert.isAccessible(sw)
  }).tags(['@md', '@switch', '@a11y'])

  test('defaults to size "s" with 40px height and 52px width', async ({ assert }) => {
    const sw = await basicFixture()
    assert.equal(sw.size, 's')
    assert.equal(sw.getAttribute('size'), 's')

    const hostRect = sw.getBoundingClientRect()
    assert.equal(hostRect.width, 52)
    assert.equal(hostRect.height, 40)

    const track = sw.shadowRoot?.querySelector('.track')
    assert.isOk(track)
    if (track) {
      assert.equal(track.getBoundingClientRect().height, 32)
    }
  }).tags(['@md', '@switch'])

  test('scales to 32px height when size="xs"', async ({ assert }) => {
    const sw = (await fixture(html`<ui-switch size="xs" onIcon offIcon checked></ui-switch>`)) as UiSwitchElement
    assert.equal(sw.size, 'xs')

    const hostRect = sw.getBoundingClientRect()
    assert.equal(hostRect.width, 42)
    assert.equal(hostRect.height, 32)

    const track = sw.shadowRoot?.querySelector('.track')
    const thumb = sw.shadowRoot?.querySelector('.thumb')
    const state = sw.shadowRoot?.querySelector('.state')
    const icon = sw.shadowRoot?.querySelector('.icon')
    assert.isOk(track)
    assert.isOk(thumb)
    assert.isOk(state)
    assert.isOk(icon)

    if (track && thumb && state && icon) {
      assert.equal(track.getBoundingClientRect().height, 26)
      assert.equal(getComputedStyle(thumb).width, '16px')
      assert.equal(getComputedStyle(thumb).height, '16px')
      assert.equal(state.getBoundingClientRect().width, 32)
      assert.equal(state.getBoundingClientRect().height, 32)
      assert.equal(getComputedStyle(icon).width, '12px')
      assert.equal(getComputedStyle(icon).height, '12px')
    }
  }).tags(['@md', '@switch'])

  test('keeps track, thumb, and state concentrically aligned for size="s" unchecked and checked', async ({
    assert,
  }) => {
    const swUnchecked = await basicFixture()
    assertConcentricAlignment(assert, swUnchecked, 16, 20)

    const swChecked = await checkedFixture()
    assertConcentricAlignment(assert, swChecked, 36, 20)
  }).tags(['@md', '@switch'])

  test('keeps track, thumb, and state concentrically aligned for size="xs" unchecked and checked', async ({
    assert,
  }) => {
    const swUnchecked = (await fixture(html`<ui-switch size="xs"></ui-switch>`)) as UiSwitchElement
    assertConcentricAlignment(assert, swUnchecked, 13, 16)

    const swChecked = (await fixture(html`<ui-switch size="xs" checked></ui-switch>`)) as UiSwitchElement
    assertConcentricAlignment(assert, swChecked, 29, 16)
  }).tags(['@md', '@switch'])

  test('updates reflected attribute and dimensions when size changes dynamically', async ({ assert }) => {
    const sw = await basicFixture()
    assert.equal(sw.getAttribute('size'), 's')

    sw.size = 'xs'
    await sw.updateComplete
    await nextFrame()
    assert.equal(sw.getAttribute('size'), 'xs')
    const xsRect = sw.getBoundingClientRect()
    assert.equal(xsRect.width, 42)
    assert.equal(xsRect.height, 32)

    sw.size = 's'
    await sw.updateComplete
    await nextFrame()
    assert.equal(sw.getAttribute('size'), 's')
    const sRect = sw.getBoundingClientRect()
    assert.equal(sRect.width, 52)
    assert.equal(sRect.height, 40)
  }).tags(['@md', '@switch'])

  test('applies thumb scale across unchecked, icon, checked, and pressed states', async ({ assert }) => {
    const sUnchecked = await basicFixture()
    const sWithIcon = (await fixture(html`<ui-switch offIcon></ui-switch>`)) as UiSwitchElement
    const sChecked = await checkedFixture()
    const xsUnchecked = (await fixture(html`<ui-switch size="xs"></ui-switch>`)) as UiSwitchElement
    const xsWithIcon = (await fixture(html`<ui-switch size="xs" offIcon></ui-switch>`)) as UiSwitchElement
    const xsChecked = (await fixture(html`<ui-switch size="xs" checked></ui-switch>`)) as UiSwitchElement

    const cases: { el: UiSwitchElement; expectedWidth: number }[] = [
      { el: sUnchecked, expectedWidth: 16 },
      { el: sWithIcon, expectedWidth: 24 },
      { el: sChecked, expectedWidth: 24 },
      { el: xsUnchecked, expectedWidth: 12.8 },
      { el: xsWithIcon, expectedWidth: 19.2 },
      { el: xsChecked, expectedWidth: 19.2 },
    ]

    for (const { el, expectedWidth } of cases) {
      const thumb = el.shadowRoot?.querySelector('.thumb')
      assert.isOk(thumb)
      if (thumb) {
        assert.closeTo(thumb.getBoundingClientRect().width, expectedWidth, 0.5)
      }
    }

    for (const el of [xsUnchecked, xsChecked]) {
      el.beginPress({ positionEvent: null })
      await el.updateComplete
      const thumb = el.shadowRoot?.querySelector('.thumb')
      assert.isOk(thumb)
      if (thumb) {
        assert.equal(getComputedStyle(thumb).getPropertyValue('--_thumb-scale').trim(), '1.4')
      }
      el.endPress({ cancelled: true })
    }
  }).tags(['@md', '@switch'])

  test('is accessible for size="xs" unchecked, checked, and with icons', async ({ assert }) => {
    const swUnchecked = await fixture(html`<ui-switch size="xs" aria-label="Notifications"></ui-switch>`)
    await assert.isAccessible(swUnchecked)

    const swChecked = await fixture(html`<ui-switch size="xs" aria-label="Notifications" checked></ui-switch>`)
    await assert.isAccessible(swChecked)

    const swWithIcons = await fixture(
      html`<ui-switch size="xs" aria-label="Notifications" onIcon offIcon checked></ui-switch>`
    )
    await assert.isAccessible(swWithIcons)
  }).tags(['@md', '@switch', '@a11y'])
})
