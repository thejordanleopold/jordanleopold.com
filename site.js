(() => {
  const root = document.documentElement;
  const header = document.querySelector('.masthead');
  const bar = header.querySelector('.bar');
  const menu = bar.querySelector('.menu');
  const theme = bar.querySelector('.theme');
  const links = [...bar.querySelectorAll('nav a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));
  const compact = matchMedia('(max-width: 840px)');

  function updateHeader() {
    header.classList.toggle('solid', scrollY > 16 || bar.classList.contains('open'));
    const offset = header.offsetHeight + 48;
    const active = sections.findLastIndex(section => section.getBoundingClientRect().top <= offset);
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    bar.classList.toggle('open', open);
    updateHeader();
    if (open) links[0].focus({preventScroll: true});
  }

  menu.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
  compact.addEventListener('change', () => setMenu(false));
  document.addEventListener('click', event => {
    if (bar.classList.contains('open') && (!header.contains(event.target) || event.target.closest('a'))) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && bar.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  updateHeader();

  function labelTheme() {
    theme.setAttribute('aria-label', root.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  }
  labelTheme();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('jordan-theme', root.dataset.theme); } catch {}
    labelTheme();
  });

  const video = document.querySelector('.portrait');
  const control = document.querySelector('.motion');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !motion.matches && !navigator.connection?.saveData;
  let visible = false;

  // Wait for playback so the poster never flashes before the first frame.
  function reveal() {
    video.classList.add('revealed');
  }
  video.addEventListener('playing', reveal, { once: true });
  if (!enabled) reveal();

  function playback() {
    if (enabled && visible && !document.hidden) {
      video.play().catch(error => {
        if (error.name !== 'AbortError') {
          enabled = false;
          reveal();
        }
      });
    } else video.pause();
  }
  function labelVideo() {
    control.classList.toggle('play', video.paused);
    control.setAttribute('aria-label', video.paused ? 'Play background video' : 'Pause background video');
  }
  video.addEventListener('play', labelVideo);
  video.addEventListener('pause', labelVideo);
  // Dissolve the empty couch into the opening frame, then reveal the new pass.
  video.addEventListener('timeupdate', () => {
    video.classList.toggle('returning', video.duration - video.currentTime <= 2.5);
  });
  // Native looping normally skips "ended". Recover if the player stops there.
  video.addEventListener('ended', () => {
    video.currentTime = 0;
    playback();
  });
  video.addEventListener('error', () => {
    control.hidden = true;
    reveal();
  });
  control.addEventListener('click', () => {
    enabled = video.paused;
    playback();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) { enabled = false; playback(); }
  });
  document.addEventListener('visibilitychange', playback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  }).observe(document.querySelector('.hero'));
})();
