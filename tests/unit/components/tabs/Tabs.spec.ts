import { fixture, html, nextFrame, test, waitUntil } from '@pawel-up/lupa/testing'
import sinon from 'sinon'
import { UiTabsElement } from '../../../../src/components/tabs/ui-tabs.js'
import { UiTabElement } from '../../../../src/components/tabs/ui-tab.js'

import '../../../../src/components/tabs/ui-tabs.js'
import '../../../../src/components/tabs/ui-tab.js'
import '../../../../src/components/badge/ui-badge.js'

test.group('Tabs', () => {
  async function basicFixture(): Promise<UiTabsElement> {
    return fixture(html`
      <ui-tabs>
        <ui-tab id="tab1" selected>Tab 1</ui-tab>
        <ui-tab id="tab2">Tab 2</ui-tab>
        <ui-tab id="tab3">Tab 3</ui-tab>
      </ui-tabs>
    `)
  }

  test('selects the first tab by default', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete

    assert.equal(tabs.activeTabIndex, 0)
    assert.isTrue(tabs.activeTab?.selected)
    assert.equal(tabs.activeTab?.id, 'tab1')
  }).tags(['@md', '@tabs'])

  test('changes active tab dynamically via index', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete

    tabs.activeTabIndex = 1
    await nextFrame()
    await tabs.updateComplete

    assert.equal(tabs.activeTabIndex, 1)
    assert.isTrue(tabs.activeTab?.selected)
    assert.equal(tabs.activeTab?.id, 'tab2')
  }).tags(['@md', '@tabs'])

  test('selects tab on click', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    const tab2 = tabs.querySelector('#tab2') as UiTabElement

    tab2.click()
    await nextFrame()
    await tabs.updateComplete

    assert.equal(tabs.activeTabIndex, 1)
    assert.isTrue(tab2.selected)
  }).tags(['@md', '@tabs'])

  test('navigates with keyboard arrow keys when auto-activate is enabled', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement

    // Enable autoActivate programmatically
    tabs.autoActivate = true
    await tabs.updateComplete

    // Mock focusedTab to return tab1 to ensure headless browser test compatibility
    Object.defineProperty(tabs, 'focusedTab', {
      get: () => tab1,
      configurable: true,
    })

    // Invoke handleKeydown directly
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      code: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    })
    await tabs['handleKeydown'](event)

    // Wait for macro-task event loop since handleKeydown awaits setTimeout(resolve, 0)
    await new Promise((resolve) => setTimeout(resolve, 10))
    await nextFrame()
    await tabs.updateComplete

    assert.equal(tabs.activeTabIndex, 1)
    assert.isTrue(tab2.selected)
  }).tags(['@md', '@tabs'])

  test('handles overflow and scroll buttons correctly', async ({ assert }) => {
    const tabs = (await fixture(html`
      <ui-tabs style="width: 200px;">
        <ui-tab style="min-width: 100px;">Tab 1</ui-tab>
        <ui-tab style="min-width: 100px;">Tab 2</ui-tab>
        <ui-tab style="min-width: 100px;">Tab 3</ui-tab>
      </ui-tabs>
    `)) as UiTabsElement
    await tabs.updateComplete
    // Wait for ResizeObserver to trigger
    await new Promise((resolve) => setTimeout(resolve, 50))
    await tabs.updateComplete

    // Initially, right button should be visible (as it overflows), left should not
    assert.isNull(tabs.shadowRoot?.querySelector('.scroll-button.left'))
    assert.isNotNull(tabs.shadowRoot?.querySelector('.scroll-button.right'))

    // Click right scroll button to scroll
    const rightBtn = tabs.shadowRoot?.querySelector('.scroll-button.right ui-icon-button') as HTMLElement
    assert.isNotNull(rightBtn, 'Right scroll button exists')
    rightBtn.click()

    // Wait for scroll to happen and left button to appear
    await waitUntil(
      () => tabs.shadowRoot?.querySelector('.scroll-button.left') !== null,
      'Left scroll button should become visible'
    )

    assert.isNotNull(tabs.shadowRoot?.querySelector('.scroll-button.left'))
  }).tags(['@md', '@tabs'])

  test('aligns secondary tabs with 2dp indicator and flat shape', async ({ assert }) => {
    const tabs = (await fixture(html`
      <ui-tabs priority="secondary">
        <ui-tab id="secTab1" selected>Secondary 1</ui-tab>
        <ui-tab id="secTab2">Secondary 2</ui-tab>
      </ui-tabs>
    `)) as UiTabsElement
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#secTab1') as UiTabElement
    await tab1.updateComplete

    assert.equal(tab1.priority, 'secondary')
    const indicator = tab1.shadowRoot?.querySelector('.indicator')
    assert.isNotNull(indicator, 'indicator rendered')
    const styles = getComputedStyle(tab1)
    assert.equal(styles.getPropertyValue('--_active-indicator-height').trim(), '2px')
    assert.equal(styles.getPropertyValue('--_active-indicator-shape').trim(), '0')
  }).tags(['@md', '@tabs'])

  test('applies 2dp insets and 24dp min-width to primary tab sizing', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    await tab1.updateComplete

    const rect = tab1.getIndicatorRect()
    const contentRect = tab1.shadowRoot?.querySelector('.tab-content')?.getBoundingClientRect()
    assert.isNotNull(rect)
    assert.isNotNull(contentRect)
    if (rect && contentRect) {
      assert.isAtLeast(rect.width, 24)
      assert.closeTo(rect.width, Math.max(24, contentRect.width - 4), 0.5)
    }
  }).tags(['@md', '@tabs'])

  test('detects overflowing tabs dynamically and sets overflowing class', async ({ assert }) => {
    const tabs = (await fixture(html`
      <ui-tabs style="width: 200px;">
        <ui-tab style="min-width: 100px;">Tab 1</ui-tab>
        <ui-tab style="min-width: 100px;">Tab 2</ui-tab>
        <ui-tab style="min-width: 100px;">Tab 3</ui-tab>
      </ui-tabs>
    `)) as UiTabsElement
    await tabs.updateComplete
    await waitUntil(
      () => tabs.shadowRoot?.querySelector('.tabs-container')?.classList.contains('overflowing') === true,
      'tabs-container should acquire overflowing class'
    )

    const container = tabs.shadowRoot?.querySelector('.tabs-container')
    assert.isTrue(container?.classList.contains('overflowing'))
  }).tags(['@md', '@tabs'])

  test('respects custom design tokens for active indicator height and shape', async ({ assert }) => {
    const tabs = (await fixture(html`
      <ui-tabs
        style="--md-primary-tab-active-indicator-height: 5px; --md-primary-tab-active-indicator-shape: 5px 5px 0 0;"
      >
        <ui-tab id="customTab1" selected>Custom 1</ui-tab>
      </ui-tabs>
    `)) as UiTabsElement
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#customTab1') as UiTabElement
    await tab1.updateComplete

    const styles = getComputedStyle(tab1)
    assert.equal(styles.getPropertyValue('--_active-indicator-height').trim(), '5px')
    assert.equal(styles.getPropertyValue('--_active-indicator-shape').trim(), '5px 5px 0 0')
  }).tags(['@md', '@tabs'])

  test('centers primary indicator when content width is constrained below 24dp', async ({ assert }) => {
    const tabs = (await fixture(html`
      <ui-tabs>
        <ui-tab id="narrowTab" selected style="--md-secondary-tab-icon-size: 16px;">
          <span slot="icon" style="display: inline-block; width: 16px; height: 16px;"></span>
        </ui-tab>
        <ui-tab id="iconTab" selected>
          <span slot="icon" style="display: inline-block; width: 24px; height: 24px;"></span>
        </ui-tab>
      </ui-tabs>
    `)) as UiTabsElement
    await tabs.updateComplete
    const narrowTab = tabs.querySelector('#narrowTab') as UiTabElement
    const iconTab = tabs.querySelector('#iconTab') as UiTabElement
    await Promise.all([narrowTab.updateComplete, iconTab.updateComplete])

    const narrowRect = narrowTab.getIndicatorRect()
    const narrowContentRect = narrowTab.shadowRoot?.querySelector('.tab-content')?.getBoundingClientRect()
    assert.isNotNull(narrowRect)
    assert.isNotNull(narrowContentRect)
    if (narrowRect && narrowContentRect) {
      assert.closeTo(narrowRect.width, 24, 0.5)
      const expectedLeft = narrowContentRect.left + (narrowContentRect.width - 24) / 2
      assert.closeTo(narrowRect.left, expectedLeft, 0.5)
    }

    const iconRect = iconTab.getIndicatorRect()
    const iconContentRect = iconTab.shadowRoot?.querySelector('.tab-content')?.getBoundingClientRect()
    assert.isNotNull(iconRect)
    assert.isNotNull(iconContentRect)
    if (iconRect && iconContentRect) {
      assert.closeTo(iconRect.width, 24, 0.5)
      assert.closeTo(iconRect.left, iconContentRect.left, 0.5)
    }
  }).tags(['@md', '@tabs'])

  test('places badge over icon in primary stacked tab', async ({ assert }) => {
    const tab = (await fixture(html`
      <ui-tab priority="primary">
        <span slot="icon">✈️</span>
        Flights
        <ui-badge slot="badge">3</ui-badge>
      </ui-tab>
    `)) as UiTabElement
    await tab.updateComplete

    assert.isTrue(tab.hasSlottedBadge)
    assert.isTrue(tab.isBadgeOnIcon)

    const iconBadgeSlot = tab.shadowRoot?.querySelector('.icon .badge-slot')
    assert.isNotNull(iconBadgeSlot, 'badge slot rendered inside icon container')

    const labelBadgeSlot = tab.shadowRoot?.querySelector('.label-wrapper .badge-slot')
    assert.isNull(labelBadgeSlot, 'badge slot not rendered in label wrapper')
  }).tags(['@md', '@tabs', '@badge'])

  test('places badge inline after label in primary label-only tab', async ({ assert }) => {
    const tab = (await fixture(html`
      <ui-tab priority="primary">
        Flights
        <ui-badge slot="badge">3</ui-badge>
      </ui-tab>
    `)) as UiTabElement
    await tab.updateComplete

    assert.isTrue(tab.hasSlottedBadge)
    assert.isFalse(tab.isBadgeOnIcon)

    const labelBadgeSlot = tab.shadowRoot?.querySelector('.label-wrapper .badge-slot')
    assert.isNotNull(labelBadgeSlot, 'badge slot rendered inside label wrapper')

    const iconBadgeSlot = tab.shadowRoot?.querySelector('.icon .badge-slot')
    assert.isNull(iconBadgeSlot, 'badge slot not rendered inside icon')
  }).tags(['@md', '@tabs', '@badge'])

  test('places badge inline after label in secondary icon+label tab', async ({ assert }) => {
    const tab = (await fixture(html`
      <ui-tab priority="secondary">
        <span slot="icon">📄</span>
        Overview
        <ui-badge slot="badge">3</ui-badge>
      </ui-tab>
    `)) as UiTabElement
    await tab.updateComplete

    assert.isTrue(tab.hasSlottedBadge)
    assert.isFalse(tab.isBadgeOnIcon)

    const labelBadgeSlot = tab.shadowRoot?.querySelector('.label-wrapper .badge-slot')
    assert.isNotNull(labelBadgeSlot, 'badge slot rendered inside label wrapper')

    const iconBadgeSlot = tab.shadowRoot?.querySelector('.icon .badge-slot')
    assert.isNull(iconBadgeSlot, 'badge slot not rendered inside icon')
  }).tags(['@md', '@tabs', '@badge'])

  test('places badge over icon in icon-only tab', async ({ assert }) => {
    const tab = (await fixture(html`
      <ui-tab>
        <span slot="icon">✈️</span>
        <ui-badge slot="badge">3</ui-badge>
      </ui-tab>
    `)) as UiTabElement
    await tab.updateComplete

    assert.isTrue(tab.hasSlottedBadge)
    assert.isTrue(tab.isBadgeOnIcon)

    const iconBadgeSlot = tab.shadowRoot?.querySelector('.icon .badge-slot')
    assert.isNotNull(iconBadgeSlot, 'badge slot rendered inside icon container')
  }).tags(['@md', '@tabs', '@badge'])

  test('dynamically factors inline badge into primary tab indicator sizing', async ({ assert }) => {
    const tabWithoutBadge = (await fixture(html`<ui-tab priority="primary" selected>Flights</ui-tab>`)) as UiTabElement
    await tabWithoutBadge.updateComplete

    const tabWithBadge = (await fixture(html`
      <ui-tab priority="primary" selected>
        Flights
        <ui-badge slot="badge">999+</ui-badge>
      </ui-tab>
    `)) as UiTabElement
    await tabWithBadge.updateComplete

    const rectWithout = tabWithoutBadge.getIndicatorRect()
    const rectWith = tabWithBadge.getIndicatorRect()
    assert.isNotNull(rectWithout)
    assert.isNotNull(rectWith)
    if (rectWithout && rectWith) {
      assert.isAbove(rectWith.width, rectWithout.width, 'indicator width expands to cover inline badge')
    }
  }).tags(['@md', '@tabs', '@badge'])

  test('supports small dot badge indicator on tab', async ({ assert }) => {
    const tab = (await fixture(html`
      <ui-tab>
        <span slot="icon">🔔</span>
        <ui-badge slot="badge" dot></ui-badge>
      </ui-tab>
    `)) as UiTabElement
    await tab.updateComplete

    assert.isTrue(tab.hasSlottedBadge)
    const badge = tab.querySelector('ui-badge')
    assert.isNotNull(badge)
    assert.isTrue(badge?.isDot)
  }).tags(['@md', '@tabs', '@badge'])

  test('primary tabs are accessible', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    await assert.isAccessible(tabs)
  }).tags(['@md', '@tabs', '@a11y'])

  test('secondary tabs are accessible', async ({ assert }) => {
    const tabs = await fixture(html`
      <ui-tabs priority="secondary" aria-label="Secondary navigation">
        <ui-tab selected>Overview</ui-tab>
        <ui-tab>Specifications</ui-tab>
        <ui-tab disabled>Reviews</ui-tab>
      </ui-tabs>
    `)
    await assert.isAccessible(tabs)
  }).tags(['@md', '@tabs', '@a11y'])

  test('tabs with icons and badges are accessible', async ({ assert }) => {
    const tabs = await fixture(html`
      <ui-tabs aria-label="Travel options">
        <ui-tab selected>
          <span slot="icon" aria-hidden="true">✈️</span>
          Flights
          <ui-badge slot="badge">3</ui-badge>
        </ui-tab>
        <ui-tab>
          <span slot="icon" aria-hidden="true">🏨</span>
          Hotels
        </ui-tab>
      </ui-tabs>
    `)
    await assert.isAccessible(tabs)
  }).tags(['@md', '@tabs', '@a11y'])

  test('overflowing tabs with scroll buttons are accessible', async ({ assert }) => {
    const tabs = (await fixture(html`
      <ui-tabs style="width: 200px;" aria-label="Overflowing tabs">
        <ui-tab style="min-width: 100px;" selected>Tab 1</ui-tab>
        <ui-tab style="min-width: 100px;">Tab 2</ui-tab>
        <ui-tab style="min-width: 100px;">Tab 3</ui-tab>
      </ui-tabs>
    `)) as UiTabsElement
    await tabs.updateComplete
    await new Promise((resolve) => setTimeout(resolve, 50))
    await tabs.updateComplete
    await assert.isAccessible(tabs)
  }).tags(['@md', '@tabs', '@a11y'])

  test('renders active indicator when initially mounted inside nested hidden panels with selected attribute', async ({
    assert,
  }) => {
    const host = await fixture(html`
      <div id="outer" style="display: none;">
        <div id="inner" style="display: none;">
          <ui-tabs>
            <ui-tab id="tab1">Tab 1</ui-tab>
            <ui-tab id="tab2" selected>Tab 2</ui-tab>
          </ui-tabs>
        </div>
      </div>
    `)
    const outer = host as HTMLElement
    const inner = outer.querySelector('#inner') as HTMLElement
    const tabs = outer.querySelector('ui-tabs') as UiTabsElement
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    outer.style.display = ''
    inner.style.display = ''
    await nextFrame()
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    const indicator1 = tab1.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator1)
    assert.isNotNull(indicator2)
    assert.equal(getComputedStyle(indicator1!).opacity, '0')
    assert.equal(getComputedStyle(indicator2!).opacity, '1')
    const rect2 = indicator2!.getBoundingClientRect()
    assert.isAbove(rect2.width, 0)
    assert.isAbove(rect2.height, 0)
  }).tags(['@md', '@tabs'])

  test('renders active indicator when auto-selecting first tab inside nested hidden panels', async ({ assert }) => {
    const host = await fixture(html`
      <div id="outer" style="display: none;">
        <div id="inner" style="display: none;">
          <ui-tabs>
            <ui-tab id="tab1">Tab 1</ui-tab>
            <ui-tab id="tab2">Tab 2</ui-tab>
          </ui-tabs>
        </div>
      </div>
    `)
    const outer = host as HTMLElement
    const inner = outer.querySelector('#inner') as HTMLElement
    const tabs = outer.querySelector('ui-tabs') as UiTabsElement
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    await tabs.updateComplete
    await tab1.updateComplete

    outer.style.display = ''
    inner.style.display = ''
    await nextFrame()
    await tabs.updateComplete
    await tab1.updateComplete

    assert.isTrue(tab1.selected)
    const indicator1 = tab1.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator1)
    assert.equal(getComputedStyle(indicator1!).opacity, '1')
    const rect1 = indicator1!.getBoundingClientRect()
    assert.isAbove(rect1.width, 0)
    assert.isAbove(rect1.height, 0)
  }).tags(['@md', '@tabs'])

  test('renders active indicator when activeTabIndex is set inside nested hidden panels', async ({ assert }) => {
    const host = await fixture(html`
      <div id="outer" style="display: none;">
        <div id="inner" style="display: none;">
          <ui-tabs .activeTabIndex=${1}>
            <ui-tab id="tab1">Tab 1</ui-tab>
            <ui-tab id="tab2">Tab 2</ui-tab>
          </ui-tabs>
        </div>
      </div>
    `)
    const outer = host as HTMLElement
    const inner = outer.querySelector('#inner') as HTMLElement
    const tabs = outer.querySelector('ui-tabs') as UiTabsElement
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    outer.style.display = ''
    inner.style.display = ''
    await nextFrame()
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    assert.equal(tabs.activeTabIndex, 1)
    const indicator1 = tab1.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator1)
    assert.isNotNull(indicator2)
    assert.equal(getComputedStyle(indicator1!).opacity, '0')
    assert.equal(getComputedStyle(indicator2!).opacity, '1')
    const rect2 = indicator2!.getBoundingClientRect()
    assert.isAbove(rect2.width, 0)
    assert.isAbove(rect2.height, 0)
  }).tags(['@md', '@tabs'])

  test('renders active indicator when tab.selected is updated directly while hidden', async ({ assert }) => {
    const host = await fixture(html`
      <div id="panel" style="display: none;">
        <ui-tabs>
          <ui-tab id="tab1" selected>Tab 1</ui-tab>
          <ui-tab id="tab2">Tab 2</ui-tab>
        </ui-tabs>
      </div>
    `)
    const panel = host as HTMLElement
    const tabs = panel.querySelector('ui-tabs') as UiTabsElement
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    tab1.selected = false
    tab2.selected = true
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    assert.equal(tab1.tabIndex, -1)
    assert.equal(tab2.tabIndex, 0)

    panel.style.display = ''
    await nextFrame()
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    const indicator1 = tab1.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator1)
    assert.isNotNull(indicator2)
    assert.equal(getComputedStyle(indicator1!).opacity, '0')
    assert.equal(getComputedStyle(indicator2!).opacity, '1')
    const rect2 = indicator2!.getBoundingClientRect()
    assert.isAbove(rect2.width, 0)
    assert.isAbove(rect2.height, 0)
  }).tags(['@md', '@tabs'])

  test('keeps active indicator visible when panel is hidden mid-animation and shown again', async ({ assert }) => {
    const host = await fixture(html`
      <div id="panel">
        <ui-tabs>
          <ui-tab id="tab1" selected>Tab 1</ui-tab>
          <ui-tab id="tab2">Tab 2</ui-tab>
        </ui-tabs>
      </div>
    `)
    const panel = host as HTMLElement
    const tabs = panel.querySelector('ui-tabs') as UiTabsElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await tabs.updateComplete
    await tab2.updateComplete

    tab2.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
    const indicator2BeforeHide = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator2BeforeHide)
    if (indicator2BeforeHide && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      assert.isAbove(indicator2BeforeHide.getAnimations().length, 0)
    }
    panel.style.display = 'none'
    await nextFrame()
    panel.style.display = ''
    await nextFrame()
    await tabs.updateComplete
    await tab2.updateComplete

    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator2)
    assert.equal(getComputedStyle(indicator2!).opacity, '1')
    const rect2 = indicator2!.getBoundingClientRect()
    assert.isAbove(rect2.width, 0)
    assert.isAbove(rect2.height, 0)
  }).tags(['@md', '@tabs'])

  test('propagates dynamic priority changes to slotted tabs and keeps indicator visible', async ({ assert }) => {
    const tabs = (await basicFixture()) as UiTabsElement
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    tabs.priority = 'secondary'
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    assert.equal(tab1.priority, 'secondary')
    assert.equal(tab2.priority, 'secondary')
    const indicator1 = tab1.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator1)
    assert.equal(getComputedStyle(indicator1!).opacity, '1')
    assert.isNull(tab1.shadowRoot?.querySelector('.tab-content .indicator'))
    assert.equal(getComputedStyle(tab1).getPropertyValue('--_active-indicator-height').trim(), '2px')
  }).tags(['@md', '@tabs'])

  test('animates indicator on visible tab switch and cancels prior animation on rapid switch and disconnect', async ({
    assert,
  }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    const tab3 = tabs.querySelector('#tab3') as UiTabElement
    await Promise.all([tab1.updateComplete, tab2.updateComplete, tab3.updateComplete])

    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    const indicator3 = tab3.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator2)
    assert.isNotNull(indicator3)

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    tabs.activeTabIndex = 1
    if (!reducedMotion && indicator2) {
      assert.isAbove(indicator2.getAnimations().length, 0)
    }

    tabs.activeTabIndex = 2
    if (indicator2) {
      assert.equal(indicator2.getAnimations().length, 0)
    }
    if (!reducedMotion && indicator3) {
      assert.isAbove(indicator3.getAnimations().length, 0)
    }

    tab3.remove()
    if (indicator3) {
      assert.equal(indicator3.getAnimations().length, 0)
    }
  }).tags(['@md', '@tabs'])

  test('skips indicator animation when prefers-reduced-motion is enabled', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator2)

    const stub = sinon.stub(window, 'matchMedia').returns({ matches: true } as MediaQueryList)
    try {
      tabs.activeTabIndex = 1
      assert.equal(tabs.activeTabIndex, 1)
      if (indicator2) {
        assert.equal(indicator2.getAnimations().length, 0)
      }
      await tab2.updateComplete
      if (indicator2) {
        assert.equal(getComputedStyle(indicator2).opacity, '1')
      }
    } finally {
      stub.restore()
    }
  }).tags(['@md', '@tabs'])

  test('preserves previous indicator without animating when change event is prevented', async ({ assert }) => {
    const tabs = await basicFixture()
    await tabs.updateComplete
    const tab1 = tabs.querySelector('#tab1') as UiTabElement
    const tab2 = tabs.querySelector('#tab2') as UiTabElement
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    tabs.addEventListener('change', (e) => {
      e.preventDefault()
    })

    tabs.activeTabIndex = 1
    await tabs.updateComplete
    await Promise.all([tab1.updateComplete, tab2.updateComplete])

    assert.equal(tabs.activeTabIndex, 0)
    assert.isTrue(tab1.selected)
    assert.isFalse(tab2.selected)
    const indicator1 = tab1.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    const indicator2 = tab2.shadowRoot?.querySelector('.indicator') as HTMLElement | null
    assert.isNotNull(indicator1)
    assert.isNotNull(indicator2)
    if (indicator1 && indicator2) {
      assert.equal(getComputedStyle(indicator1).opacity, '1')
      assert.equal(getComputedStyle(indicator2).opacity, '0')
      assert.equal(indicator2.getAnimations().length, 0)
    }
  }).tags(['@md', '@tabs'])

  test('updates scroll buttons when overflowing tabs are revealed from a hidden container', async ({ assert }) => {
    const host = await fixture(html`
      <div id="panel" style="display: none;">
        <ui-tabs style="width: 200px;">
          <ui-tab style="min-width: 100px;" selected>Tab 1</ui-tab>
          <ui-tab style="min-width: 100px;">Tab 2</ui-tab>
          <ui-tab style="min-width: 100px;">Tab 3</ui-tab>
        </ui-tabs>
      </div>
    `)
    const panel = host as HTMLElement
    const tabs = panel.querySelector('ui-tabs') as UiTabsElement
    await tabs.updateComplete

    panel.style.display = ''
    await waitUntil(
      () =>
        tabs.shadowRoot?.querySelector('.tabs-container')?.classList.contains('overflowing') === true &&
        tabs.shadowRoot?.querySelector('.scroll-button.right') !== null,
      'Overflowing tabs should show scroll buttons once revealed'
    )

    assert.isTrue(tabs.shadowRoot?.querySelector('.tabs-container')?.classList.contains('overflowing'))
    assert.isNotNull(tabs.shadowRoot?.querySelector('.scroll-button.right'))
  }).tags(['@md', '@tabs'])
})
