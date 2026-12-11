/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */

import {MercuryDialog} from '../mercury-dialog.js';

import {fixture, assert, nextFrame} from '@open-wc/testing';
import {html} from 'lit/static-html.js';

suite('mercury-dialog', () => {
  test('is defined', () => {
    const el = document.createElement('mercury-dialog');
    assert.instanceOf(el, MercuryDialog);
  });

  test('renders with default values', async () => {
    const el = await fixture(html`<mercury-dialog></mercury-dialog>`);
    assert.shadowDom.equal(
      el,
      `
      <dialog>
      <slot></slot>
      </dialog>
    `
    );
  });

  test('renders with a set open state', async () => {
    const el = await fixture(html`<mercury-dialog open></mercury-dialog>`);
    assert.shadowDom.equal(
      el,
      `
      <dialog open>
      <slot></slot>
      </dialog>
    `
    );
  });

  // test('handles a click', async () => {
  //   const el = (await fixture(html`<mercury-dialog></mercury-dialog>`)) as MercuryDialog;
  //   const button = el.shadowRoot!.querySelector('button')!;
  //   button.click();
  //   await el.updateComplete;
  //   assert.shadowDom.equal(
  //     el,
  //     `
  //     <h1>Hello, World!</h1>
  //     <button part="button">Click Count: 1</button>
  //     <slot></slot>
  //   `
  //   );
  // });

  // test('styling applied', async () => {
  //   const el = (await fixture(html`<mercury-dialog></mercury-dialog>`)) as MercuryDialog;
  //   await el.updateComplete;
  //   assert.equal(getComputedStyle(el).paddingTop, '16px');
  // });
});

