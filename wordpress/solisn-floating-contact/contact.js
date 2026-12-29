(() => {
  const icons = '#masthead a.ast-email, a.solisn-floating-email';
  function openInquiry(doc) {
    const overlay = doc.getElementById('solisn-inquiry-overlay');
    if (!overlay || !overlay.dataset.ready) return false;
    const buttons = [...doc.querySelectorAll('a.solisn-home-inquiry-cta')];
    const trigger = buttons.find(a => a.textContent.trim().toLowerCase() === 'request a quote') || buttons[0];
    if (!trigger) return false;
    const preventNavigation = e => { if (e.target.closest('a') === trigger) e.preventDefault(); };
    doc.addEventListener('click', preventNavigation, true);
    trigger.click();
    doc.removeEventListener('click', preventNavigation, true);
    return !overlay.hidden;
  }
  let dialog;
  function loadInquiry() {
    if (dialog) return dialog.showModal();
    dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label','Solisn inquiry');
    dialog.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;border:0;padding:0;margin:0;background:transparent';
    const frame = document.createElement('iframe');
    frame.title = 'Solisn inquiry form';
    frame.style.cssText='display:block;width:100%;height:100%;border:0;visibility:hidden';
    const loading = document.createElement('button');
    loading.type='button';
    loading.textContent='Loading inquiry form… ×';
    loading.style.cssText='position:absolute;top:45%;left:50%;transform:translateX(-50%)';
    loading.onclick=()=>dialog.close();
    dialog.append(loading,frame);
    dialog.onclose=()=>{dialog.remove();dialog=null;};
    frame.onload=()=>{
      if (!frame.isConnected) return;
      const doc=frame.contentDocument;
      if (!doc || !openInquiry(doc)) {
        loading.textContent='Open contact form →';
        loading.onclick=()=>location.assign('/contact/#fffe8a25');
        return;
      }
      const overlay=doc.getElementById('solisn-inquiry-overlay');
      const style=doc.createElement('style');
      style.textContent='html,body{background:transparent!important;margin:0!important}body>*:not(#solisn-inquiry-overlay){display:none!important}';
      doc.head.append(style);
      loading.remove();
      frame.style.visibility='visible';
      overlay.querySelector('.sim-close')?.focus();
      new MutationObserver(()=>{if(overlay.hidden && frame.isConnected) dialog.close();}).observe(overlay,{attributes:true,attributeFilter:['hidden']});
    };
    frame.src='/';
    document.body.append(dialog);
    dialog.showModal();
  }
  document.querySelectorAll(icons).forEach(a=>a.setAttribute('aria-haspopup','dialog'));
  document.addEventListener('click',e=>{
    const icon=e.target.closest(icons);
    if (!icon) return;
    e.preventDefault();
    icon.focus();
    if (!openInquiry(document)) loadInquiry();
  },true);
})();

(() => {
  const stack = document.querySelector('.solisn-floating-stack');
  if (!stack) return;

  const obstacles = '#ast-scroll-top, .joinchat, .wa__btn_popup, .cky-consent-container, #cmplz-cookiebanner-container .cmplz-cookiebanner, form button[type="submit"], form input[type="submit"]';
  let frame;
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = stack.getBoundingClientRect();
      const base = parseFloat(getComputedStyle(stack).getPropertyValue('--solisn-stack-base')) || 18;
      const boxes = [...document.querySelectorAll(obstacles)].filter(el => {
        if (el.closest('dialog:not([open])')) return false;
        const css = getComputedStyle(el);
        return css.visibility !== 'hidden' && css.opacity !== '0' && css.display !== 'none';
      }).map(el => el.getBoundingClientRect()).filter(b =>
        b.width && b.height && b.left < r.right && b.right > r.left && b.top < innerHeight && b.bottom > 0
      ).sort((a, b) => b.top - a.top);
      let bottom = base;
      for (const box of boxes) {
        if (box.top - 10 < innerHeight - bottom && box.bottom + 10 > innerHeight - bottom - r.height) {
          bottom = innerHeight - box.top + 10;
        }
      }
      stack.style.setProperty('--solisn-stack-lift', Math.max(0, Math.min(bottom, innerHeight - r.height - 8)) + 'px');
    });
  }
  addEventListener('resize', schedule, {passive: true});
  addEventListener('scroll', schedule, {passive: true});
  setInterval(() => { if (!document.hidden) schedule(); }, 750);
  schedule();
})();

(() => {
  function addCopyButtons() {
    const contact = document.querySelector('#solisn-inquiry-overlay .sim-contact');
    if (!contact) return;
    contact.querySelectorAll('a[href^="mailto:"], a[href^="https://wa.me/"]').forEach(link => {
      if (link.parentElement.classList.contains('sim-copy-pair')) return;
      const email = link.protocol === 'mailto:';
      const value = email ? link.getAttribute('href').slice(7).split('?')[0] : '+' + new URL(link.href).pathname.replace(/\D/g, '');
      const pair = document.createElement('span');
      pair.className = 'sim-copy-pair';
      pair.style.cssText = 'display:inline-flex;align-items:stretch;max-width:100%;min-width:0';
      link.before(pair);
      pair.append(link);
      link.style.borderTopRightRadius = link.style.borderBottomRightRadius = '0';
      link.style.minWidth = '0';
      const button = document.createElement('button');
      button.type = 'button';
      const label = email ? 'Copy email address' : 'Copy WhatsApp number';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.style.cssText = 'display:grid;place-items:center;flex:0 0 32px;width:32px;padding:0;margin:0;border:1px solid #e0e6e9;border-left:0;border-radius:0 7px 7px 0;background:'+(email?'#f7f9fa;color:#203442':'#edf8f1;color:#17683d')+';cursor:pointer';
      const copyIcon = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
      button.innerHTML = copyIcon;
      const status = document.createElement('span');
      status.setAttribute('role','status');
      status.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
      let timer;
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(value);
          button.textContent = '✓';
          button.title = 'Copied!';
          status.textContent = 'Copied!';
        } catch {
          button.textContent = '!';
          button.title = 'Copy failed';
          status.textContent = 'Copy failed';
        }
        clearTimeout(timer);
        timer = setTimeout(() => {button.innerHTML = copyIcon;button.title = label;status.textContent = '';}, 2000);
      });
      pair.append(button,status);
    });
  }
  addCopyButtons();
  new MutationObserver(addCopyButtons).observe(document.body,{childList:true,subtree:true});
})();
