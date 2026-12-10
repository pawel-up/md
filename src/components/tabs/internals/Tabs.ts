import { html, LitElement, nothing, PropertyValues, TemplateResult } from 'lit'
import { property, query, queryAssignedElements, state } from 'lit/decorators.js'
import { ClassInfo, classMap } from 'lit/directives/class-map.js'
import UiTab from './Tab.js'
import '../../icon-button/ui-icon-button.js'
import '../../icons/ui-icon.js'
import { chevronLeft, chevronRight } from '../../icons/Icons.js'

export type TabsPriority = 'primary' | 'secondary'

export interface TabSelectionDetail {
  /**
   * The selected tab.
   */
  item: UiTab
  /**
   * The index of the selected tab.
   */
  index: number
}

/**
 * A container for tabs.
 *
 * @fires change - A non bubbling event when selection change through user interaction.
 */
export default class UiTabs extends LitElement {
  /**
   * The currently selected tab, `null` only when there are no tab children.
   */
  get activeTab(): UiTab | null {
    return this.tabs.find((tab) => this.isTabSelected(tab)) ?? null
  }

  set activeTab(tab: UiTab | null) {
    // Ignore setting activeTab to null. As long as there are children, one tab
    // must be selected.
    if (tab) {
      this.activateTab(tab)
    }
  }

  /**
   * The index of the currently selected tab.
   */
  get activeTabIndex(): number {
    return this.tabs.findIndex((tab) => this.isTabSelected(tab))
  }

  /**
   * Sets the active tab by index.
   */
  set activeTabIndex(index: number) {
    const activateTabAtIndex = () => {
      const tab = this.tabs[index]
      // Ignore out-of-bound indices.
      if (tab) {
        this.activateTab(tab)
      }
    }
    if (!this.slotElement) {
      // This is needed to support setting the activeTabIndex via a lit property
      // binding.
      //
      // ```ts
      // html`
      //   <ui-tabs .activeTabIndex=${1}>
      //     <ui-tab>First</ui-tab>
      //     <ui-tab>Second</ui-tab>
      //   </ui-tabs>
      // `;
      // ```
      //
      // It's needed since lit's rendering lifecycle is asynchronous, and the
      // `<slot>` element hasn't rendered, so `tabs` is empty.
      this.updateComplete.then(activateTabAtIndex)
      return
    }
    activateTabAtIndex()
  }

  get focusedTab(): UiTab | undefined {
    return this.tabs.find((tab) => tab.matches(':focus-within'))
  }

  @queryAssignedElements({ flatten: true, selector: 'ui-tab' }) private accessor tabs!: UiTab[]

  @query('.tabs') private accessor tabsScrollerElement!: HTMLElement
  @query('slot') private accessor slotElement!: HTMLSlotElement

  /**
   * The priority of the tabs.
   *
   * @default primary
   * @attribute
   */
  @property({ type: String, reflect: true }) accessor priority: TabsPriority = 'primary'

  @state() private accessor showLeftArrow = false

  @state() private accessor showRightArrow = false

  @state() private accessor overflowing = false

  private resizeObserver?: ResizeObserver

  private tabSelectionObserver?: MutationObserver

  /**
   * Whether or not to automatically select a tab when it is focused.
   */
  @property({ type: Boolean }) accessor autoActivate = false

  private readonly internals = (this as HTMLElement).attachInternals()

  constructor() {
    super()
    this.internals.role = 'tablist'
    this.addEventListener('keydown', this.handleKeydown.bind(this))
    this.addEventListener('keyup', this.handleKeyup.bind(this))
    this.addEventListener('focusout', this.handleFocusout.bind(this))
  }

  protected override willUpdate(cp: PropertyValues<this>): void {
    super.willUpdate(cp)
    if (cp.has('priority') && this.slotElement) {
      this.syncTabPriority()
    }
  }

