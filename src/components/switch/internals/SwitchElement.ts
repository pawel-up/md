import { html, SVGTemplateResult, TemplateResult } from 'lit'
import { property } from 'lit/decorators.js'
import { classMap } from 'lit/directives/class-map.js'
import CheckedElement from '../../checkbox/internals/CheckedElement.js'
import { check, close } from '../../icons/Icons.js'

/**
 * Supported visual sizes for `<ui-switch>`:
 * - `'s'`: Standard Material 3 switch (`52px × 40px`, `32px` track). Default.
 * - `'xs'`: Compact switch (`42px × 32px`, `26px` track) matching `<ui-button size="xs">`.
 */
export type MdSwitchSize = 'xs' | 's'

export default class SwitchElement extends CheckedElement {
  protected renderOnIcon(): SVGTemplateResult {
    return check
  }

  protected renderOffIcon(): SVGTemplateResult {
    return close
  }

  /**
   * When true it renders the "on" icon
   * @attribute
   */
  @property({ type: Boolean, reflect: true }) accessor onIcon: boolean | undefined

  /**
   * When true it renders the "off" icon
   * @attribute
   */
  @property({ type: Boolean, reflect: true }) accessor offIcon: boolean | undefined

  /**
   * An instance of the `SVGTemplateResult` passed as a property that describes the `off` icon.
   */
  @property({ type: Object }) accessor offIconInstance: SVGTemplateResult | undefined

  /**
   * An instance of the `SVGTemplateResult` passed as a property that describes the `on` icon.
   */
  @property({ type: Object }) accessor onIconInstance: SVGTemplateResult | undefined

  /**
   * The visual size of the switch (`'s'` or `'xs'`, defaults to `'s'`).
   *
   * Use `'xs'` (`32px` height) in dense desktop layouts or toolbars alongside
   * `<ui-button size="xs">`. Prefer the default `'s'` (`40px` height) for general
   * forms and touch-oriented interfaces.
   *
   * @example
   * ```html
   * <ui-switch size="xs" aria-label="Compact mode"></ui-switch>
   * ```
   * @attribute
   */
  @property({ type: String, reflect: true }) accessor size: MdSwitchSize = 's'

  /**
   * Whether any icon is rendered.
   */
  protected get _rendersIcons(): boolean {
    if (this.checked) {
      return !!this.onIcon
    }
    return !!this.offIcon
  }

  protected get _currentIcon(): SVGTemplateResult | TemplateResult {
    if (!this._rendersIcons) {
      return html``
    }
    if (this.checked) {
      const { onIconInstance } = this
      return onIconInstance || this.renderOnIcon()
    }
    const { offIconInstance } = this
    return offIconInstance || this.renderOffIcon()
  }

  protected override render(): TemplateResult {
    const { pressed = false, _rendersIcons } = this
    const surfaceClasses = {
      surface: true,
      pressed,
      withIcon: _rendersIcons,
    }
    return html`
      <div class="${classMap(surfaceClasses)}">
        <div class="container track"></div>
        <div class="state"></div>
        <div class="content">
          <div class="thumb">${this._rendersIcons ? this._iconsTemplate() : html``}</div>
        </div>
      </div>
    `
  }

  protected _iconsTemplate(): TemplateResult {
    return html` <div class="icon">${this._currentIcon}</div> `
  }
}
