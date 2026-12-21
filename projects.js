(() => {
  const index = document.getElementById('project-index');
  const projects = SITE_CONTENT.projects;
  const summaries = {
    CENTUR: 'AI-powered professional network',
    'Startup IQ': 'Fundraising tools for founders',
    CLIENTEL: 'Sales outreach and pipeline automation',
    NERV: 'A workspace for personal AI agents',
    CYPHER: 'Music production in the browser'
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function arrow() {
    const icon = element('span', 'work-arrow');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20 20 4M5 4h15v15"/></svg>';
    return icon;
  }

  function externalLink(label, href) {
    const link = element('a', 'work-link', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append(arrow());
    return link;
  }

  // Populate the phone only on first expansion. Closed projects fetch no media.
  function addDemo(project, details, panel) {
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const video = element('video', 'work-demo');
    video.setAttribute('aria-label', project.name + ' product demo');
    video.playsInline = video.loop = video.controls = video.muted = true;
    video.preload = 'none';
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let resume = false;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (details.open && entry.isIntersecting) {
          if (resume && !motion.matches) video.play().catch(() => {});
        } else if (!video.paused) {
          resume = true;
          video.pause();
        }
      }
    });
    details.addEventListener('toggle', () => {
      if (details.open) {
        if (!video.hasAttribute('src')) {
          video.poster = 'assets/images/projects/' + slug + '.jpg';
          video.src = 'assets/videos/projects/' + slug + '.mp4';
          panel.append(video);
        }
        resume = !motion.matches;
        observer.observe(video);
        // Keep the project name and demo together even when opened near the fold.
        if (details.getBoundingClientRect().bottom > innerHeight) {
          details.scrollIntoView({block: 'start'});
        }
      } else {
        observer.disconnect();
        video.pause();
        video.currentTime = 0;
      }
    });
    video.addEventListener('play', () => { resume = false; });
    motion.addEventListener('change', () => {
      if (motion.matches) video.pause();
    });
  }

  function currentProject(project, position) {
    const details = element('details', 'work-item');
    const summary = element('summary', 'work-row');
    const number = element('span', 'work-number', String(position + 1).padStart(2, '0'));
    number.setAttribute('aria-hidden', 'true');
    summary.append(number, element('span', 'work-title', project.name),
      element('span', 'work-summary', project.summary || summaries[project.name] || project.desc), arrow());

    const panel = element('div', 'work-panel');
    const copy = element('div', 'work-copy');
    copy.append(element('p', 'work-description', project.desc));
    if (project.tech?.length) {
      const tech = element('ul', 'work-tech');
      for (const name of project.tech) tech.append(element('li', 'work-tag', name));
      copy.append(tech);
    }
    if (project.url) {
      const label = new URL(project.url).hostname.replace(/\bcentur\b/, "CENTUR");
      copy.append(externalLink(label, project.url));
    }
    panel.append(copy);
    if (project.previewStatus) {
      panel.append(element('p', 'work-preview-status', project.previewStatus));
    } else if (project.mockup === 'iphone') {
      addDemo(project, details, panel);
    }
    details.append(summary, panel);
    index.append(details);
  }

  function archive(title, entries) {
    if (!entries.length) return;
    const details = element('details', 'work-archive');
    const summary = element('summary', 'work-archive-toggle', title);
    summary.append(element('span', 'work-count', String(entries.length)));
    const list = element('ul', 'work-archive-list');
    for (const project of entries) {
      const row = element('li', 'work-archive-item');
      const heading = project.repo
        ? externalLink(project.name, 'https://github.com/' + GITHUB_USERNAME + '/' + project.repo)
        : element('span', 'work-archive-title', project.name);
      row.append(heading, element('p', 'work-summary', project.desc));
      list.append(row);
    }
    details.append(summary, list);
    index.append(details);

    // As on the original site, counts are optional. Never block the local links.
    if (entries.some(project => project.repo)) {
      details.addEventListener('toggle', async () => {
        if (!details.open || !navigator.onLine) return;
        try {
          const response = await fetch('https://api.github.com/users/' +
            encodeURIComponent(GITHUB_USERNAME) + '/repos?per_page=100', {
              referrerPolicy: 'no-referrer', credentials: 'omit'
            });
          if (!response.ok) return;
          const repos = await response.json();
          entries.forEach(({repo}, i) => {
            const match = repos.find(item => item.name === repo);
            if (!match) return;
            const stars = match.stargazers_count;
            const count = element('small', 'work-stars', stars + (stars === 1 ? ' star' : ' stars'));
            list.children[i].querySelector('.work-summary').append(count);
          });
        } catch { /* The local archive remains usable offline. */ }
      }, {once: true});
    }
  }

  projects.filter(project => project.current).forEach(currentProject);
  archive('Past projects', projects.filter(project => project.past));
  archive('GitHub repositories', projects.filter(project => project.github));
})();
