/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */

import {LitElement, html, css} from 'lit';
import {
  customElement,
  property,
  queryAsync,
  state,
} from 'lit/decorators.js';

// enum DialogStatus {
//   Closed = "closed",
//   Open = "open",
//   Modal = "modal",
//   Dock = "dock",
// }

enum DialogInteraction {
  Idle = "idle",
  Move = "move",
  Resize = "resize",
}

enum DockableDirection {
  None = "none",
  Top = "top",
  Right = "right",
  Bottom = "bottom",
  Left = "left",
}

enum ResizeDirection {
  None = "none",
  N = "n",
  NE = "ne",
  E = "e",
  SE = "se",
  S = "s",
  SW = "sw",
  W = "w",
  NW = "nw",
}

/**
 * An example element.
 *
 * @fires count-changed - Indicates when the count changes
 * @slot - This element has a slot
 * @csspart button - The button
 */
@customElement('mercury-dialog')
export class MercuryDialog extends LitElement {
  static override styles = css`
    :host {
      --me-resize-button-size: 8px;
      display: block;
      font-family: var(--me-font-family, sans-serif);
      z-index: var(--me-dialog-z-index, 1255);
      position: relative;
    }

    dialog {
      border-style: var(--me-border-style, solid);
      border-width: var(--me-border-width, 1px);
      border-color: var(--me-border-color, #e5e5e5);
      box-shadow: 0 1px 2px rgb(20 45 82 / 2%), 0 3px 4px rgb(20 45 82 / 3%), 0 5px 8px rgb(20 45 82 / 4%);
      padding: 0;
      position: fixed;
      margin: auto;
      inset: var(--me-dialog-position-top, 0px) var(--me-dialog-position-right, 0px) var(--me-dialog-position-bottom, 0px) var(--me-dialog-position-left, 0px);
      overflow: auto;
      width: var(--me-dialog-width, var(--me-dialog-width-default, fit-content));
      height: var(--me-dialog-height, var(--me-dialog-height-default, fit-content));
      min-width: var(--me-dialog-min-width, min-content);
      max-width: calc(100vw - var(--me-dialog-viewport-offset, 80px));
      max-height: calc(100vh - var(--me-dialog-viewport-offset, 80px));
      z-index: 1000;
    }

    dialog.is-resizable {
      resize: both;
    }

    dialog.is-resize ::slotted(*) {
      pointer-events: none;
    }

    dialog[open] {
      display: flex;
      flex-direction: column;
      justify-content: stretch;
    }

    dialog[data-dock='left'] {
      height: auto;
      inset: var(--me-dialog-position-top, 0px) var(--me-dialog-position-right, auto) var(--me-dialog-position-bottom, 0px) var(--me-dialog-position-left, 0px);
      margin: 0 auto 0 0;
      max-height: 100dvh;
      max-width: 100dvw;
      width: var(--me-dialog-dock-left-width, var(--me-dialog-width-default, 400px));
    }

    dialog[data-dock='right'] {
      height: auto;
      inset: var(--me-dialog-position-top, 0px) var(--me-dialog-position-right, 0px) var(--me-dialog-position-bottom, 0px) var(--me-dialog-position-left, auto);
      margin: 0 0 0 auto;
      max-height: 100dvh;
      max-width: 100dvw;
      width: var(--me-dialog-dock-right-width, var(--me-dialog-width-default, 400px));
    }

    dialog[data-dock='bottom'] {
      inset: var(--me-dialog-position-top, auto) var(--me-dialog-position-right, 0px) var(--me-dialog-position-bottom, 0px) var(--me-dialog-position-left, 0px);
      margin: auto 0 0 0;
      width: auto;
      max-width: 100dvw;
      height: var(--me-dialog-dock-bottom-height, var(--me-dialog-height-default, 400px));
    }

    dialog[data-dock='top'] {
      inset: var(--me-dialog-position-top, 0px) var(--me-dialog-position-right, 0px) var(--me-dialog-position-bottom, auto) var(--me-dialog-position-left, 0px);
      margin: 0 0 auto 0;
      width: auto;
      max-width: 100dvw;
      height: var(--me-dialog-dock-top-height, var(--me-dialog-height-default, 400px));
    }

    dialog::backdrop {
      background-color: black;
      opacity: 0.4;
    }

    #dragButton {
      cursor: move;
    }

    header {
      background-color: var(--me-dialog-header-background-color, #fff);
      display: flex;
      justify-content: space-between;
      padding: var(--me-dialog-header-space-inset-y, var(--me-space-inset-y, 5px)) var(--me-dialog-header-space-inset-x, var(--me-space-inset-x, 20px));
      border-bottom-style: var(--me-border-style, solid);
      border-bottom-width: var(--me-border-width, 1px);
      border-bottom-color: var(--me-border-color, #e5e5e5);
      position: sticky;
      top: 0;
    }

    dialog.is-moveable header {
      cursor: grab;
    }

    h2 {
      font-size: var(--me-label-font-size, 16px);
      line-height: var(--me-label-line-height, 1.1);
      margin-inline-end: var(--me-space-inset, .5em);
    }

    main {
      position: relative;
      background-color: var(--me-dialog-main-background-color, #fff);
      padding: var(--me-dialog-main-space-inset-y, var(--me-space-inset-y, 20px)) var(--me-dialog-main-space-inset-y, var(--me-space-inset-y, 20px));
      overflow-y: auto;
      flex-grow: 1;
      flex-shrink: 1;
      flex-basis: fit-content;
    }

    .buttons {
      display: flex;
      justify-content: flex-end;
      margin-inline-end: -10px;
    }

    form[method='dialog'] {
      align-items: stretch;
      display: flex;
    }

    button {
      height: var(--me-dialog-icon-button-height, 40px);
      width: var(--me-dialog-icon-button-width, 40px);
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      border-radius: var(--me-dialog-icon-button-radius, 3px);
      background-color: var(--me-dialog-icon-button-background-color, #fff);
      transition: all .2s ease-out;
    }

    button:hover {
      background-color: var(--me-dialog-icon-button-background-color-hover, #efefef);
    }

    button[data-resize-dir] {
      position: absolute;
      border-radius: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      z-index: 10;
      background: none;
      /* Let touch drags reach the pointer handlers instead of panning the page. */
      touch-action: none;
    }

    button[data-resize-dir]:hover {
      background-color: var(--me-dialog-icon-button-background-color-hover, #efefef);
    }

    /* Finger-sized resize handle on touch screens. */
    @media (pointer: coarse) {
      :host {
        --me-resize-button-size: 20px;
      }
    }

    button[data-resize-dir]:after {
      content: "";
      display: block;
      border: 0 #888 solid;
    }

    button[data-resize-dir="e"],
    button[data-resize-dir="w"] {
      cursor: ew-resize;
      height: auto;
      width: var(--me-resize-button-size);
    }

    button[data-resize-dir="e"]:after,
    button[data-resize-dir="w"]:after {
      height: 2em;
      width: 3px;
      border-left-width: 1px;
      border-right-width: 1px;
      box-shadow: 0 0 0 calc(var(--me-resize-button-size) / 2) #fff;
      background: var(--me-dialog-main-background-color, #fff);
    }


    button[data-resize-dir="e"]:hover:after,
    button[data-resize-dir="w"]:hover:after {
      background-color: var(--me-dialog-icon-button-background-color-hover, #efefef);
      box-shadow: 0 0 0 calc(var(--me-resize-button-size) / 2) var(--me-dialog-icon-button-background-color-hover, #efefef);
    }

    button[data-resize-dir="e"] {
      inset: 0 0 0 auto;
      justify-content: flex-start;
    }

    button[data-resize-dir="w"] {
      inset: 0 auto 0 0;
      justify-content: flex-end;
    }

    button[data-resize-dir="n"],
    button[data-resize-dir="s"] {
      cursor: ns-resize;
      height: var(--me-resize-button-size);
      width: auto;
    }

    button[data-resize-dir="n"]:after,
    button[data-resize-dir="s"]:after {
      width: 2em;
      height: 3px;
      border-top-width: 1px;
      border-bottom-width: 1px;
    }

    button[data-resize-dir="n"] {
      inset: 0 0 auto 0;
      align-items: flex-end;
    }

    button[data-resize-dir="s"] {
      inset: auto 0 0 0;
      align-items: flex-start;
    }

    ::slotted([slot="footer"]) {
      background-color: var(--me-dialog-footer-background-color, #fff);
      padding: var(--me-dialog-footer-space-inset-y, var(--me-space-inset-y, 5px)) var(--me-dialog-footer-space-inset-x, var(--me-space-inset-x, 20px));
      border-top-style: var(--me-border-style, solid);
      border-top-width: var(--me-border-width, 1px);
      border-top-color: var(--me-border-color, #e5e5e5);
      position: sticky;
      bottom: 0;
    }

    dialog.is-moveable footer {
      cursor: grab;
    }

    button i {
      background-position: center;
      background-repeat: no-repeat;
      display: block;
      height: 50%;
      width: 50%;
    }

    button span {
      position: absolute !important;
      overflow: hidden;
      clip: rect(1px,1px,1px,1px);
      width: 1px;
      height: 1px;
      word-wrap: normal;
    }

    #closeButton i {
      background-image: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512"><!--! Font Awesome Pro 6.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license (Commercial License) Copyright 2022 Fonticons, Inc.--><path d="M310.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L160 210.7 54.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L114.7 256 9.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 301.3l105.4 105.3c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L205.3 256l105.3-105.4z"/></svg>');
    }

    #dragButton i {
      background-image: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><!--! Font Awesome Pro 6.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license (Commercial License) Copyright 2022 Fonticons, Inc.--><path d="M278.6 9.4c-12.5-12.5-32.8-12.5-45.3 0l-64 64c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l9.4-9.4V224H109.3l9.4-9.4c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-64 64c-12.5 12.5-12.5 32.8 0 45.3l64 64c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-9.4-9.4H224v114.8l-9.4-9.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l64 64c12.5 12.5 32.8 12.5 45.3 0l64-64c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-9.4 9.4V288h114.8l-9.4 9.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l64-64c12.5-12.5 12.5-32.8 0-45.3l-64-64c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l9.4 9.4H288V109.3l9.4 9.4c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-64-64z"/></svg>');
    }

    #dockButton i {
      background-image: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><!--! Font Awesome Pro 6.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license (Commercial License) Copyright 2022 Fonticons, Inc.--><path d="M7.724 65.49A64.308 64.308 0 0 1 32 40.56a63.55 63.55 0 0 1 25.46-8.23c2.15-.22 4.33-.33 6.54-.33h384c35.3 0 64 28.65 64 64v320c0 35.3-28.7 64-64 64H64c-35.35 0-64-28.7-64-64V96c0-2.21.112-4.39.33-6.54a63.634 63.634 0 0 1 7.394-23.97zM48 416c0 8.8 7.16 16 16 16h384c8.8 0 16-7.2 16-16V224H48v192z"/></svg>');
    }

    #undockButton i {
      background-image: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><!--! Font Awesome Pro 6.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license (Commercial License) Copyright 2022 Fonticons, Inc.--><path d="M432 48H208c-17.7 0-32 14.33-32 32v16h-48V80c0-44.18 35.8-80 80-80h224c44.2 0 80 35.82 80 80v224c0 44.2-35.8 80-80 80h-16v-48h16c17.7 0 32-14.3 32-32V80c0-17.67-14.3-32-32-32zm-112 80c35.3 0 64 28.7 64 64v256c0 35.3-28.7 64-64 64H64c-35.35 0-64-28.7-64-64V192c0-35.3 28.65-64 64-64h256zM64 464h256c8.8 0 16-7.2 16-16V256H48v192c0 8.8 7.16 16 16 16z"/></svg>');
    }
  `;

