const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-nav');
const languageSwitcher = document.querySelector('.language-switcher');
const menuOpenLabel = menuButton?.dataset.menuOpenLabel || 'Mở menu';
const menuCloseLabel = menuButton?.dataset.menuCloseLabel || 'Đóng menu';

const siteHeader = document.querySelector('.site-header');
const openingHero = document.querySelector('.hero');
const backToTop = document.querySelector('.back-to-top');
if (openingHero && siteHeader && backToTop) {
  const arrows = [...document.querySelectorAll('[data-gallery-next]')];
  let frame = 0, shift = 0;
  const update = () => {
    frame = 0;
    backToTop.hidden = openingHero.getBoundingClientRect().bottom > siteHeader.getBoundingClientRect().bottom;
    if (backToTop.hidden) return;
    const rect = backToTop.getBoundingClientRect();
    // Compare the preferred (unshifted) position so the link cannot oscillate.
    const left = rect.left + shift, right = rect.right + shift;
    let required = 0;
    for (const arrow of arrows) {
      const a = arrow.getBoundingClientRect(), gap = 8;
      if (rect.top < a.bottom + gap && rect.bottom > a.top - gap && left < a.right + gap && right > a.left - gap) {
        required = Math.max(required, Math.ceil(right - a.left + gap));
      }
    }
    if (required !== shift) {
      shift = required;
      backToTop.style.setProperty('--gallery-clearance', shift + 'px');
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  if (window.ResizeObserver) {
    const sizes = new ResizeObserver(schedule);
    [siteHeader, openingHero, document.body].forEach(el => sizes.observe(el));
  }
  update();
}

const compactNav = window.matchMedia('(max-width: 1100px)');
function setMenu(open) {
  if (!menu || !menuButton) return;
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? menuCloseLabel : menuOpenLabel);
  if (open && languageSwitcher) languageSwitcher.open = false;
}
menuButton?.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
const closeOutsideMenu = e => {
  if (menu?.classList.contains('open') && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false);
};
document.addEventListener('focusin', closeOutsideMenu);
document.addEventListener('click', e => {
  closeOutsideMenu(e);
  if (languageSwitcher?.open && !languageSwitcher.contains(e.target)) languageSwitcher.open = false;
});
compactNav.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (languageSwitcher?.open) {
    languageSwitcher.open = false;
    languageSwitcher.querySelector('summary')?.focus();
  } else if (menu?.classList.contains('open')) {
    setMenu(false);
    menuButton?.focus();
  }
});

const readingSections = [...document.querySelectorAll('main > section')];
const languageLinks = [...(languageSwitcher?.querySelectorAll('a[lang]') || [])];
const syncLanguageLinks = () => {
  const guide = (siteHeader?.getBoundingClientRect().bottom || 0) + Math.min(110, innerHeight * 0.15);
  let id = '';
  for (const section of readingSections) {
    if (section.getBoundingClientRect().top > guide) break;
    id = section.id;
  }
  languageLinks.forEach(link => { link.hash = id; });
};
languageSwitcher?.addEventListener('toggle', () => {
  if (languageSwitcher.open) { setMenu(false); syncLanguageLinks(); }
});
languageLinks.forEach(link => {
  link.addEventListener('focus', syncLanguageLinks);
  link.addEventListener('contextmenu', syncLanguageLinks);
  link.addEventListener('click', event => {
    syncLanguageLinks();
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.getAttribute('aria-current') === 'page') {
      event.preventDefault();
      languageSwitcher.open = false;
      languageSwitcher.querySelector('summary')?.focus();
      return;
    }
    // Never serialize or store contact details. Cancelling keeps all fields in place.
    const dirty = [...(quoteForm?.querySelectorAll('input, textarea') || [])].some(field => field.value !== field.defaultValue);
    if (dirty && !window.confirm(languageSwitcher.dataset.draftWarning)) event.preventDefault();
  });
});

