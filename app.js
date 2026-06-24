/* ============================================================
   RESERVITY — app.js
   Navbar scroll · Mobile menu · Scroll animations ·
   Counter animation · Smooth scroll
============================================================ */

'use strict';

// ===== RUNTIME FLAGS =====
const isTouchLike = window.matchMedia('(hover: none), (pointer: coarse)').matches;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== EMAILJS: lazy load so initial page interaction is not blocked =====
const EMAILJS_PUBLIC_KEY = 'Ox1385w8HxT8_dREb';
const EMAILJS_SDK_URL = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';

let emailJsLoaderPromise = null;
let emailJsInitialized = false;

const loadEmailJsSdk = () => {
  if (window.emailjs) {
    return Promise.resolve(window.emailjs);
  }

  if (emailJsLoaderPromise) {
    return emailJsLoaderPromise;
  }

  emailJsLoaderPromise = new Promise((resolve, reject) => {
    const sdkScript = document.createElement('script');
    sdkScript.src = EMAILJS_SDK_URL;
    sdkScript.async = true;
    sdkScript.setAttribute('data-emailjs-sdk', 'true');
    sdkScript.onload = () => {
      if (window.emailjs) {
        resolve(window.emailjs);
        return;
      }

      reject(new Error('No se pudo inicializar EmailJS.'));
    };
    sdkScript.onerror = () => reject(new Error('No se pudo cargar EmailJS.'));
    document.head.appendChild(sdkScript);
  }).catch((error) => {
    emailJsLoaderPromise = null;
    throw error;
  });

  return emailJsLoaderPromise;
};

const ensureEmailJsReady = async () => {
  const sdk = await loadEmailJsSdk();
  if (!emailJsInitialized) {
    sdk.init({ publicKey: EMAILJS_PUBLIC_KEY });
    emailJsInitialized = true;
  }
  return sdk;
};

// ===== HELPERS =====
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ===== LANDING I18N (auto by locale, no language button) =====
const LANDING_LANG_KEY = 'reservity_landing_lang';
const SUPPORTED_LANGS = new Set(['es', 'en']);

const UI_TEXT = {
  es: {
    login: 'Iniciar sesion',
    register: 'Registrarse',
    searching: 'Buscando...',
    noResults: 'Sin resultados',
    redirecting: 'Redirigiendo...',
    selectBusiness: 'Selecciona un negocio para continuar.',
    preparingOauth: 'Preparando enlace seguro de permisos...',
    sendInfo: 'Enviar informacion',
    sending: 'Enviando...',
    sentInfo: 'Informacion enviada',
    sendError: 'Error, intenta de nuevo',
    regSuccess: 'Tu registro fue enviado. Continua con la conexion de Facebook para activar el bot.',
    oauthStep2: 'Paso 2 · Conectar Facebook',
    oauthContinue: 'Ir a permisos de Facebook',
    oauthBack: 'Revisar datos',
    oauthDone: 'Conexion completada. Redirigiendo a Reservity...',
    oauthProcessDone: 'Proceso completado correctamente',
    oauthNotice: 'Proceso completado. Un asesor de Reservity se comunicara a la brevedad para finalizar la activacion de tu bot.',
  },
  en: {
    login: 'Log in',
    register: 'Sign up',
    searching: 'Searching...',
    noResults: 'No results',
    redirecting: 'Redirecting...',
    selectBusiness: 'Select a business to continue.',
    preparingOauth: 'Preparing secure permissions link...',
    sendInfo: 'Send information',
    sending: 'Sending...',
    sentInfo: 'Information sent',
    sendError: 'Error, please try again',
    regSuccess: 'Your registration was sent. Continue with Facebook connection to activate your bot.',
    oauthStep2: 'Step 2 · Connect Facebook',
    oauthContinue: 'Go to Facebook permissions',
    oauthBack: 'Review details',
    oauthDone: 'Connection completed. Redirecting to Reservity...',
    oauthProcessDone: 'Process completed successfully',
    oauthNotice: 'Process completed. A Reservity specialist will contact you shortly to complete your bot activation.',
  },
};

