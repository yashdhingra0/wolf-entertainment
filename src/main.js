// DGR MARKETING & MEDIA AGENCY — Kinetic Animations, Deal Engine & Email Routing

const OFFICIAL_EMAIL = 'collabs.yash@gmail.com';
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Sticky Header State
const header = document.querySelector('[data-header]');
const updateHeaderState = () => {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
};
window.addEventListener('scroll', updateHeaderState, { passive: true });
updateHeaderState();

// 2. Scroll-Reveal Fallback (when CSS view() timeline is unsupported)
const supportsViewTimeline =
  window.CSS?.supports?.('(animation-timeline: view()) and (animation-range: entry)');

if (!supportsViewTimeline && !prefersReducedMotion && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js-scroll-fallback');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll('.scroll-reveal').forEach((el) => observer.observe(el));
}

// 3. Interactive 3D Tilt & Spotlight Tracking on Deal Engine & Cards
if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
  const tiltCard = document.querySelector('[data-tilt-card]');
  if (tiltCard) {
    tiltCard.addEventListener('pointermove', (e) => {
      const rect = tiltCard.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * 9;
      const rotateX = (0.5 - py) * 9;
      tiltCard.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      tiltCard.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      tiltCard.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    });
    tiltCard.addEventListener('pointerleave', () => {
      tiltCard.style.transform = '';
    });
  }

  document.querySelectorAll('.spotlight-card, .spotlight-card-dark').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    });
  });

  // Subtle magnetic button attraction
  document.querySelectorAll('.magnetic-btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.12;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
      btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

// 4. Live Deal Engine Pipeline Step Cycling (with clean pause on hover/focus)
const pipelineSteps = Array.from(document.querySelectorAll('[data-pipeline-step]'));
if (pipelineSteps.length > 0 && !prefersReducedMotion) {
  let activeStep = 0;
  let paused = false;
  const deck = document.querySelector('.deal-deck');

  deck?.addEventListener('mouseenter', () => { paused = true; });
  deck?.addEventListener('mouseleave', () => { paused = false; });

  pipelineSteps.forEach((step, idx) => {
    step.addEventListener('mouseenter', () => {
      activeStep = idx;
      pipelineSteps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    });
  });

  setInterval(() => {
    if (paused) return;
    activeStep = (activeStep + 1) % pipelineSteps.length;
    pipelineSteps.forEach((s, i) => s.classList.toggle('is-active', i === activeStep));
  }, 2400);
}

// 5. Smooth Counter Roll-Up on Hero Metrics
if (!prefersReducedMotion) {
  document.querySelectorAll('[data-count-target]').forEach((el) => {
    const target = Number(el.dataset.countTarget);
    const suffix = el.dataset.countSuffix || '';
    const duration = 900;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.max(1, Math.round(target * eased));
      el.textContent = `${current}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

// 6. Accessible Marquee Pause/Play (WCAG 2.2.2)
const marqueeToggle = document.querySelector('[data-marquee-toggle]');
const marqueeTrack = document.querySelector('[data-marquee-track]');
const marqueeToggleText = document.querySelector('[data-marquee-toggle-text]');

if (marqueeToggle && marqueeTrack && marqueeToggleText) {
  marqueeToggle.addEventListener('click', () => {
    const isPaused = marqueeTrack.classList.toggle('is-paused');
    marqueeToggleText.textContent = isPaused ? 'Play' : 'Pause';
    marqueeToggle.setAttribute(
      'aria-label',
      isPaused ? 'Play scrolling capabilities' : 'Pause scrolling capabilities'
    );
  });
}

// 7. Rate Lift & Revenue Estimator (Defaulted at 3M monthly views)
const viewsInput = document.getElementById('calc-views');
const dealsInput = document.getElementById('calc-deals');
const viewsOut = document.getElementById('calc-views-out');
const dealsOut = document.getElementById('calc-deals-out');
const baselineEl = document.getElementById('calc-baseline');
const managedEl = document.getElementById('calc-managed');
const upliftEl = document.getElementById('calc-uplift');
const hoursEl = document.getElementById('calc-hours');
const nicheRadios = document.querySelectorAll('input[name="calc-niche"]');

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function formatCompactViews(k) {
  if (k >= 1000) {
    const m = k / 1000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `${k}K`;
}

function updateRateCalculator() {
  if (!viewsInput || !dealsInput) return;
  const viewsK = Number(viewsInput.value);
  const dealsPerMonth = Number(dealsInput.value);
  const checkedNiche = document.querySelector('input[name="calc-niche"]:checked');
  const nicheMultiplier = checkedNiche ? Number(checkedNiche.value) : 1.0;

  viewsOut.textContent = formatCompactViews(viewsK);
  dealsOut.textContent = `${dealsPerMonth} ${dealsPerMonth === 1 ? 'deal' : 'deals'}`;

  const selfRatePerDeal = Math.round(viewsK * 1.8 * nicheMultiplier);
  const annualBaseline = selfRatePerDeal * dealsPerMonth * 12;
  const annualManaged = Math.round(annualBaseline * 3.0);
  const uplift = annualManaged - annualBaseline;
  const hoursSaved = Math.round(dealsPerMonth * 8.5 * 12);

  baselineEl.textContent = `${currencyFormatter.format(annualBaseline)} / yr`;
  managedEl.textContent = `${currencyFormatter.format(annualManaged)} / yr`;
  upliftEl.textContent = `+${currencyFormatter.format(uplift)} / yr`;
  hoursEl.textContent = `~${hoursSaved} hrs / yr`;
}

viewsInput?.addEventListener('input', updateRateCalculator);
dealsInput?.addEventListener('input', updateRateCalculator);
nicheRadios.forEach((radio) => radio.addEventListener('change', updateRateCalculator));
updateRateCalculator();

// 8. Roster Case-Study Vertical Filter
const filterChips = document.querySelectorAll('[data-filter]');
const caseCards = document.querySelectorAll('.case-card');

filterChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const selected = chip.dataset.filter;
    filterChips.forEach((c) => {
      const active = c === chip;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', String(active));
    });
    caseCards.forEach((card) => {
      const match = selected === 'all' || card.dataset.category === selected;
      card.hidden = !match;
    });
  });
});

// 9. Native <dialog> Modals with Top-Layer Exit Fallback & Safari closedby="any" Fallback
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
  if (!dialog?.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 450)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) closeTopLayer(dialog);
    });
  }
}

document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer(dialog);
  });
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
    if (dialog.id === 'mobile-nav-drawer') {
      document.querySelector('[data-mobile-menu-btn]')?.setAttribute('aria-expanded', 'false');
    }
  });
});

// Modal Openers
const modalMap = {
  creator: document.getElementById('dialog-creator'),
  brand: document.getElementById('dialog-brand'),
};

document.querySelectorAll('[data-open-modal]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const parentId = btn.dataset.closeParent;
    if (parentId) {
      await closeTopLayer(document.getElementById(parentId));
    }
    if (btn.hasAttribute('data-drawer-close-first')) {
      await closeTopLayer(document.getElementById('mobile-nav-drawer'));
    }
    const dialog = modalMap[btn.dataset.openModal];
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  });
});

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.closeDialog);
    closeTopLayer(target);
  });
});

// Mobile Drawer Toggle
const mobileMenuBtn = document.querySelector('[data-mobile-menu-btn]');
const mobileDrawer = document.getElementById('mobile-nav-drawer');

mobileMenuBtn?.addEventListener('click', () => {
  if (!mobileDrawer) return;
  mobileDrawer.showModal();
  mobileMenuBtn.setAttribute('aria-expanded', 'true');
});

document.querySelectorAll('[data-drawer-link]').forEach((link) => {
  link.addEventListener('click', () => {
    closeTopLayer(mobileDrawer);
  });
});

// 10. Case Study Brief Modal Data
const CASE_STUDIES = {
  'case-atelier': {
    tag: 'CREATOR STUDIO & IPS · 3M+ REACH',
    title: 'Creator-Led Brand Series',
    summary:
      'Represented a 3M+ monthly-view creator—upgrading one-off brand pitches into multi-month retainers with paid media rights and zero inbox friction.',
    stats: [
      { label: 'Monthly Reach', value: '3M+ Views' },
      { label: 'Deal Structure', value: 'Retainer + Rights' },
      { label: 'Admin Saved', value: '100% Handled' },
      { label: 'Payout Terms', value: 'Protected' },
    ],
  },
  'case-hardware': {
    tag: 'TECH & D2C · 3M+ REACH',
    title: 'Product Launch & Paid Ads',
    summary:
      'Executed coordinated short-form creator launches and performance-ready ad assets with separated usage fees and <24h agency turnaround.',
    stats: [
      { label: 'Monthly Reach', value: '3M+ Views' },
      { label: 'Campaign Type', value: 'Performance + UGC' },
      { label: 'Turnaround', value: '<24 Hours' },
      { label: 'Usage Licensing', value: '60-Day Paid' },
    ],
  },
  'case-hospitality': {
    tag: 'LIFESTYLE & MEDIA · 3M+ REACH',
    title: 'Full-Stack Inbox & Sponsorships',
    summary:
      'Assumed full inbox stewardship, outbound brand pitching, and contract closing so the creator focuses 100% on video production.',
    stats: [
      { label: 'Monthly Reach', value: '3M+ Views' },
      { label: 'Inbox Management', value: 'Zero Burden' },
      { label: 'Outbound Desk', value: 'Active Pitching' },
      { label: 'Creator Focus', value: '100% Content' },
    ],
  },
};

const caseDialog = document.getElementById('dialog-case');
const caseTag = document.getElementById('case-modal-tag');
const caseTitle = document.getElementById('dialog-case-title');
const caseSummary = document.getElementById('case-modal-summary');
const caseStats = document.getElementById('case-modal-stats');

document.querySelectorAll('[data-open-case]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const data = CASE_STUDIES[btn.dataset.openCase];
    if (!data || !caseDialog) return;
    caseTag.textContent = data.tag;
    caseTitle.textContent = data.title;
    caseSummary.textContent = data.summary;
    caseStats.innerHTML = '';
    for (const stat of data.stats) {
      const wrapper = document.createElement('div');
      wrapper.className = 'case-modal-stat-item';
      const dt = document.createElement('dt');
      dt.textContent = stat.label;
      const dd = document.createElement('dd');
      dd.textContent = stat.value;
      wrapper.append(dt, dd);
      caseStats.appendChild(wrapper);
    }
    caseDialog.showModal();
  });
});

// 11. Accessible Form Validation & Direct Email Delivery to collabs.yash@gmail.com
function buildMailtoFallback(subject, payload) {
  const lines = Object.entries(payload)
    .filter(([k]) => !k.startsWith('_'))
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
  return `mailto:${OFFICIAL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines)}`;
}

function wireEmailForm(formId, subjectLabel, submitDefaultLabel) {
  const form = document.getElementById(formId);
  if (!form) return;

  const statusBox = form.querySelector('[data-form-status]');
  const fields = Array.from(form.querySelectorAll('input, textarea, select'));

  function getErrorSpan(field) {
    return document.getElementById(`${field.id}-err`);
  }

  function validateField(field) {
    const errSpan = getErrorSpan(field);
    if (!field.willValidate) return true;
    const valid = field.checkValidity();
    field.setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (errSpan) {
      errSpan.textContent = valid ? '' : field.validationMessage;
    }
    return valid;
  }

  fields.forEach((field) => {
    let touched = false;
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        validateField(field);
      }
      touched = true;
    });
    field.addEventListener('blur', () => {
      if (touched || field.value.trim() !== '') {
        validateField(field);
      }
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    let firstInvalid = null;

    for (const field of fields) {
      const ok = validateField(field);
      if (!ok && !firstInvalid) {
        firstInvalid = field;
      }
    }

    if (firstInvalid) {
      if (statusBox) {
        statusBox.dataset.state = 'error';
        statusBox.textContent = 'Please complete the highlighted required fields.';
      }
      firstInvalid.focus();
      return;
    }

    const formData = new FormData(form);
    const payload = {
      _subject: `DGR Agency Enquiry — ${subjectLabel}`,
    };
    for (const [key, value] of formData.entries()) {
      const trimmed = String(value).trim();
      if (trimmed !== '') {
        payload[key] = trimmed;
      }
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    try {
      const apiRes = await fetch('/api/enquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const apiData = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok || !apiData.ok) {
        throw new Error(apiData.error || 'Enquiry request failed');
      }

      if (statusBox) {
        statusBox.dataset.state = 'success';
        statusBox.innerHTML = '';
        if (apiData.emailed) {
          statusBox.textContent = `Sent directly to ${OFFICIAL_EMAIL}. Yash Dhingra's desk will reply within 24 hours.`;
        } else {
          const mailtoHref = buildMailtoFallback(payload._subject, payload);
          const msg = document.createTextNode(
            `Enquiry saved locally. Add RESEND_API_KEY in .env to deliver automatically to ${OFFICIAL_EMAIL} — or `
          );
          const link = document.createElement('a');
          link.href = mailtoHref;
          link.textContent = `send via Email App now`;
          statusBox.append(msg, link, document.createTextNode('.'));
        }
      }

      form.reset();
      fields.forEach((f) => {
        f.removeAttribute('aria-invalid');
        const errSpan = getErrorSpan(f);
        if (errSpan) errSpan.textContent = '';
      });
    } catch {
      const mailtoHref = buildMailtoFallback(payload._subject, payload);
      if (statusBox) {
        statusBox.dataset.state = 'error';
        statusBox.innerHTML = '';
        const msg = document.createTextNode('Could not submit automatically right now. ');
        const link = document.createElement('a');
        link.href = mailtoHref;
        link.textContent = `Click here to send directly to ${OFFICIAL_EMAIL}`;
        statusBox.append(msg, link);
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitDefaultLabel;
      }
    }
  });
}

wireEmailForm('form-creator', 'Creator Representation', 'Submit Profile');
wireEmailForm('form-brand', 'Brand Campaign', 'Send Brief');
wireEmailForm('form-inline', 'Direct Website Enquiry', 'Send to DGR Desk');

// Footer Year
const yearEl = document.getElementById('footer-year');
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}