  /**
   * Whether the dialog should be open or not.
   */
  @property({type: Boolean, reflect: true})
  open = false;

  /**
   * Whether the dialog should be treated as a modal with a backdrop.
   */
  @property({type: Boolean, reflect: true})
  modal = false;

  /**
   * Whether the dialog should be moveable.
   */
  @property({type: Boolean, reflect: true})
  moveable = false;

  /**
   * Whether to render a move button.
   */
  @property({type: Boolean, reflect: true})
  moveBtn = false;

  /**
   * The location in which the dialog should be docked.
   */
  @property({
    type: DockableDirection,
    reflect: true,
  })
  dock = 'none';

  /**
   * True if a docked dialog should push the page contents over
   * rather than overlaying.
   */
  @property({type: Boolean, reflect: true})
  push = false;

  /**
   * The location in which the dialog should be docked.
   */
  @property({type: Boolean, reflect: true})
  dockable = false;

  @property({type: Boolean, reflect: true, attribute: 'hide-close-button'})
  hideCloseButton = false;

  @property({type: Number, reflect: true})
  backdropOpacity = 1;

  @property({type: String, attribute: false})
  returnValue = '';

  @property({type: Number, reflect: true})
  minWidth = 200;

  /**
   * Whether or not the dialog is resizable.
   */
  @property({type: Boolean, reflect: true})
  resizable = false;

