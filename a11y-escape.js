/* A keyboard user must be able to LEAVE this page, and a sighted touch user must see no change.
 *
 * The engine swallows Tab: measured on the served page, a Tab keydown arrives with
 * defaultPrevented true while the canvas has focus, so focus never moves and the browser never
 * gets the key. On a page whose only focusable element is the canvas that is a keyboard trap in
 * the WCAG sense - the user cannot get out at all.
 *
 * This adds one visually hidden button, first in the document, and a capture-phase Tab handler
 * that runs before the engine's: when the canvas holds focus and Tab is pressed, it stops the
 * event and focuses the button. Activating the button blurs the canvas, so the next Tab leaves
 * the page for the browser's own UI and the key is the browser's again.
 *
 * WHAT THIS DOES AND DOES NOT DO: it makes the page escapable. It does not make the game playable
 * from a keyboard - if this export carries no key bindings, playing is new input design rather
 * than an accessibility fix, and the row says so.
 *
 * The button is clipped to a pixel and positioned absolutely, so it takes no space and paints
 * nothing; it is reachable by keyboard only.
 */
(function () {
  function build() {
    // The engine's canvas is not always id="canvas": this fleet has pages with #c, #cv and #gl,
    // and on those the script returned here and no escape button was ever created. Fall back to
    // the first canvas on the page rather than requiring one particular id.
    var cv = document.getElementById('canvas') || document.querySelector('canvas');
    if (!cv) return false;
    if (!cv.getAttribute('aria-label')) {
      cv.setAttribute('role', 'application');
      cv.setAttribute('aria-label', (document.title || 'Game') + '. Press Tab to leave the game.');
    }
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'kb-exit';
    b.textContent = 'Leave the game';
    b.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;' +
      'overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;';
    // Taking the escape has to land somewhere visible. cv.blur() alone left focus on this clipped
    // button, so the pill would keep naming an action the user had already taken. Move to the first
    // real control after the canvas, or to the document body, which is out of the game either way.
    b.addEventListener('click', function () {
      var cand = document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]');
      for (var i = 0; i < cand.length; i++) {
        var el = cand[i];
        if (el === b || el === cv) continue;
        // THE RULE: a focus move is verified by where focus went, never by calling focus(). On an
        // inert or disabled control focus() is a silent no-op, so a handler that assumes the move
        // succeeded reports a destination it never reached and leaves the pill naming an action
        // already taken. kin's root is the proof: the first control after the canvas sits in an
        // inert subtree until onboarding ends. Skip disabled and [inert] candidates, and accept
        // one only once document.activeElement has actually moved to it.
        if (el.disabled || el.closest('[inert]')) continue;
        var r = el.getBoundingClientRect();
        if (r.width <= 4 || r.height <= 4) continue;
        el.focus();
        if (document.activeElement === el) return;
      }
      if (!document.body.hasAttribute('tabindex')) document.body.setAttribute('tabindex', '-1');
      document.body.focus();
    });
    document.body.insertBefore(b, document.body.firstChild);

    // The button is clipped to a pixel so it takes no space and paints nothing - which leaves a
    // keyboard user who takes the escape route focused on something they cannot see, and activating
    // it leaves focus there. A pill carries the button's own label while it holds focus: fixed, so
    // it cannot shift the canvas, at the bottom edge, at a real type size, with a ring. A pointer
    // user never focuses the button, so they never see it.
    var css = document.createElement('style');
    css.textContent =
      '#kb-pill{position:fixed;left:12px;bottom:12px;z-index:2147483647;display:none;' +
      'max-width:calc(100% - 24px);padding:8px 12px;font:14px/1.2 system-ui,sans-serif;' +
      'color:#efefef;background:#07080d;border:2px solid #f4efe4;border-radius:6px;' +
      'box-shadow:0 2px 8px rgba(0,0,0,.5);pointer-events:none;text-align:left}';
    document.head.appendChild(css);
    var pill = document.createElement('div');
    pill.id = 'kb-pill';
    pill.setAttribute('aria-hidden', 'true');
    document.body.appendChild(pill);
    b.addEventListener('focus', function () { pill.textContent = b.textContent; pill.style.display = 'block'; });
    b.addEventListener('blur', function () { pill.style.display = 'none'; });

    // Marks the document on the first real key press so the focus ring in the style block can be
    // scoped to html.kb: the engine focuses the canvas at boot and Chrome counts that as
    // keyboard-visible, so an unscoped ring would paint for every visitor.
    addEventListener('keydown', function () { document.documentElement.classList.add('kb'); }, true);

    addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      if (document.activeElement !== cv) return;
      e.preventDefault();
      e.stopPropagation();
      b.focus();
    }, true);
    return true;
  }
  if (!build()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else {
      // Some pages build their canvas from a module that finishes well after this file runs:
      // tidemill's root loads three.js and only then has a canvas, measured at about twelve
      // seconds on the served page. One frame, and even one second, is too early. Keep asking
      // for twenty seconds, then stop - a page with no canvas has nothing to escape from.
      var tries = 0;
      var timer = setInterval(function () {
        if (build() || ++tries > 100) clearInterval(timer);
      }, 200);
    }
  }
})();