document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const track = gallery.querySelector('.gallery-track');
  const cards = [...track.querySelectorAll('.gallery-card')];
  const previous = gallery.querySelector('[data-gallery-prev]');
  const next = gallery.querySelector('[data-gallery-next]');
  let activeIndex = 0;
  let scrollFrame = 0;
  let targetLeft = null;
  const visibleCount = () => window.matchMedia('(max-width: 560px)').matches ? 1 : 2;
  const maxStart = () => Math.max(0, cards.length - visibleCount());

  const render = () => {
    previous.disabled = activeIndex <= 0;
    next.disabled = activeIndex >= maxStart();
  };

  const indexFromScroll = () => Math.min(maxStart(), cards.reduce((closest, card, index) =>
      Math.abs(card.offsetLeft - track.scrollLeft) < Math.abs(cards[closest].offsetLeft - track.scrollLeft) ? index : closest, 0));

  const moveTo = (index) => {
    activeIndex = Math.max(0, Math.min(maxStart(), index));
    targetLeft = cards[activeIndex].offsetLeft;
    track.scrollTo({
      left: targetLeft,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    render();
  };

  previous.addEventListener('click', () => moveTo(activeIndex - visibleCount()));
  next.addEventListener('click', () => moveTo(activeIndex + visibleCount()));
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    moveTo(activeIndex + (event.key === 'ArrowRight' ? visibleCount() : -visibleCount()));
  });
  track.addEventListener('pointerdown', () => { targetLeft = null; });
  track.addEventListener('wheel', () => { targetLeft = null; }, { passive: true });
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      if (targetLeft !== null && Math.abs(track.scrollLeft - targetLeft) > 2) return;
      targetLeft = null;
      activeIndex = indexFromScroll();
      render();
    });
  }, { passive: true });
  track.addEventListener('scrollend', () => {
    targetLeft = null;
    activeIndex = indexFromScroll();
    render();
  });
  window.addEventListener('resize', () => moveTo(activeIndex));
  render();
});

// Only reset disclosure defaults when crossing the phone breakpoint.
// Keyboard opening and browser-toolbar resizing must not discard the user's choice.
const phoneLayout = window.matchMedia('(max-width: 560px)');
const mobileDisclosures = [...document.querySelectorAll('[data-mobile-disclosure]')];
const setDisclosureDefaults = () => {
  mobileDisclosures.forEach((details) => { details.open = !phoneLayout.matches; });
};
setDisclosureDefaults();
phoneLayout.addEventListener('change', setDisclosureDefaults);

const quoteForm = document.querySelector('#quote-form');
const formStatus = quoteForm?.querySelector('#form-status');
const clearFormStatus = () => {
  if (formStatus) {
    formStatus.textContent = '';
    delete formStatus.dataset.state;
  }
};

const fieldError = (field) => document.getElementById(field.getAttribute('aria-describedby'));
const clearFieldError = (field) => {
  if (!field.matches('input, textarea')) return;
  field.removeAttribute('aria-invalid');
  const error = fieldError(field);
  if (error) { error.textContent = ''; error.hidden = true; }
};
const validateField = (field) => {
  const blankText = field.required && (field.name === 'name' || field.name === 'message') && !field.value.trim();
  const valid = !blankText && field.checkValidity();
  const error = fieldError(field);
  if (valid) {
    clearFieldError(field);
  } else {
    field.setAttribute('aria-invalid', 'true');
    if (error) {
      error.textContent = (blankText || field.validity.valueMissing) ? field.dataset.requiredMessage : (field.dataset.invalidMessage || field.validationMessage);
      error.hidden = false;
    }
  }
  return valid;
};
['input', 'change'].forEach((type) => quoteForm?.addEventListener(type, (event) => {
  clearFormStatus();
  clearFieldError(event.target);
}));
// Validate on submission so blur messages cannot move a pointer's click target.
quoteForm?.querySelector('.form-submit')?.addEventListener('click', () => {
  clearFormStatus();
  const fields = [...quoteForm.querySelectorAll('input, textarea')];
  const invalidField = fields.filter((field) => !validateField(field))[0];
  if (invalidField) {
    const disclosure = invalidField.closest('details');
    if (disclosure) disclosure.open = true;
    if (formStatus) {
      formStatus.dataset.state = 'error';
      formStatus.textContent = quoteForm.dataset.invalidMessage;
    }
    invalidField.focus();
    invalidField.scrollIntoView({ block: 'center' });
    return;
  }
  if (formStatus) {
    formStatus.textContent = quoteForm.dataset.previewMessage || 'Biểu mẫu hợp lệ nhưng đang ở chế độ xem trước. Dữ liệu chưa được gửi hoặc lưu.';
  }
});