const EN_REPLACEMENTS = {
  'Caracteristicas': 'Features',
  'Integraciones': 'Integrations',
  'Como funciona': 'How it works',
  'Precios': 'Pricing',
  'Iniciar sesion': 'Log in',
  'Registrarse': 'Sign up',
  'Conexion Meta completada': 'Meta connection completed',
  'IA + Reservas · Todo en uno': 'AI + Reservations · All in one',
  'Gestiona reservas,': 'Manage reservations,',
  'automatiza la atencion': 'automate customer service',
  'Reservity conecta tu negocio con tus clientes por': 'Reservity connects your business with customers through',
  'y tu web — con un asistente IA que trabaja': 'and your website — with an AI assistant that works',
  'y confirma reservas sin intervencion humana.': 'and confirms reservations without human intervention.',
  'Empezar gratis': 'Start free',
  'Ver demo': 'Watch demo',
  '500+ negocios': '500+ businesses',
  'confian en Reservity': 'trust Reservity',
  'Todo lo que necesitas en un solo lugar': 'Everything you need in one place',
  'Conecta todos tus canales': 'Connect all your channels',
  'En marcha en minutos': 'Up and running in minutes',
  'Planes para cada tamano de negocio': 'Plans for every business size',
  'Comenzar gratis': 'Start free',
  'Hablar con ventas': 'Talk to sales',
  'Recursos': 'Resources',
  'Empresa': 'Company',
  'Legal': 'Legal',
  'Todos los derechos reservados.': 'All rights reserved.',
  'Hecho con ♥ para negocios que cuidan a sus clientes': 'Built with ♥ for businesses that care about their customers',
  'Crea tu cuenta en': 'Create your account in',
  'Completa tus datos y te ayudamos a empezar en minutos.': 'Fill in your details and we will help you get started in minutes.',
  'Informacion de contacto': 'Contact information',
  'Nombre completo': 'Full name',
  'Correo electronico': 'Email address',
  'Telefono / WhatsApp': 'Phone / WhatsApp',
  'Pais': 'Country',
  'Informacion de tu empresa': 'Company information',
  'Nombre de la empresa': 'Company name',
  'Numero de locales': 'Number of locations',
  'Selecciona': 'Select',
  'Giro de tu negocio': 'Business type',
  'Clientes aproximados por mes': 'Estimated customers per month',
  'Plan de interes': 'Plan of interest',
  'Enviar informacion': 'Send information',
  'Paso 2 · Conectar Facebook': 'Step 2 · Connect Facebook',
  'Ir a permisos de Facebook': 'Go to Facebook permissions',
  'Revisar datos': 'Review details',
  'Inicia sesion en': 'Log in to',
  'Selecciona tu negocio para ingresar a tu CRM.': 'Select your business to access your CRM.',
  'Escribe para buscar tu negocio': 'Type to find your business',
  'No encontramos coincidencias.': 'No matches found.',
  'Entrar al CRM': 'Enter CRM'
};

function normalizeForI18n(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectLandingLang() {
  const params = new URLSearchParams(window.location.search);
  const langParam = (params.get('lang') || '').toLowerCase().trim();
  if (SUPPORTED_LANGS.has(langParam)) {
    localStorage.setItem(LANDING_LANG_KEY, langParam);
    return langParam;
  }

  const stored = (localStorage.getItem(LANDING_LANG_KEY) || '').toLowerCase().trim();
  if (SUPPORTED_LANGS.has(stored)) return stored;

  const browserLangs = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language || '',
    navigator.userLanguage || '',
  ]
    .map((l) => String(l).toLowerCase())
    .filter(Boolean);

  const isSpanish = browserLangs.some((l) => l.startsWith('es'));
  const next = isSpanish ? 'es' : 'en';
  localStorage.setItem(LANDING_LANG_KEY, next);
  return next;
}

const LANDING_LANG = detectLandingLang();
const t = (key) => (UI_TEXT[LANDING_LANG] && UI_TEXT[LANDING_LANG][key]) || (UI_TEXT.es && UI_TEXT.es[key]) || key;

function replaceTextNodeContent(root, replacements) {
  if (!root || !replacements || !Object.keys(replacements).length) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const toProcess = [];
  let current = walker.nextNode();
  while (current) {
    toProcess.push(current);
    current = walker.nextNode();
  }

  toProcess.forEach((node) => {
    const raw = node.nodeValue;
    const trimmed = raw.trim();
    const normalized = normalizeForI18n(trimmed);
    const translated = replacements[normalized];
    if (!translated) return;

    const startWs = raw.match(/^\s*/)?.[0] || '';
    const endWs = raw.match(/\s*$/)?.[0] || '';
    node.nodeValue = `${startWs}${translated}${endWs}`;
  });
}

function applyLandingLanguage() {
  document.documentElement.lang = LANDING_LANG;

  if (LANDING_LANG !== 'en') return;

  replaceTextNodeContent(document.body, EN_REPLACEMENTS);

  const searchInput = $('#loginBusinessSearch');
  if (searchInput) {
    searchInput.placeholder = 'Type to find your business';
  }

  const regName = $('#regName');
  if (regName) regName.placeholder = 'e.g. Maria Garcia';
  const regEmail = $('#regEmail');
  if (regEmail) regEmail.placeholder = 'maria@company.com';
  const regPhone = $('#regPhone');
  if (regPhone) regPhone.placeholder = '+1 555 123 4567';
  const regCountry = $('#regCountry');
  if (regCountry) regCountry.placeholder = 'e.g. United States';
  const regCompany = $('#regCompany');
  if (regCompany) regCompany.placeholder = 'e.g. Skyline Bistro';
  const regGiroOther = $('#regGiroOther');
  if (regGiroOther) regGiroOther.placeholder = 'Type your business category...';
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', applyLandingLanguage, { once: true });
} else {
  applyLandingLanguage();
}

// ===== NAVBAR: scroll effect =====
(function initNavbar() {
  const navbar = $('#navbar');
  if (!navbar) return;

  const applyNavbarState = () => {
    if (window.scrollY > 30) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      applyNavbarState();
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  applyNavbarState();
})();

// ===== MOBILE MENU =====
(function initMobileMenu() {
  const btn = $('#mobileMenuBtn');
  const menu = $('#mobileMenu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  });

  // Close when a link is clicked
  $$('a', menu).forEach(link => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });

  // Close on ESC
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      menu.classList.remove('open');
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });
})();

