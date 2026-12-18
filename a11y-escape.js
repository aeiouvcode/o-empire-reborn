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
    var cv = document.getElementById('canvas');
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
    b.addEventListener('click', function () { cv.blur(); });
    document.body.insertBefore(b, document.body.firstChild);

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
    else requestAnimationFrame(build);
  }
})();