  @state()
  protected _height: number | null = null;

  @state()
  protected _width: number | null = null;

  @state()
  private _dialogInteraction = DialogInteraction.Idle;

  /**
   * The title shown in the dialog header when open.
   */
  @property({type: String, reflect: true})
  override title = '';

  @queryAsync('#dialog')
  private _dialog!: HTMLDialogElement;

  private _dragStartX = 0;
  private _dragStartY = 0;
  private _dragStartHeight = 0;
  private _dragStartWidth = 0;
  private _offsetTop = 0;
  private _offsetLeft = 0;
  // private _dialogStatus = DialogStatus.Closed;
  private _resizeDirection = ResizeDirection.None;
  private _resizeObserver: ResizeObserver | null = null;
  // The touch or pen pointer currently resizing the dialog, if any.
  private _resizePointerId: number | null = null;
  // Changes when the dialog is removed, so a mouse drag still starting can
  // tell it was cancelled.
  private _dragStartToken = 0;
  private styles = document.createElement('style');

  override connectedCallback() {
    super.connectedCallback();
    this.styles.setAttribute('class', 'mercury-dialog-styles');
    document.head.appendChild(this.styles);
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.styles.remove();
    // Don't leave a drag half-finished (and its listeners behind) when the
    // dialog is removed from the page, and drop a mouse drag that is still
    // starting.
    this._dragStartToken++;
    this._stopListeningForResizePointer();
    this._onDragMouseUp();
  }