suite('mercury-dialog resize handle with touch input', () => {
  const WIDTH_PROPERTY = '--me-dialog-dock-right-width';

  const pointerEvent = (
    type: string,
    {pointerId = 1, pointerType = 'touch', clientX = 0, clientY = 0} = {}
  ) =>
    new PointerEvent(type, {
      pointerId,
      pointerType,
      isPrimary: true,
      clientX,
      clientY,
      bubbles: true,
      composed: true,
      cancelable: true,
    });

  const currentWidth = () =>
    document.documentElement.style.getPropertyValue(WIDTH_PROPERTY);

  const interactionClass = async (el: MercuryDialog) => {
    await el.updateComplete;
    return el
      .shadowRoot!.querySelector('#dialog')!
      .className.split(' ')
      .find((name) => name === 'is-idle' || name === 'is-resize');
  };

  const setup = async (dock = 'right') => {
    const el = await fixture<MercuryDialog>(
      html`<mercury-dialog dock=${dock} resizable>
        <p>Content</p>
      </mercury-dialog>`
    );
    await el.show();
    // Wait for the dialog's size to be reported on the page.
    await nextFrame();
    await nextFrame();
    const handle =
      el.shadowRoot!.querySelector<HTMLButtonElement>('#resizeButton')!;
    const dialog = el.shadowRoot!.querySelector<HTMLDialogElement>('#dialog')!;
    const startWidth = dialog.offsetWidth;
    assert.isAbove(startWidth, 0, 'the docked dialog is visible');
    if (dock === 'right') {
      assert.notEqual(currentWidth(), '', 'the dialog reports its width');
    }
    return {el, handle, dialog, startWidth, initialWidth: currentWidth()};
  };

  teardown(() => {
    document.documentElement.style.removeProperty(WIDTH_PROPERTY);
    for (const dock of ['right', 'left', 'top', 'bottom']) {
      for (const size of ['width', 'height']) {
        document.documentElement.style.removeProperty(
          `--me-dialog-dock-${dock}-${size}`
        );
      }
    }
  });

  test('does not let the browser pan a touch drag on the handle', async () => {
    const {handle} = await setup();
    assert.equal(getComputedStyle(handle).touchAction, 'none');
  });

  test('resizes with a touch drag', async () => {
    const {handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    // The dialog is docked right, so dragging left makes it wider.
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 725}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth - 25}px`);
  });

  test('stops resizing when the touch ends', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    assert.equal(await interactionClass(el), 'is-resize');
    handle.dispatchEvent(pointerEvent('pointerup', {clientX: 650}));
    await nextFrame();
    assert.equal(await interactionClass(el), 'is-idle');
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 500}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('stops resizing when the browser cancels the touch', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointercancel', {clientX: 650}));
    await nextFrame();
    assert.equal(await interactionClass(el), 'is-idle');
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 500}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('resizes with a pen drag', async () => {
    const {handle, startWidth} = await setup();
    handle.dispatchEvent(
      pointerEvent('pointerdown', {clientX: 700, pointerType: 'pen'})
    );
    await nextFrame();
    handle.dispatchEvent(
      pointerEvent('pointermove', {clientX: 650, pointerType: 'pen'})
    );
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('leaves mouse input to the mouse events', async () => {
    const {el, handle, initialWidth} = await setup();
    const down = pointerEvent('pointerdown', {
      clientX: 700,
      pointerType: 'mouse',
    });
    handle.dispatchEvent(down);
    await nextFrame();
    // The touch path did not take the press (it would have cancelled it).
    assert.isFalse(down.defaultPrevented);
    assert.equal(await interactionClass(el), 'is-idle');
    handle.dispatchEvent(
      pointerEvent('pointermove', {clientX: 650, pointerType: 'mouse'})
    );
    await nextFrame();
    assert.equal(currentWidth(), initialWidth);
  });

  test('takes over a touch press so the browser does not pan', async () => {
    const {handle} = await setup();
    const down = pointerEvent('pointerdown', {clientX: 700});
    handle.dispatchEvent(down);
    assert.isTrue(down.defaultPrevented);
  });

  test('ignores other pointers while a touch drag is under way', async () => {
    const {handle, startWidth, initialWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    // A second finger neither moves nor ends the drag.
    handle.dispatchEvent(
      pointerEvent('pointerdown', {pointerId: 2, clientX: 300})
    );
    handle.dispatchEvent(
      pointerEvent('pointermove', {pointerId: 2, clientX: 100})
    );
    handle.dispatchEvent(
      pointerEvent('pointerup', {pointerId: 2, clientX: 100})
    );
    await nextFrame();
    assert.equal(currentWidth(), initialWidth);
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('stops resizing when the pointer capture is lost', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    // pointerup never reaches the document, but the capture is released.
    handle.dispatchEvent(pointerEvent('lostpointercapture', {clientX: 650}));
    await nextFrame();
    assert.equal(await interactionClass(el), 'is-idle');
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 500}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    // A new drag can start afterwards.
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 680}));
    await nextFrame();
    // The drag starts from the dialog's current size (borders included).
    assert.isAbove(parseFloat(currentWidth()), startWidth + 50);
  });

  test('is not affected by the mouse during a touch drag', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    document.dispatchEvent(new MouseEvent('mousemove', {clientX: 300}));
    document.dispatchEvent(new MouseEvent('mouseup'));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    assert.equal(await interactionClass(el), 'is-resize');
  });

  test('leaves nothing behind when removed during a touch drag', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    const removed: string[] = [];
    const original = document.removeEventListener;
    document.removeEventListener = function (
      this: Document,
      type: string,
      ...rest: unknown[]
    ) {
      removed.push(type);
      return (original as Function).call(this, type, ...rest);
    } as typeof document.removeEventListener;
    try {
      el.remove();
    } finally {
      document.removeEventListener = original;
    }
    for (const type of [
      'pointermove',
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ]) {
      assert.include(removed, type);
    }
    assert.equal(await interactionClass(el), 'is-idle');
    document.dispatchEvent(pointerEvent('pointermove', {clientX: 100}));
    document.dispatchEvent(new MouseEvent('mousemove', {clientX: 100}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('does not keep the dialog in a resizing state after a tap', async () => {
    const {el, handle} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    assert.equal(await interactionClass(el), 'is-resize');
    handle.dispatchEvent(pointerEvent('pointerup', {clientX: 700}));
    assert.equal(await interactionClass(el), 'is-idle');
  });

  test('ignores a mouse press while a touch drag is under way', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    // A mouse button pressed on the handle must not restart or end the drag.
    handle.dispatchEvent(
      new MouseEvent('mousedown', {
        clientX: 300,
        bubbles: true,
        composed: true,
      })
    );
    await nextFrame();
    document.dispatchEvent(new MouseEvent('mouseup'));
    await nextFrame();
    assert.equal(await interactionClass(el), 'is-resize');
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    // Measured from where the touch started.
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('ignores a touch while a mouse drag is under way', async () => {
    const {handle, startWidth} = await setup();
    handle.dispatchEvent(
      new MouseEvent('mousedown', {clientX: 700, bubbles: true, composed: true})
    );
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 300}));
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 100}));
    await nextFrame();
    assert.notEqual(currentWidth(), `${startWidth + 200}px`);
    document.dispatchEvent(new MouseEvent('mousemove', {clientX: 650}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    document.dispatchEvent(new MouseEvent('mouseup'));
  });

  test('stops a touch drag when the dialog is docked elsewhere', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    el.dock = 'left';
    await el.updateComplete;
    assert.equal(await interactionClass(el), 'is-idle');
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 500}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    assert.equal(
      document.documentElement.style.getPropertyValue(
        '--me-dialog-dock-left-width'
      ),
      ''
    );
  });

  test('adds no listeners when removed before a mouse press settles', async () => {
    const {el, handle} = await setup();
    const added: string[] = [];
    const original = document.addEventListener;
    document.addEventListener = function (
      this: Document,
      type: string,
      ...rest: unknown[]
    ) {
      added.push(type);
      return (original as Function).call(this, type, ...rest);
    } as typeof document.addEventListener;
    try {
      handle.dispatchEvent(
        new MouseEvent('mousedown', {
          clientX: 700,
          bubbles: true,
          composed: true,
        })
      );
      el.remove();
      await nextFrame();
    } finally {
      document.addEventListener = original;
    }
    assert.notInclude(added, 'mousemove');
    assert.notInclude(added, 'mouseup');
  });

  test('ignores a press without a pointer type', async () => {
    const {el, handle} = await setup();
    // A bare event, such as a test helper dispatches, is not a finger or pen.
    handle.dispatchEvent(
      new PointerEvent('pointerdown', {bubbles: true, composed: true})
    );
    assert.equal(await interactionClass(el), 'is-idle');
  });

  test('keeps a mouse drag going when a touch taps the handle', async () => {
    const {handle, startWidth} = await setup();
    handle.dispatchEvent(
      new MouseEvent('mousedown', {clientX: 700, bubbles: true, composed: true})
    );
    await nextFrame();
    const tap = pointerEvent('pointerdown', {clientX: 300});
    handle.dispatchEvent(tap);
    // The tap's compatibility mouse events are cancelled, so they can't
    // restart and end the mouse drag.
    assert.isTrue(tap.defaultPrevented);
    document.dispatchEvent(new MouseEvent('mousemove', {clientX: 650}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
    document.dispatchEvent(new MouseEvent('mouseup'));
  });

  test('stops a touch drag when the dialog is closed', async () => {
    const {el, handle, startWidth} = await setup();
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    await el.close();
    // The dialog's own close event sets `open` on the next task.
    await nextFrame();
    await el.updateComplete;
    assert.equal(await interactionClass(el), 'is-idle');
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 500}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('stops a touch drag when the dialog is closed and reopened at once', async () => {
    const {el, handle, startWidth} = await setup();
    el.addEventListener('close', () => el.show(), {once: true});
    handle.dispatchEvent(pointerEvent('pointerdown', {clientX: 700}));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 650}));
    await nextFrame();
    await el.close();
    await nextFrame();
    await nextFrame();
    assert.isTrue(el.open);
    assert.equal(await interactionClass(el), 'is-idle');
    handle.dispatchEvent(pointerEvent('pointermove', {clientX: 500}));
    await nextFrame();
    assert.equal(currentWidth(), `${startWidth + 50}px`);
  });

  test('drops a mouse press when removed and added back before it settles', async () => {
    const {el, handle} = await setup();
    const parent = el.parentNode!;
    const added: string[] = [];
    const original = document.addEventListener;
    document.addEventListener = function (
      this: Document,
      type: string,
      ...rest: unknown[]
    ) {
      added.push(type);
      return (original as Function).call(this, type, ...rest);
    } as typeof document.addEventListener;
    try {
      handle.dispatchEvent(
        new MouseEvent('mousedown', {
          clientX: 700,
          bubbles: true,
          composed: true,
        })
      );
      el.remove();
      parent.appendChild(el);
      await nextFrame();
    } finally {
      document.addEventListener = original;
    }
    assert.notInclude(added, 'mousemove');
    assert.notInclude(added, 'mouseup');
  });

  const dragOtherDock = async (
    dock: 'left' | 'top' | 'bottom',
    from: {clientX: number; clientY: number},
    to: {clientX: number; clientY: number},
    property: string,
    delta: number
  ) => {
    const {dialog, handle, el} = await setup(dock);
    const horizontal = dock === 'left';
    const start = horizontal ? dialog.offsetWidth : dialog.offsetHeight;
    handle.dispatchEvent(pointerEvent('pointerdown', from));
    await nextFrame();
    handle.dispatchEvent(pointerEvent('pointermove', to));
    await nextFrame();
    assert.equal(
      document.documentElement.style.getPropertyValue(property),
      `${start + delta}px`
    );
    handle.dispatchEvent(pointerEvent('pointerup', to));
    await nextFrame();
    assert.equal(await interactionClass(el), 'is-idle');
  };

  test('resizes a left dock with a touch drag', async () => {
    await dragOtherDock(
      'left',
      {clientX: 300, clientY: 100},
      {clientX: 350, clientY: 100},
      '--me-dialog-dock-left-width',
      50
    );
  });

  test('resizes a bottom dock with a touch drag', async () => {
    await dragOtherDock(
      'bottom',
      {clientX: 300, clientY: 500},
      {clientX: 300, clientY: 450},
      '--me-dialog-dock-bottom-height',
      50
    );
  });

  test('resizes a top dock with a touch drag', async () => {
    await dragOtherDock(
      'top',
      {clientX: 300, clientY: 300},
      {clientX: 300, clientY: 350},
      '--me-dialog-dock-top-height',
      50
    );
  });
});