// ===== SMOOTH SCROLL for anchor links =====
(function initSmoothScroll() {
  $$('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const target = anchor.getAttribute('href');
      if (target === '#' || target.length <= 1) return;

      const el = document.querySelector(target);
      if (!el) return;

      e.preventDefault();
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
      const top = el.getBoundingClientRect().top + window.scrollY - navH - 12;
      const behavior = prefersReducedMotion ? 'auto' : 'smooth';
      window.scrollTo({ top, behavior });
    });
  });
})();

// ===== SCROLL ANIMATIONS (IntersectionObserver) =====
(function initScrollAnimations() {
  const els = $$('.animate-on-scroll');
  if (!els.length) return;

  if (prefersReducedMotion || isTouchLike) {
    els.forEach((el) => el.classList.add('visible'));
    return;
  }

  // Stagger feature cards and channel cards
  $$('.features-grid .feat-card').forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.08}s`;
    el.classList.add('animate-on-scroll');
  });
  $$('.channels-grid .ch-card').forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.07}s`;
    el.classList.add('animate-on-scroll');
  });
  $$('.pricing-grid .price-card').forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.1}s`;
    el.classList.add('animate-on-scroll');
  });
  $$('.steps-row .step').forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.12}s`;
    el.classList.add('animate-on-scroll');
  });

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target); // only animate once
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  $$('.animate-on-scroll').forEach(el => observer.observe(el));
})();

// ===== COUNTER ANIMATION =====
(function initCounters() {
  const counters = $$('.stat-num[data-target]');
  if (!counters.length) return;

  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  const animateCounter = el => {
    const target = parseInt(el.dataset.target, 10);
    if (isNaN(target)) return;

    const duration = 1800;
    const startTime = performance.now();

    const update = now => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const value = Math.round(easeOutCubic(progress) * target);
      el.textContent = value;
      if (progress < 1) requestAnimationFrame(update);
    };

    requestAnimationFrame(update);
  };

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach(el => observer.observe(el));
})();

// ===== ACTIVE NAV LINK on scroll =====
(function initActiveNav() {
  const sections = $$('section[id]');
  const links = $$('.nav-link[href^="#"]');
  if (!sections.length || !links.length) return;

  const navH = 80;

  const setActive = () => {
    const scrollY = window.scrollY + navH + 50;
    let current = '';

    sections.forEach(sec => {
      if (sec.offsetTop <= scrollY) current = sec.id;
    });

    links.forEach(link => {
      const target = link.getAttribute('href').replace('#', '');
      link.style.color = target === current ? 'var(--primary)' : '';
    });
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      setActive();
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  setActive();
})();

// ===== PRICING CARD: interactive hover glow =====
(function initPricingHover() {
  if (isTouchLike || prefersReducedMotion) return;

  $$('.price-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--mouse-x', `${x}%`);
      card.style.setProperty('--mouse-y', `${y}%`);
    });
  });
})();

// ===== FEATURE CARD: interactive tilt =====
(function initFeatureTilt() {
  if (isTouchLike || prefersReducedMotion) return;

  $$('.feat-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      const rx = dy * -3;
      const ry = dx * 3;
      card.style.transform = `translateY(-3px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      card.style.transition = 'transform 0.08s ease';
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.35s ease, border-color 0.25s, box-shadow 0.25s';
    });
  });
})();

// ===== HERO: trigger first visible batch =====
document.addEventListener('DOMContentLoaded', () => {
  // Small delay so CSS is painted before we add 'visible'
  setTimeout(() => {
    $$('.hero .animate-on-scroll').forEach(el => el.classList.add('visible'));
  }, 150);
});

// ===== LOGIN MODAL =====
(function initLoginModal() {
  const overlay = $('#loginOverlay');
  const closeBtn = $('#loginClose');
  const form = $('#loginForm');
  const businessInput = $('#loginBusiness');
  const businessSearch = $('#loginBusinessSearch');
  const businessList = $('#loginBusinessList');
  const businessEmpty = $('#loginBusinessEmpty');
  const errorMsg = $('#loginError');
  if (!overlay || !form || !businessInput || !businessSearch || !businessList || !businessEmpty) return;

  const options = $$('.login-business-option', businessList);

  const setSelectedBusiness = (slug) => {
    businessInput.value = slug;
    options.forEach(opt => {
      const active = opt.dataset.slug === slug;
      opt.classList.toggle('selected', active);
      opt.setAttribute('aria-selected', String(active));
    });
    errorMsg.style.display = 'none';
  };

  const filterBusinesses = (term = '') => {
    const query = term.trim().toLowerCase();
    let visibleCount = 0;

    options.forEach(opt => {
      const label = (opt.textContent || '').toLowerCase();
      const show = !query || label.includes(query);
      opt.style.display = show ? '' : 'none';
      if (show) visibleCount += 1;
    });

    businessEmpty.style.display = visibleCount ? 'none' : 'block';
  };

  const openModal = (e) => {
    e.preventDefault();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    errorMsg.style.display = 'none';
    form.reset();
    businessInput.value = '';
    options.forEach(opt => {
      opt.classList.remove('selected');
      opt.setAttribute('aria-selected', 'false');
    });
    filterBusinesses('');
    setTimeout(() => businessSearch.focus(), 80);
  };

  $$('.open-login').forEach(btn => btn.addEventListener('click', openModal));

  const closeModal = () => {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    errorMsg.style.display = 'none';
  };

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
  });

  businessSearch.addEventListener('input', (e) => {
    filterBusinesses(e.target.value);
  });

  options.forEach(option => {
    option.addEventListener('click', () => {
      setSelectedBusiness(option.dataset.slug);
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const businessSlug = businessInput.value;
    if (!businessSlug) {
      errorMsg.textContent = t('selectBusiness');
      errorMsg.style.display = 'flex';
      return;
    }

    const btn = form.querySelector('.reg-submit');
    const originalText = btn.innerHTML;
    btn.innerHTML = `<span class="btn-spinner"></span> ${t('redirecting')}`;
    btn.disabled = true;

    const normalizedBusinessPath = String(businessSlug || '')
      .replace(/^\/+/, '')
      .replace(/\/+$/, '')
      .replace(/^crm\//, '');
    window.location.href = `https://www.reservity.ai/crm/${normalizedBusinessPath}/login`;

    // Fallback in case navigation is blocked
    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }, 1200);
  });
})();

