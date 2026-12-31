import { fixture, html, test } from '@pawel-up/lupa/testing'
import sinon from 'sinon'
import { UiButtonElement } from '../../../../src/components/button/ui-button.js'

import '../../../../src/components/button/ui-button.js'

test.group('Internals', () => {
  async function basicFixture(): Promise<UiButtonElement> {
    return fixture(html`<ui-button color="filled">Label</ui-button>`)
  }

  test('has validity', async ({ assert }) => {
    const button = await basicFixture()
    assert.ok(button.validity)
  }).tags(['@md', '@button'])

  test('has empty validationMessage', async ({ assert }) => {
    const button = await basicFixture()
    assert.equal(button.validationMessage, '')
  }).tags(['@md', '@button'])

  test('has willValidate', async ({ assert }) => {
    const button = await basicFixture()
    assert.ok(button.willValidate)
  }).tags(['@md', '@button'])

  test('calls checkValidity', async ({ assert }) => {
    const button = await basicFixture()
    assert.isTrue(button.checkValidity())
  }).tags(['@md', '@button'])

  test('calls reportValidity', async ({ assert }) => {
    const button = await basicFixture()
    assert.isTrue(button.reportValidity())
  }).tags(['@md', '@button'])

  test('canceling beforetoggle prevents selected state change and suppresses toggle event', async ({ assert }) => {
    const button = await fixture<UiButtonElement>(html`<ui-button color="filled" toggle selected>Label</ui-button>`)
    await button.updateComplete

    let beforeToggleEvent: ToggleEvent | undefined
    let toggleCount = 0

    button.addEventListener('beforetoggle', (e: Event) => {
      beforeToggleEvent = e as ToggleEvent
      e.preventDefault()
    })
    button.addEventListener('toggle', () => {
      toggleCount += 1
    })

    const requestUpdateSpy = sinon.spy(button, 'requestUpdate')
    try {
      button.click()

      assert.isDefined(beforeToggleEvent)
      if (beforeToggleEvent) {
        assert.isTrue(beforeToggleEvent.cancelable)
        assert.equal(beforeToggleEvent.oldState, 'selected')
        assert.equal(beforeToggleEvent.newState, 'unselected')
      }
      assert.equal(toggleCount, 0)
      assert.isTrue(button.selected)
      assert.equal(button.ariaPressed, 'true')
      assert.isFalse(requestUpdateSpy.calledWith('selected'))
    } finally {
      requestUpdateSpy.restore()
    }
  }).tags(['@md', '@button'])
})