  _getResizeDirection () {
    switch (this.dock) {
      case 'top':
        return ResizeDirection.S
      case 'right':
        return ResizeDirection.W
      case 'bottom':
        return ResizeDirection.N
      case 'left':
        return ResizeDirection.E
      default:
        return ResizeDirection.None
    }
  }

  /**
   *  Mimic the HTMLDialogElement close event.
   */
  async _handleClose () {
    const dialog = await this._dialog;
    this.returnValue = dialog.returnValue;
    // End a touch or pen drag now, before a close listener can reopen the
    // dialog in the same update.
    this._endPointerResize();
    this.open = false;
    this._pushBody();
    this.dispatchEvent(new Event('close'));
  }

  /**
   *  Mimic the HTMLDialogElement cancel event.
   */
  async _handleCancel () {
    const dialog = await this._dialog;
    this.returnValue = dialog.returnValue;
    this.dispatchEvent(new Event('cancel'));
  }

  async _keydownHandler(event: Event) {
    if ((event as KeyboardEvent).code === 'Escape') {
      const rootElement = this.getRootNode() as Document;
      const domElement = rootElement.querySelector(`#${this.id}`);
      if (domElement && !this.hideCloseButton && domElement.contains(rootElement.activeElement)) {
        this._handleClose();
      }
    }
  }