  override connectedCallback(): void {
    super.connectedCallback()
    this.resizeObserver = new ResizeObserver(() => {
      this.updateScrollButtons()
    })
    this.resizeObserver.observe(this)
    this.tabSelectionObserver = new MutationObserver(() => {
      this.syncFocusableTab()
    })
    if (this.slotElement) {
      this.observeTabSelection()
    }
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'tablist')
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = undefined
    }
    if (this.tabSelectionObserver) {
      this.tabSelectionObserver.disconnect()
      this.tabSelectionObserver = undefined
    }
  }

  /**
   * Scrolls the toolbar, if overflowing, to the active tab, or the provided
   * tab.
   *
   * @param tabToScrollTo The tab that should be scrolled to. Defaults to the
   *     active tab.
   * @return A Promise that resolves after the tab has been scrolled to.
   */
  async scrollToTab(tabToScrollTo?: UiTab | null): Promise<void> {
    await this.updateComplete
    const { tabs } = this
    tabToScrollTo ??= this.activeTab
    if (!tabToScrollTo || !tabs.includes(tabToScrollTo) || !this.tabsScrollerElement) {
      return
    }

    // wait for tabs to render.
    await Promise.all(tabs.map((tab) => tab.updateComplete))
    tabToScrollTo.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: !this.focusedTab ? 'instant' : 'auto',
    })
  }

  /**
   * Determines whether a slotted tab is currently selected, falling back to the
   * `selected` attribute when the tab element has not upgraded yet.
   */
  private isTabSelected(tab: UiTab): boolean {
    return typeof tab.selected === 'boolean' ? tab.selected : tab.hasAttribute('selected')
  }

  /**
   * Propagates the container's `priority` setting to all slotted tab children.
   */
  private syncTabPriority(): void {
    for (const tab of this.tabs) {
      tab.priority = this.priority
    }
  }

  /**
   * Observes `selected` attribute mutations on slotted tabs so roving `tabindex`
   * stays synchronized when consumers update `tab.selected` directly.
   */
  private observeTabSelection(): void {
    if (!this.tabSelectionObserver) {
      return
    }
    this.tabSelectionObserver.disconnect()
    for (const tab of this.tabs) {
      this.tabSelectionObserver.observe(tab, {
        attributes: true,
        attributeFilter: ['selected'],
      })
    }
  }

  /**
   * Synchronizes roving `tabindex` with the currently selected tab.
   */
  private syncFocusableTab(): void {
    const { activeTab } = this
    if (activeTab) {
      this.updateFocusableTab(activeTab)
    }
  }

  protected async handleTabClick(e: PointerEvent): Promise<void> {
    const tab = e.composedPath().find((el) => isTab(el)) as UiTab | undefined
    if (e.defaultPrevented || !tab || tab.selected) {
      return
    }
    // Allow event to bubble
    await new Promise((resolve) => setTimeout(resolve, 0))
    this.activateTab(tab)
  }

  private activateTab(activeTab: UiTab): void {
    const { tabs } = this
    const previousTab = this.activeTab
    if (!tabs.includes(activeTab) || previousTab === activeTab) {
      // Ignore setting activeTab to a tab element that is not a child.
      return
    }
    const previousRect = previousTab?.getIndicatorRect?.() ?? null
    for (const tab of tabs) {
      tab.selected = tab === activeTab
    }
    if (previousTab) {
      // Don't dispatch a change event if activating a tab when no previous tabs
      // were selected, such as when md-tabs auto-selects the first tab.
      const detail: TabSelectionDetail = {
        item: activeTab,
        index: this.tabs.indexOf(activeTab),
      }
      const defaultPrevented = !this.dispatchEvent(
        new CustomEvent('change', { detail, bubbles: false, cancelable: true })
      )
      if (defaultPrevented) {
        for (const tab of tabs) {
          tab.selected = tab === previousTab
        }
        return
      }
      previousTab.cancelIndicatorAnimation?.()
      activeTab.animateIndicatorFrom?.(previousRect)
    }
    this.updateFocusableTab(activeTab)
    this.scrollToTab(activeTab)
  }

  private updateFocusableTab(focusableTab: UiTab): void {
    for (const tab of this.tabs) {
      const targetTabIndex = tab === focusableTab ? 0 : -1
      if (tab.tabIndex !== targetTabIndex) {
        tab.tabIndex = targetTabIndex
      }
    }
  }

  private async handleKeydown(event: KeyboardEvent): Promise<void> {
    const isLeft = event.key === 'ArrowLeft'
    const isRight = event.key === 'ArrowRight'
    const isHome = event.key === 'Home'
    const isEnd = event.key === 'End'
    // Ignore non-navigation keys
    if (event.defaultPrevented || (!isLeft && !isRight && !isHome && !isEnd)) {
      return
    }

    // Prevent default interactions, such as scrolling.
    event.preventDefault()

    // Allow event to bubble
    await new Promise((resolve) => setTimeout(resolve, 0))

    const { tabs } = this
    // Don't try to select another tab if there aren't any.
    if (tabs.length < 2) {
      return
    }

    let indexToFocus: number
    if (isHome || isEnd) {
      indexToFocus = isHome ? 0 : tabs.length - 1
    } else {
      // Check if moving forwards or backwards
      const isRtl = getComputedStyle(this).direction === 'rtl'
      const forwards = isRtl ? isLeft : isRight
      const { focusedTab } = this
      if (!focusedTab) {
        // If there is not already a tab focused, select the first or last tab
        // based on the direction we're traveling.
        indexToFocus = forwards ? 0 : tabs.length - 1
      } else {
        const focusedIndex = this.tabs.indexOf(focusedTab)
        indexToFocus = forwards ? focusedIndex + 1 : focusedIndex - 1
        if (indexToFocus >= tabs.length) {
          // Return to start if moving past the last item.
          indexToFocus = 0
        } else if (indexToFocus < 0) {
          // Go to end if moving before the first item.
          indexToFocus = tabs.length - 1
        }
      }
    }

    const tabToFocus = tabs[indexToFocus]
    tabToFocus.focus()
    if (this.autoActivate) {
      this.activateTab(tabToFocus)
    } else {
      this.updateFocusableTab(tabToFocus)
    }
  }

  // scroll to item on keyup.
  private handleKeyup(): void {
    this.scrollToTab(this.focusedTab ?? this.activeTab)
  }

  private handleFocusout(): void {
    // restore focus to selected item when blurring the tab bar.
    if (this.matches(':focus-within')) {
      return
    }

    const { activeTab } = this
    if (activeTab) {
      this.updateFocusableTab(activeTab)
    }
  }

  private handleSlotChange(): void {
    this.syncTabPriority()
    this.observeTabSelection()
    const firstTab = this.tabs[0]
    if (!this.activeTab && firstTab) {
      // If the active tab was removed, auto-select the first one. There should
      // always be a selected tab while the bar has children.
      this.activateTab(firstTab)
    }

    // When children shift, ensure the active tab is visible. For example, if
    // many children are added before the active tab, it'd be pushed off screen.
    // This ensures it stays visible.
    this.scrollToTab(this.activeTab)
    if (this.activeTab) {
      this.updateFocusableTab(this.activeTab)
    }
    this.updateComplete.then(() => {
      this.updateScrollButtons()
    })
  }

  private readonly scrollTabsLeft = () => {
    const scroller = this.tabsScrollerElement
    if (!scroller) return
    scroller.scrollBy({ left: -scroller.clientWidth * 0.7, behavior: 'smooth' })
  }

  private readonly scrollTabsRight = () => {
    const scroller = this.tabsScrollerElement
    if (!scroller) return
    scroller.scrollBy({ left: scroller.clientWidth * 0.7, behavior: 'smooth' })
  }

  private readonly handleScroll = () => {
    this.updateScrollButtons()
  }

  private updateScrollButtons(): void {
    const scroller = this.tabsScrollerElement
    if (!scroller) return

    const { scrollLeft, scrollWidth, clientWidth } = scroller
    const canScrollLeft = scrollLeft > 1
    const canScrollRight = scrollLeft + clientWidth < scrollWidth - 1

    this.showLeftArrow = canScrollLeft
    this.showRightArrow = canScrollRight
    this.overflowing = scrollWidth - clientWidth > 1
  }

  override render(): TemplateResult {
    const containerClasses: ClassInfo = {
      'tabs-container': true,
      'overflowing': this.overflowing,
    }
    return html`
      <div class="${classMap(containerClasses)}">
        ${this.renderScrollButton('left')}
        <div class="tabs" @scroll="${this.handleScroll}">${this.renderSlot()}</div>
        ${this.renderScrollButton('right')}
      </div>
    `
  }

  /**
   * Renders pointer-only scroll buttons when tabs overflow.
   * Marked `aria-hidden="true"` and `tabindex="-1"` because `role="tablist"` only permits
   * `role="tab"` children in the accessibility tree and keyboard users scroll tabs via arrow keys.
   */
  protected renderScrollButton(direction: 'left' | 'right'): TemplateResult | typeof nothing {
    const isLeft = direction === 'left'
    const show = isLeft ? this.showLeftArrow : this.showRightArrow
    if (!show) return nothing

    return html`
      <div class="scroll-button ${direction}" aria-hidden="true">
        <ui-icon-button
          tabindex="-1"
          aria-label="${isLeft ? 'Scroll left' : 'Scroll right'}"
          @click="${isLeft ? this.scrollTabsLeft : this.scrollTabsRight}"
        >
          <ui-icon>${isLeft ? chevronLeft : chevronRight}</ui-icon>
        </ui-icon-button>
      </div>
    `
  }

  protected renderSlot(): TemplateResult {
    return html`<slot @slotchange="${this.handleSlotChange}" @click="${this.handleTabClick}"></slot>`
  }
}

function isTab(element: unknown): element is UiTab {
  return element instanceof UiTab
}