// ===== OAUTH COMPLETION NOTICE =====
(function initMetaOauthCompletionNotice() {
  const notice = $('#metaOauthNotice');
  if (!notice) return;

  const closeBtn = $('#metaOauthNoticeClose');
  const messageEl = notice.querySelector('[data-oauth-message]');
  const detailEl = notice.querySelector('[data-oauth-detail]');
  const params = new URLSearchParams(window.location.search);
  const oauthStatus = (params.get('oauth_status') || '').toLowerCase();
  const snapshotSavedFromQuery = params.get('snapshot_saved') !== '0';

  if (oauthStatus !== 'completed') {
    notice.hidden = true;
    return;
  }

  const leadUserId = params.get('lead_user_id') || 'tu cuenta';
  let sessionPayload = null;

  try {
    sessionPayload = JSON.parse(sessionStorage.getItem('reservity_oauth_notice') || 'null');
  } catch (_) {
    sessionPayload = null;
  }

  const channels = sessionPayload && sessionPayload.channels ? sessionPayload.channels : {};
  const snapshotSaved = sessionPayload && Object.prototype.hasOwnProperty.call(sessionPayload, 'snapshot_saved')
    ? Boolean(sessionPayload.snapshot_saved)
    : snapshotSavedFromQuery;
  const connected = [];
  if (channels.facebook_page_connected) connected.push('Facebook');
  if (channels.messenger_connected) connected.push('Messenger');
  if (channels.instagram_connected) connected.push('Instagram');

  if (messageEl) {
    messageEl.textContent = t('oauthNotice');
  }

  const titleEl = notice.querySelector('h2');
  if (titleEl) {
    titleEl.textContent = t('oauthProcessDone');
  }

  if (detailEl) {
    const channelText = connected.length > 0 ? `Canales conectados: ${connected.join(', ')}.` : 'Canales conectados correctamente.';
    const snapshotText = snapshotSaved
      ? 'Registro de integracion guardado correctamente.'
      : 'Integracion conectada, pero el guardado de respaldo se reintentara por el equipo.';
    detailEl.textContent = `${channelText} ${snapshotText} Referencia: ${leadUserId}.`;
  }

  notice.hidden = false;
  requestAnimationFrame(() => {
    notice.classList.add('is-visible');
    notice.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      notice.classList.remove('is-visible');
      notice.hidden = true;
    });
  }

  if (sessionPayload) {
    sessionStorage.removeItem('reservity_oauth_notice');
  }

  // Limpia los query params para evitar mostrar el aviso en recargas futuras.
  params.delete('oauth_status');
  params.delete('lead_user_id');
  params.delete('snapshot_saved');
  const nextQuery = params.toString();
  const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash || ''}`;
  window.history.replaceState({}, '', nextUrl);
})();

// ===== REGISTRATION MODAL =====
(function initRegModal() {
  const overlay = $('#regOverlay');
  const closeBtn = $('#regClose');
  const form = $('#regForm');
  if (!overlay || !form) return;

  const oauthBlock = $('#regOauthBlock');
  const oauthContinueBtn = $('#regOauthContinue');
  const oauthBackBtn = $('#regOauthBack');
  const oauthStatus = $('#regOauthStatus');
  const submitBtn = form.querySelector('.reg-submit');
  const submitDefaultText = submitBtn ? submitBtn.innerHTML : t('sendInfo');

  // ── IMPORTANT: replace with your owner email ──────────────────────────────
  const OWNER_EMAIL = 'reservitysm@outlook.com';
  // ── Replace with your second EmailJS template ID (owner notification) ─────
  const OWNER_TEMPLATE_ID = 'template_ckp083j'; // <-- create this in EmailJS
  // ─────────────────────────────────────────────────────────────────────────

  const SERVICE_ID      = 'service_09bo9ib';
  const CLIENT_TEMPLATE = 'template_8pt4pdo'; // existing client confirmation template

  const getMetaAuthBaseCandidates = () => {
    const candidates = [];
    const custom = (document.body.dataset.metaAuthBase || window.RESERVITY_META_AUTH_BASE || '').trim();
    if (custom) candidates.push(custom.replace(/\/$/, ''));

    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';
    if (isLocalhost) {
      candidates.push('http://localhost:8000');
    }

    // Supports deployments where frontend and backend share the same origin.
    candidates.push(window.location.origin.replace(/\/$/, ''));
    return [...new Set(candidates)];
  };

  const META_AUTH_BASE_CANDIDATES = getMetaAuthBaseCandidates();
  const OAUTH_POLL_INTERVAL_MS = 4000;
  const OAUTH_POLL_TIMEOUT_MS = 180000;

  const getAgenticBaseCandidates = () => {
    const candidates = [];
    const custom = (document.body.dataset.agenticBase || window.RESERVITY_AGENTIC_BASE || '').trim();
    if (custom) candidates.push(custom.replace(/\/$/, ''));

    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';
    if (isLocalhost) {
      candidates.push('http://localhost:8100');
      candidates.push('http://localhost:8001');
    }

    candidates.push(window.location.origin.replace(/\/$/, ''));
    return [...new Set(candidates)];
  };

  const AGENTIC_BASE_CANDIDATES = getAgenticBaseCandidates();
  const OAUTH_SUCCESS_REDIRECT = (window.RESERVITY_OAUTH_SUCCESS_URL || 'https://www.reservity.ai/').trim();

  const setOauthStatus = (message = '', tone = '') => {
    if (!oauthStatus) return;
    oauthStatus.textContent = message;
    oauthStatus.classList.remove('is-loading', 'is-error', 'is-ok');
    if (tone) oauthStatus.classList.add(tone);
  };

  const hideOauthStep = () => {
    form.classList.remove('oauth-ready');
    if (oauthBlock) oauthBlock.hidden = true;
    setOauthStatus('');
    if (submitBtn) {
      submitBtn.style.display = '';
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitDefaultText;
    }
  };

  const buildLeadUserId = (data) => {
    const source = `${(data.empresa || '').trim()}-${(data.email || '').trim()}`.toLowerCase();
    const normalized = source
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const fallback = `lead-${Date.now()}`;
    return (normalized ? `lead-${normalized}` : fallback).slice(0, 95);
  };

  const parseOauthResponse = async (response) => {
    const contentType = String(response.headers.get('content-type') || '').toLowerCase();

    if (contentType.includes('application/json')) {
      try {
        return { payload: await response.json(), contentType, rawBody: '' };
      } catch (_) {
        return { payload: null, contentType, rawBody: '' };
      }
    }

    try {
      const rawBody = await response.text();
      return { payload: null, contentType, rawBody };
    } catch (_) {
      return { payload: null, contentType, rawBody: '' };
    }
  };

  const fetchMetaOauthUrl = async (leadUserId) => {
    const routes = ['/auth/meta/login', '/crm/auth/meta/login'];
    let lastError = '';

    for (const base of META_AUTH_BASE_CANDIDATES) {
      for (const route of routes) {
        const endpoint = `${base}${route}?mode=json&user_id=${encodeURIComponent(leadUserId)}&ngrok-skip-browser-warning=true`;
        let response;

        try {
          response = await fetch(endpoint, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
            headers: {
              Accept: 'application/json',
              'ngrok-skip-browser-warning': 'true',
            },
          });
        } catch (_) {
          lastError = 'No se pudo conectar con el backend OAuth. Verifica RESERVITY_META_AUTH_BASE.';
          continue;
        }

        const { payload, contentType, rawBody } = await parseOauthResponse(response);
        if (response.ok && payload && payload.oauth_url) {
          return payload.oauth_url;
        }

        const detail = payload && payload.detail ? payload.detail : '';
        const htmlLike = /<html|<!doctype html/i.test(rawBody || '');
        const ngrokInterstitial = /ngrok|visit site|ERR_NGROK/i.test(rawBody || '');

        if (response.ok && !contentType.includes('application/json') && htmlLike) {
          if (ngrokInterstitial) {
            lastError = 'Ngrok devolvio una pagina intermedia. Reinicia el tunnel o usa un dominio backend estable en RESERVITY_META_AUTH_BASE.';
            continue;
          }
          lastError = 'El endpoint OAuth respondio HTML en lugar de JSON. Configura RESERVITY_META_AUTH_BASE hacia tu backend.';
          continue;
        }

        if (detail) {
          lastError = `${detail} (${response.status})`;
          continue;
        }

        lastError = `No fue posible obtener el enlace OAuth (${response.status})`;
      }
    }

    throw new Error(lastError || 'No fue posible obtener el enlace OAuth.');
  };

  const fetchMetaIntegrations = async (leadUserId) => {
    const routes = ['/auth/meta/integrations', '/crm/auth/meta/integrations'];
    let lastError = '';

    for (const base of META_AUTH_BASE_CANDIDATES) {
      for (const route of routes) {
        const endpoint = `${base}${route}?user_id=${encodeURIComponent(leadUserId)}&ngrok-skip-browser-warning=true`;
        try {
          const response = await fetch(endpoint, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
            headers: {
              Accept: 'application/json',
              'ngrok-skip-browser-warning': 'true',
            },
          });

          const { payload } = await parseOauthResponse(response);
          if (response.ok && payload && payload.status === 'ok') {
            return payload;
          }

          const detail = payload && payload.detail ? payload.detail : '';
          lastError = detail || `No se pudo consultar integraciones (${response.status})`;
        } catch (error) {
          lastError = error && error.message ? error.message : 'No se pudo consultar integraciones Meta.';
        }
      }
    }

    throw new Error(lastError || 'No se pudo consultar integraciones Meta.');
  };

  const syncMetaInstagram = async (leadUserId) => {
    const routes = ['/auth/meta/instagram/sync', '/crm/auth/meta/instagram/sync'];
    let lastError = '';

    for (const base of META_AUTH_BASE_CANDIDATES) {
      for (const route of routes) {
        const endpoint = `${base}${route}?user_id=${encodeURIComponent(leadUserId)}&subscribe=true&ngrok-skip-browser-warning=true`;
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            mode: 'cors',
            credentials: 'omit',
            headers: {
              Accept: 'application/json',
              'ngrok-skip-browser-warning': 'true',
            },
          });

          const { payload } = await parseOauthResponse(response);
          if (response.ok && payload && payload.status === 'ok') {
            return payload;
          }

          const detail = payload && payload.detail ? payload.detail : '';
          lastError = detail || `No se pudo sincronizar Instagram (${response.status})`;
        } catch (error) {
          lastError = error && error.message ? error.message : 'No se pudo sincronizar Instagram.';
        }
      }
    }

    throw new Error(lastError || 'No se pudo sincronizar Instagram.');
  };

  const pickConnectedIntegration = (payload) => {
    const integrations = Array.isArray(payload && payload.integrations) ? payload.integrations : [];
    return integrations.find((integration) => {
      const channels = integration && integration.channels ? integration.channels : {};
      return Boolean(
        integration && (
          integration.facebook_page_id
          || integration.messenger_page_id
          || integration.instagram_business_id
          || channels.facebook_page_connected
          || channels.messenger_connected
          || channels.instagram_connected
        )
      );
    }) || null;
  };

  const isIntegrationConnected = (integration) => {
    const channels = integration && integration.channels ? integration.channels : {};
    return Boolean(
      integration && (
        integration.facebook_page_id
        || integration.messenger_page_id
        || integration.instagram_business_id
        || channels.facebook_page_connected
        || channels.messenger_connected
        || channels.instagram_connected
      )
    );
  };

  const listConnectedIntegrations = (payload) => {
    const integrations = Array.isArray(payload && payload.integrations) ? payload.integrations : [];
    return integrations.filter(isIntegrationConnected);
  };

  const integrationFingerprint = (integration) => {
    if (!integration || typeof integration !== 'object') {
      return 'invalid';
    }

    const channels = integration.channels || {};
    return [
      String(integration.id || ''),
      String(integration.user_id || ''),
      String(integration.updated_at || ''),
      String(integration.created_at || ''),
      String(integration.facebook_page_id || ''),
      String(integration.messenger_page_id || ''),
      String(integration.instagram_business_id || ''),
      channels.facebook_page_connected ? '1' : '0',
      channels.messenger_connected ? '1' : '0',
      channels.instagram_connected ? '1' : '0',
    ].join('|');
  };

  const buildConnectedFingerprintSet = (payload) => {
    return new Set(listConnectedIntegrations(payload).map(integrationFingerprint));
  };

  const selectFreshConnectedIntegration = (payload, baselineConnectedSet) => {
    const connectedIntegrations = listConnectedIntegrations(payload);
    if (!connectedIntegrations.length) {
      return null;
    }

    if (!baselineConnectedSet || baselineConnectedSet.size === 0) {
      return connectedIntegrations[0];
    }

    return connectedIntegrations.find((integration) => {
      return !baselineConnectedSet.has(integrationFingerprint(integration));
    }) || null;
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const waitForConnectedIntegration = async (leadUserId, options = {}) => {
    const baselineConnectedSet = options.baselineConnectedSet instanceof Set
      ? options.baselineConnectedSet
      : new Set();
    const oauthPopup = options.oauthPopup || null;
    const startedAt = Date.now();
    let attempts = 0;

    while ((Date.now() - startedAt) < OAUTH_POLL_TIMEOUT_MS) {
      attempts += 1;
      const payload = await fetchMetaIntegrations(leadUserId);
      const connectedIntegration = selectFreshConnectedIntegration(payload, baselineConnectedSet);

      if (connectedIntegration) {
        return { payload, connectedIntegration, attempts };
      }

      if (oauthPopup && oauthPopup.closed) {
        let finalPayload = payload;
        try {
          finalPayload = await fetchMetaIntegrations(leadUserId);
        } catch (_) {
          // Conservamos el ultimo payload valido.
        }

        const finalConnected = selectFreshConnectedIntegration(finalPayload, baselineConnectedSet);
        if (finalConnected) {
          return { payload: finalPayload, connectedIntegration: finalConnected, attempts };
        }

        if (baselineConnectedSet.size > 0) {
          throw new Error('La ventana se cerro sin detectar permisos nuevos. Acepta todos los permisos solicitados y vuelve a intentarlo.');
        }

        throw new Error('La ventana de Facebook se cerro antes de completar permisos.');
      }

      await sleep(OAUTH_POLL_INTERVAL_MS);
    }

    throw new Error('No detectamos la conexion Meta a tiempo. Intenta nuevamente para continuar.');
  };

  const persistIntegrationSnapshot = async (leadUserId, payload) => {
    const routes = ['/api/meta/oauth/capture', '/reservity_agentic/api/meta/oauth/capture'];
    let lastError = '';

    const body = {
      lead_user_id: leadUserId,
      source: 'meta_oauth_flow',
      captured_at: new Date().toISOString(),
      integration_payload: payload,
    };

    for (const base of AGENTIC_BASE_CANDIDATES) {
      for (const route of routes) {
        const endpoint = `${base}${route}`;

        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(body),
          });

          if (response.ok) {
            return true;
          }

          const text = await response.text();
          lastError = text || `Error al guardar integracion (${response.status})`;
        } catch (error) {
          lastError = error && error.message ? error.message : 'No se pudo guardar integracion en reservity_agentic.';
        }
      }
    }

    throw new Error(lastError || 'No se pudo guardar integracion en reservity_agentic.');
  };

  const buildOauthPopupFeatures = () => {
    const width = 560;
    const height = 760;
    const left = Math.max(0, Math.round((window.screen.width - width) / 2));
    const top = Math.max(0, Math.round((window.screen.height - height) / 2));
    return `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;
  };

  const redirectToSuccessPage = (leadUserId, connectedIntegration, options = {}) => {
    const snapshotSaved = options.snapshotSaved !== false;

    try {
      sessionStorage.setItem('reservity_oauth_notice', JSON.stringify({
        lead_user_id: leadUserId,
        channels: connectedIntegration && connectedIntegration.channels ? connectedIntegration.channels : {},
        facebook_page_name: connectedIntegration && connectedIntegration.facebook_page_name ? connectedIntegration.facebook_page_name : '',
        snapshot_saved: snapshotSaved,
      }));
    } catch (_) {
      // Si sessionStorage falla, continuamos con query params basicos.
    }

    let targetUrl;
    try {
      targetUrl = new URL(OAUTH_SUCCESS_REDIRECT);
    } catch (_) {
      targetUrl = new URL('https://www.reservity.ai/');
    }

    targetUrl.searchParams.set('oauth_status', 'completed');
    targetUrl.searchParams.set('lead_user_id', leadUserId);
    targetUrl.searchParams.set('snapshot_saved', snapshotSaved ? '1' : '0');
    window.location.href = targetUrl.toString();
  };

  let latestRegistrationData = null;

  // Open modal
  const openModal = (e) => {
    e.preventDefault();
    hideOauthStep();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  $$('.open-register').forEach(btn => btn.addEventListener('click', openModal));

  // Close modal
  const closeModal = () => {
    hideOauthStep();
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
  });

  if (oauthBackBtn) {
    oauthBackBtn.addEventListener('click', () => {
      hideOauthStep();
      if (submitBtn) submitBtn.focus();
    });
  }

  if (oauthContinueBtn) {
    oauthContinueBtn.addEventListener('click', async () => {
      const data = latestRegistrationData;
      if (!data) {
        setOauthStatus('Primero envía tu información para continuar.', 'is-error');
        return;
      }

      oauthContinueBtn.disabled = true;
      setOauthStatus(t('preparingOauth'), 'is-loading');

      try {
        const leadUserId = buildLeadUserId(data);
        const oauthUrl = await fetchMetaOauthUrl(leadUserId);
        let baselineConnectedSet = new Set();

        try {
          const baselinePayload = await fetchMetaIntegrations(leadUserId);
          baselineConnectedSet = buildConnectedFingerprintSet(baselinePayload);
        } catch (_) {
          baselineConnectedSet = new Set();
        }

        const oauthPopup = window.open(oauthUrl, 'reservityMetaOauth', buildOauthPopupFeatures());
        if (!oauthPopup) {
          throw new Error('No pudimos abrir la ventana de Facebook. Habilita popups e intenta nuevamente.');
        }

        if (baselineConnectedSet.size > 0) {
          setOauthStatus('Detectamos una conexion previa. Esperando una autorizacion nueva en Facebook...', 'is-loading');
        } else {
          setOauthStatus('Completa los permisos en Facebook. Esperando confirmacion de conexion...', 'is-loading');
        }

        const { payload, connectedIntegration } = await waitForConnectedIntegration(leadUserId, {
          baselineConnectedSet,
          oauthPopup,
        });
        if (oauthPopup && !oauthPopup.closed) {
          oauthPopup.close();
        }

        let effectivePayload = payload;
        let effectiveIntegration = connectedIntegration;
        try {
          await syncMetaInstagram(leadUserId);
          const refreshedPayload = await fetchMetaIntegrations(leadUserId);
          if (refreshedPayload) {
            effectivePayload = refreshedPayload;
            const refreshedIntegration = pickConnectedIntegration(refreshedPayload);
            if (refreshedIntegration) {
              effectiveIntegration = refreshedIntegration;
            }
          }
        } catch (syncError) {
          console.warn('[OAuth] No se pudo sincronizar Instagram:', syncError && syncError.message ? syncError.message : syncError);
        }

        let snapshotSaved = true;
        setOauthStatus('Guardando informacion de integracion...', 'is-loading');
        try {
          await persistIntegrationSnapshot(leadUserId, effectivePayload);
        } catch (persistError) {
          snapshotSaved = false;
          console.warn('[OAuth] Snapshot no guardado en reservity_agentic:', persistError && persistError.message ? persistError.message : persistError);
        }

        setOauthStatus(t('oauthDone'), 'is-ok');
        redirectToSuccessPage(leadUserId, effectiveIntegration, { snapshotSaved });
      } catch (error) {
        const message = error && error.message ? error.message : 'Error al generar el enlace de permisos.';
        setOauthStatus(message, 'is-error');
      } finally {
        oauthContinueBtn.disabled = false;
      }
    });
  }

  // Business-type chips
  const chips = $$('.reg-chip', overlay);
  const otherInput = $('#regGiroOther');
  let selectedGiro = '';

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      selectedGiro = chip.dataset.value;

      if (selectedGiro === '__other') {
        otherInput.style.display = 'block';
        otherInput.focus();
      } else {
        otherInput.style.display = 'none';
        otherInput.value = '';
      }
    });
  });

  // Form submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const giro = selectedGiro === '__other' ? otherInput.value.trim() : selectedGiro;

    const data = {
      nombre:   $('#regName').value.trim(),
      email:    $('#regEmail').value.trim(),
      telefono: $('#regPhone').value.trim(),
      pais:     $('#regCountry').value.trim(),
      empresa:  $('#regCompany').value.trim(),
      locales:  $('#regLocales').value,
      giro,
      clientes: $('#regClients').value,
      plan:     $('#regPlan').value,
    };

    const btn = submitBtn;
    if (!btn) return;
    const originalText = btn.innerHTML;
    btn.innerHTML = t('sending');
    btn.disabled = true;

    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocal) console.log('Sending emails with data:', data);

    // ── Shared variables used in BOTH templates ───────────────────────────
    const sharedVars = {
      client_name:    data.nombre,
      client_email:   data.email,
      client_phone:   data.telefono,
      client_country: data.pais,
      client_company: data.empresa,
      client_locales: data.locales  || '—',
      client_giro:    data.giro     || '—',
      client_clients: data.clientes || '—',
      client_plan:    data.plan     || '—',
    };

    try {
      const emailClient = await ensureEmailJsReady();

      // ── 1) Email al CLIENTE (confirmación) ──────────────────────────────
      const clientEmail = emailClient.send(
        SERVICE_ID,
        CLIENT_TEMPLATE,
        {
          ...sharedVars,
          to_email:   data.email,
          to_name:    data.nombre,
        }
      );

      // ── 2) Email al DUEÑO (notificación con datos del cliente) ──────────
      const ownerEmail = emailClient.send(
        SERVICE_ID,
        OWNER_TEMPLATE_ID,
        {
          ...sharedVars,
          to_email:   OWNER_EMAIL,
          to_name:    'Equipo Reservity',
        }
      );

      await Promise.all([clientEmail, ownerEmail]);

      if (isLocal) console.log('Both emails sent successfully');
      latestRegistrationData = data;
      form.classList.add('oauth-ready');
      if (oauthBlock) {
        oauthBlock.hidden = false;
        oauthBlock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      btn.innerHTML = `✓ ${t('sentInfo')}`;
      btn.disabled = false;
      setOauthStatus(t('regSuccess'), 'is-ok');
      if (oauthContinueBtn) oauthContinueBtn.focus();
    } catch (error) {
      console.error('Error sending email:', error);
      let errorMessage = `❌ ${t('sendError')}`;
      if (error && error.text) {
        errorMessage += ': ' + error.text;
        if (isLocal) console.error('Error text:', error.text);
      }
      btn.innerHTML = errorMessage;
      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }, 5000);
    }
  });

  /* ===== MARQUEE: clone sets until track fills any viewport ===== */
  (function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const track = document.querySelector('.marquee-track');
    const firstSet = track && track.querySelector('.marquee-set');
    if (!track || !firstSet) return;
    const setW = firstSet.offsetWidth;
    if (!setW) return;
    // Need: (n-1) * setW >= viewport so no gap ever shows
    const need = Math.ceil((window.innerWidth + setW) / setW) + 1;
    let n = track.querySelectorAll('.marquee-set').length;
    while (n < need) {
      const clone = firstSet.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
      n++;
    }
    // Tell the CSS animation exactly how far to translate (one set-width)
    document.documentElement.style.setProperty('--marquee-set-w', '-' + setW + 'px');
  }());

})();