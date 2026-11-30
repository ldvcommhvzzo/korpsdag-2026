(() => {
  const envelope = document.querySelector('#envelope');
  const invitation = document.querySelector('#uitnodiging');
  const heading = document.querySelector('#invitation-title');
  const programmeSection = document.querySelector('#programma');
  const openButtons = envelope.querySelectorAll('[data-open]');
  const skip = envelope.querySelector('.skip-opening');
  const shareSection = document.querySelector('.share-section');
  const share = document.querySelector('[data-action="share"]');
  const status = document.querySelector('.action-status');
  const close = document.querySelector('[data-close]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let fallback;
  const programme = [...document.querySelectorAll('.program-day')];
  const programmeReveal = 'IntersectionObserver' in window && new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('programme-reveal');
      observer.unobserve(entry.target);
    }
  }, { threshold: .16 });

  function openComplete(focusTarget = heading) {
    if (document.body.dataset.stage === 'open') return;
    clearTimeout(fallback);
    document.body.dataset.stage = 'open';
    envelope.hidden = true;
    invitation.inert = false;
    if (focusTarget === heading) window.scrollTo(0, 0);
    else focusTarget.scrollIntoView();
    focusTarget.focus({ preventScroll: true });
    if (programmeReveal && !motion.matches) programme.forEach((day) => programmeReveal.observe(day));
  }

  function open(animate, keyboard = false) {
    const stage = document.body.dataset.stage;
    if (stage !== 'closed' && (stage !== 'opening' || animate)) return;
    if (!animate || motion.matches) {
      openComplete();
      return;
    }

    document.body.dataset.stage = 'opening';
    if (keyboard) skip.focus({ preventScroll: true });
    openButtons.forEach((button) => { button.disabled = true; });
    fallback = setTimeout(openComplete, 6300);
  }

  function shut(restoreFocus) {
    status.replaceChildren();
    document.body.dataset.stage = 'closed';
    if (programmeReveal) programmeReveal.disconnect();
    programme.forEach((day) => day.classList.remove('programme-reveal'));
    openButtons.forEach((button) => { button.disabled = false; });
    envelope.hidden = false;
    invitation.inert = true;
    window.scrollTo(0, 0);
    if (restoreFocus) openButtons[0].focus({ preventScroll: true });
  }

  function invitationUrl() {
    const canonical = document.querySelector('link[rel="canonical"]');
    const url = new URL(canonical?.href ?? location.href);
    url.hash = '';
    return url.href;
  }

  function showCopyFallback(url) {
    const field = document.createElement('input');
    field.type = 'url';
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', 'Uitnodigingslink om handmatig te kopiëren');
    status.replaceChildren('Kopieer de geselecteerde link.', field);
    field.focus();
    field.select();
  }

  document.querySelector('[data-action="copy"]').addEventListener('click', async () => {
    const url = invitationUrl();
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'De uitnodigingslink is gekopieerd.';
    } catch {
      showCopyFallback(url);
    }
  });

  if (typeof navigator.share === 'function') {
    share.closest('li').hidden = false;
    share.addEventListener('click', async () => {
      try {
        await navigator.share({ title: document.title, url: invitationUrl() });
      } catch (error) {
        if (error.name !== 'AbortError') {
          status.textContent = 'Delen is niet gelukt. U kunt de uitnodigingslink kopiëren.';
        }
      }
    });
  }

  document.querySelector('[data-action="print"]').addEventListener('click', () => window.print());
  close.addEventListener('click', () => shut(true));
  openButtons.forEach((button) => button.addEventListener('click', (event) => open(true, event.detail === 0)));
  skip.addEventListener('click', (event) => {
    event.preventDefault();
    open(false);
  });
  envelope.addEventListener('animationend', (event) => {
    if (event.target === envelope && event.animationName === 'cinema-out') openComplete();
  });
  motion.addEventListener('change', (event) => {
    if (event.matches && document.body.dataset.stage === 'opening') openComplete();
  });
  function openFromHash() {
    if (location.hash === '#programma') openComplete(programmeSection);
    else if (location.hash === '#uitnodiging') openComplete();
    else return false;
    return true;
  }

  window.addEventListener('hashchange', openFromHash);
  shareSection.hidden = false;
  close.closest('.return-row').hidden = false;
  if (!openFromHash()) shut(false);
})();