  override render() {
    return html`
      <dialog
        id="dialog"
        part="dialog"
        data-dock=${this.dock}
        @close=${this._handleClose}
        @cancel=${this._handleCancel}
        class=${[this.moveable && 'is-moveable', this.resizable && (this.dock === 'none' || !this.dock) ? 'is-resizable' : 'not-resizable', `is-${this._dialogInteraction}`].join(' ')}
      >
        ${this.title || !this.hideCloseButton
          ? html`<header @mousedown=${this._onMoveMouseDown}>
              ${this.title ? html`<h2>${this.title}</h2>` : html``}
              <div class="buttons">
                ${this.moveable && this.moveBtn
                  ? html`<button
                      @mousedown=${this._onMoveMouseDown}
                      part="drag-button"
                      id="dragButton"
                    >
                      <i></i>
                      <span>Drag</span>
                    </button>`
                  : html``}
                ${!this.dockable
                  ? ''
                  : this.dock === 'none'
                    ? html`<button
                        @click=${this._onDock()}
                        part="dock-button"
                        id="dockButton"
                      >
                        <i></i>
                        <span>Dock</span>
                      </button>`
                    : html`<button
                        @click=${this._onUnDock}
                        part="undock-button"
                        id="undockButton"
                      >
                      <i></i>
                      <span>Undock</span>
                      </button>`}
                <form method="dialog">
                  ${!this.hideCloseButton
                    ? html`<button
                      @click=${this._onCloseClick}
                      part="close-button"
                      id="closeButton"
                    >
                      <i></i>
                      <span>Close</span>
                    </button>`
                    : html``}
                </form>
              </div>
            </header>`
          : html``}
          ${this.resizable && this.dock !== 'none'
            ? html`<button
            @mousedown=${this._onResizeMouseDown}
            @pointerdown=${this._onResizePointerDown}
            id="resizeButton"
            data-resize-dir=${this._getResizeDirection()}
            >
              <span>Resize</span>
            </button>`
            : html``}
          <main>
            <slot></slot>
          </main>
          <footer @mousedown=${this._onMoveMouseDown}>
            <slot name="footer"></slot>
          </footer>
        </dialog>
    `;
  }

