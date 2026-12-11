/* Accessibility + safety helpers shared by every redesign.
   - "Pause motion" control for autoplaying video and looping animation (WCAG 2.2.2)
   - Starts paused when the visitor's system asks for reduced motion (WCAG 2.3.3)
   - Image fallbacks without inline event handlers (keeps the Content-Security-Policy strict)
   - Any link that opens a new tab gets rel="noopener noreferrer"
   No cookies, no storage, no network requests. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paused = false, wasPlaying = [];

  // Broken-image fallbacks (replaces inline onerror="" handlers)
  doc.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    if (img.hasAttribute('data-hide-broken')) { img.remove(); return; }
    var fb = img.getAttribute('data-fallback');
    if (fb && img.getAttribute('src') !== fb) img.setAttribute('src', fb);
  }, true);

  function safeLinks(scope) {
    (scope || doc).querySelectorAll('a[target="_blank"]').forEach(function (a) {
      var rel = (a.getAttribute('rel') || '').split(/\s+/);
      ['noopener', 'noreferrer'].forEach(function (r) { if (rel.indexOf(r) < 0) rel.push(r); });
      a.setAttribute('rel', rel.join(' ').trim());
    });
  }

  function decorativeVideos() {
    return Array.prototype.filter.call(doc.querySelectorAll('video'), function (v) {
      return !v.controls && !v.hasAttribute('data-scrub');
    });
  }

  function setPaused(p, btn) {
    paused = p;
    root.classList.toggle('motion-paused', p);
    decorativeVideos().forEach(function (v) {
      if (p) { if (!v.paused) { wasPlaying.push(v); } v.pause(); }
    });
    if (!p) {
      // Resume only what we stopped; scroll-driven or off-screen videos stay under the page's control
      wasPlaying.forEach(function (v) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); });
      wasPlaying = [];
    }
    if (doc.getAnimations) doc.getAnimations().forEach(function (a) {
      var t = a.effect && a.effect.getTiming && a.effect.getTiming();
      if (t && t.iterations === Infinity) { p ? a.pause() : a.play(); }
    });
    if (btn) {
      btn.setAttribute('aria-pressed', String(p));
      btn.querySelector('span').textContent = p ? 'Play motion' : 'Pause motion';
      btn.querySelector('i').className = p ? 'mt-play' : 'mt-pause';
    }
  }

  function init() {
    safeLinks();
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) safeLinks(n.parentNode || n); }); }); })
      .observe(doc.body, { childList: true, subtree: true });

    var vids = decorativeVideos();
    var loops = doc.getAnimations ? doc.getAnimations().some(function (a) { var t = a.effect && a.effect.getTiming && a.effect.getTiming(); return t && t.iterations === Infinity; }) : false;
    if (!vids.length && !loops) return;

    // Keep a paused video paused even if page scripts call play() later
    vids.forEach(function (v) { v.addEventListener('play', function () { if (paused) v.pause(); }); });

    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'motion-toggle';
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<i class="mt-pause" aria-hidden="true"></i><span>Pause motion</span>';
    btn.addEventListener('click', function () { setPaused(!paused, btn); });
    root.classList.add('has-motion-toggle');
    var skip = doc.querySelector('.skip-link, a.skip');
    if (skip && skip.parentNode) skip.parentNode.insertBefore(btn, skip.nextSibling);
    else doc.body.insertBefore(btn, doc.body.firstChild);
    if (reduce) setPaused(true, btn);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