  override async updated(changedProperties) {
    const closed = changedProperties.has('open') && !this.open;
    if (changedProperties.has('dock') || closed) {
      // The drag's direction and starting size belong to the old dock, and a
      // closed dialog has nothing left to resize.
      this._endPointerResize();
    }
    if (changedProperties.has('dock') || changedProperties.has('push') || changedProperties.has('modal')) {
      this._pushBody();
    }
    if (this.open) {
      this.getRootNode().addEventListener('keydown', (e: Event) => this._keydownHandler(e));
    } else {
      this.getRootNode().removeEventListener('keydown', (e: Event) => this._keydownHandler(e));
    }

    if (this.dock !== 'none') {
      if (this.open) {
        // Set up resize observer when dialog opens
        const dialog = await this._dialog;
        if (!this._resizeObserver) {
          this._resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
              if (!this._height || !this._width) {
                this._height = entry.contentRect.height;
                this._width = entry.contentRect.width;
                document.documentElement.style.setProperty(`--me-dialog-dock-${this.dock}-height`, `${this._height}px`);
                document.documentElement.style.setProperty(`--me-dialog-dock-${this.dock}-width`, `${this._width}px`);
              }
            }
          });
        }
        this._resizeObserver.observe(dialog);
      } else {
        // Clean up observer when dialog closes
        if (this._resizeObserver) {
          this._resizeObserver.disconnect();
        }
      }
    }
  }

  /**
   * showModal
   * Shows the dialog as a modal with a background overlay.
   */
  public async showModal() {
    this.modal = true;
    this.open = true;

    if (this.isDocked()) {
      this._onDock();
    }

    (await this._dialog).showModal();
    this.dispatchEvent(new Event('open'));
  }

  /**
   * show
   * Shows the dialog.
   */
  public async show() {
    this.modal = false;
    this.open = true;

    if (this.isDocked()) {
      await this._onDock(this.dock)();
    }

    (await this._dialog).show();
    this.dispatchEvent(new Event('open'));
  }

  /**
   * close
   * Closes the dialog.
   */
  public async close() {
    if (this.isDocked()) {
      await this._onDock(this.dock)();
    }
    (await this._dialog).close();
  }

  /**
   * isDocked
   * True if docked.
   */
  public isDocked() {
    return this.dock && this.dock !== 'none';
  }

  private _onCloseClick() {
    this.open = false;
  }

  private _onDock = (direction = 'right') => async () => {
    const dialog = await this._dialog;

    dialog.style.removeProperty('inset');
    dialog.style.removeProperty('height');
    dialog.style.removeProperty('width');

    this.dock = direction;

    if (dialog.offsetHeight > 0) {
      document.documentElement.style.setProperty(`--me-dialog-dock-${direction}-height`, `${this._height}px`);
    }

    if (dialog.offsetWidth > 0) {
      document.documentElement.style.setProperty(`--me-dialog-dock-${direction}-height`, `${this._width}px`);
    }
    this._pushBody();
  };

  private _onUnDock = async () => {
    this.dock = 'none';
  };

  private async _onResizeMouseDown(event: MouseEvent) {
    if (this._resizePointerId !== null) {
      // A touch or pen drag owns the resize; a mouse press must not take over.
      return;
    }
    this._dialogInteraction = DialogInteraction.Resize;
    if (event.target instanceof HTMLButtonElement) {
      const dir = event.target.getAttribute('data-resize-dir');
      this._resizeDirection = dir as ResizeDirection;
    }
    this._onDragMouseDown(event);
  }

  /**
   * Resizes the dialog from a touch or pen drag.
   *
   * The browser takes such a drag for a pan and fires pointercancel, and no
   * mouse events fire for it, so it can't be handled by _onResizeMouseDown
   * alone. Mouse input is left to the mouse events.
   *
   * This path is self-contained: it follows the pointer with pointer events
   * only, so a mouse used at the same time can't move or end the drag.
   */
  private _onResizePointerDown(event: PointerEvent) {
    // Only touch and pen are handled here. Mouse input has its own events,
    // and an event without a pointer type is not a real finger or pen.
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
      return;
    }
    if (this._dragInProgress()) {
      // Stops this press's compatibility mouse events, which would otherwise
      // restart and then end the drag that is under way.
      event.preventDefault();
      return;
    }
    const handle = event.currentTarget as HTMLElement;
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>('#dialog');
    if (!dialog) {
      return;
    }
    // Stops the compatibility mouse events some pens fire, which would start
    // a second drag.
    event.preventDefault();
    try {
      // Touch pointers are captured implicitly; this keeps pen drags on the
      // handle too. It throws if the pointer is already gone.
      handle.setPointerCapture(event.pointerId);
    } catch {
      // Not needed for the drag to work.
    }
    this._resizePointerId = event.pointerId;
    this._dialogInteraction = DialogInteraction.Resize;
    this._resizeDirection = handle.getAttribute(
      'data-resize-dir'
    ) as ResizeDirection;
    this._startDrag(event, dialog);
    document.addEventListener('pointermove', this._onResizePointerMove);
    document.addEventListener('pointerup', this._onResizePointerEnd);
    document.addEventListener('pointercancel', this._onResizePointerEnd);
    // The pointer is lost without pointerup or pointercancel reaching the
    // document, for example when an ancestor stops the event.
    document.addEventListener('lostpointercapture', this._onResizePointerEnd);
  }

  private _onResizePointerMove = (event: PointerEvent) => {
    if (event.pointerId === this._resizePointerId) {
      this._onDragMouseMove(event);
    }
  };

  private _onResizePointerEnd = (event: PointerEvent) => {
    if (event.pointerId !== this._resizePointerId) {
      return;
    }
    this._stopListeningForResizePointer();
    this._onDragMouseUp();
  };

  private _endPointerResize() {
    if (this._resizePointerId !== null) {
      this._stopListeningForResizePointer();
      this._onDragMouseUp();
    }
  }

  private _stopListeningForResizePointer() {
    this._resizePointerId = null;
    document.removeEventListener('pointermove', this._onResizePointerMove);
    document.removeEventListener('pointerup', this._onResizePointerEnd);
    document.removeEventListener('pointercancel', this._onResizePointerEnd);
    document.removeEventListener(
      'lostpointercapture',
      this._onResizePointerEnd
    );
  }

  /**
   * Whether a resize or move is under way, so a touch or pen must not start
   * another one over it.
   */
  private _dragInProgress() {
    return (
      this._resizePointerId !== null ||
      this._dialogInteraction !== DialogInteraction.Idle
    );
  }

  private async _onMoveMouseDown(event: MouseEvent) {
    if (this.moveable && this._resizePointerId === null) {
      this._dialogInteraction = DialogInteraction.Move;
      this.dock = 'none';
      this._onDragMouseDown(event);
    }
  }

  private async _onDragMouseDown(event: MouseEvent) {
    const token = this._dragStartToken;
    const dialog = await this._dialog;
    if (token !== this._dragStartToken) {
      // Removed (and maybe added back) while waiting for the dialog.
      return;
    }
    this._startDrag(event, dialog);

    document.addEventListener('mouseup', this._onDragMouseUp);
    document.addEventListener('mousemove', this._onDragMouseMove);
  }

  private _startDrag(event: MouseEvent, dialog: HTMLDialogElement) {
    this._dragStartX = event.clientX;
    this._dragStartY = event.clientY;
    this._dragStartHeight = dialog.offsetHeight;
    this._dragStartWidth = dialog.offsetWidth;
    this._offsetLeft = dialog.offsetLeft;
    this._offsetTop = dialog.offsetTop;
  }

  private _onDragMouseUp = () => {
    this._dialogInteraction = DialogInteraction.Idle;
    document.removeEventListener('mouseup', this._onDragMouseUp);
    document.removeEventListener('mousemove', this._onDragMouseMove);
  };

  private _onDragMouseMove = async (event: MouseEvent) => {
    const dialog = await this._dialog;
    const diffX = event.clientX - this._dragStartX;
    const diffY = event.clientY - this._dragStartY;

    switch (this._dialogInteraction) {
      case DialogInteraction.Move:
        dialog.style.left = `${
          Math.min(
            Math.max(0, this._offsetLeft + diffX),
            window.innerWidth - dialog.offsetWidth
        )}px`;
        dialog.style.top = `${
          this._offsetTop + diffY
        }px`;
        dialog.style.right = 'auto';
        dialog.style.bottom = 'auto';
        break;
      case DialogInteraction.Resize:
        switch (this._resizeDirection) {
          case ResizeDirection.N:
            this._height = Math.min(this._dragStartHeight - diffY, window.innerHeight);
            document.documentElement.style.setProperty(`--me-dialog-dock-${this.dock}-height`, `${this._height}px`);
            break;
          case ResizeDirection.E:
            this._width = Math.max(
              this.minWidth,
              Math.min(this._dragStartWidth + diffX, window.innerWidth),
            );
            document.documentElement.style.setProperty(`--me-dialog-dock-${this.dock}-width`, `${this._width}px`);
            break;
          case ResizeDirection.S:
            this._height = Math.min(this._dragStartHeight + diffY, window.innerHeight);
            document.documentElement.style.setProperty(`--me-dialog-dock-${this.dock}-height`, `${this._height}px`);
            break;
          case ResizeDirection.W:
            this._width = Math.max(
              this.minWidth,
              Math.max(0, Math.min(this._dragStartWidth - diffX, window.innerWidth)),
            );
            document.documentElement.style.setProperty(`--me-dialog-dock-${this.dock}-width`, `${this._width}px`);
            break;
          default:
            break;
        }
        break;
      default:
        break;
    }
  };

  /**
   * Sets padding on the <body> element for to compensate for any
   * push enabled docked dialogs.
   */
  private _pushBody = async () => {
    const padding = {top: '', right: '', bottom: '', left: ''};

    // Loop over all dialogs in case of multiples.
    if (this.open && this.push) {
      switch (this.dock) {
        case 'top':
          padding.top = `padding-top: var(--me-dialog-offset-top, var(--me-dialog-dock-${this.dock}-height)) !important;`;
          break;
        case 'right':
          padding.right = `padding-right: var(--me-dialog-offset-right, var(--me-dialog-dock-${this.dock}-width)) !important;`;
          break;
        case 'bottom':
          padding.bottom = `padding-bottom: var(--me-dialog-offset-bottom, var(--me-dialog-dock-${this.dock}-height)) !important;`;
          break;
        case 'left':
          padding.left = `padding-left: var(--me-dialog-offset-left, var(--me-dialog-dock-${this.dock}-width)) !important;`;
          break;
        default:
          break;
      }
    }

    // Write the styles to a stylesheet specific to this dialog.
    this.styles.innerHTML = `body {
      transition: padding var(--me-dialog-duration, 200) var(--me-dialog-timing, ease-out);
      ${Object.values(padding).filter(value => value).join('\n')}
    }`;
  }

}

declare global {
  interface HTMLElementTagNameMap {
    'mercury-dialog': MercuryDialog;
  }
}
