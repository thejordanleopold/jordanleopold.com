(() => {
  'use strict';

  const { events, speaking, books } = SITE_CONTENT;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function externalLink(href, title) {
    const link = element('a', '', title);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function renderEvents() {
    const mount = document.getElementById('events-content');
    const limit = 5;
    const list = element('ul', 'event-index');
    list.id = 'attended-events';
    list.setAttribute('aria-label', 'Events attended');
    events.slice().reverse().forEach((event, i) => {
      const row = element('li');
      row.hidden = i >= limit;
      row.append(
        element('span', 'event-date', event.date),
        element('span', 'event-name', event.name),
        element('span', 'event-place', event.location)
      );
      list.append(row);
    });
    if (events.length && speaking.length) mount.append(element('h3', 'library-caption', 'Events attended'));
    if (events.length) mount.append(list);

    if (events.length > limit) {
      const more = element('button', 'library-action', `Show all ${events.length} events`);
      more.type = 'button';
      more.setAttribute('aria-expanded', 'false');
      more.setAttribute('aria-controls', list.id);
      more.addEventListener('click', () => {
        const expand = more.getAttribute('aria-expanded') === 'false';
        const firstNewRow = list.children[limit];
        for (const row of Array.from(list.children).slice(limit)) row.hidden = !expand;
        more.setAttribute('aria-expanded', String(expand));
        more.textContent = expand ? 'Show fewer events' : `Show all ${events.length} events`;
        if (expand) {
          firstNewRow.tabIndex = -1;
          firstNewRow.focus({ preventScroll: true });
        } else {
          more.scrollIntoView({ block: 'nearest' });
        }
      });
      mount.append(more);
    }

    if (!speaking.length) return;
    const talks = element('ul', 'event-index');
    for (const talk of speaking) {
      const row = element('li');
      const info = element('div', 'event-name', talk.talk);
      info.append(element('span', 'event-place', talk.event));
      const links = element('div', 'event-links');
      if (talk.videoUrl) links.append(externalLink(talk.videoUrl, 'Video'));
      if (talk.slidesUrl) links.append(externalLink(talk.slidesUrl, 'Slides'));
      row.append(element('span', 'event-date', talk.date), info, links);
      talks.append(row);
    }
    mount.append(element('h3', 'library-caption', 'Speaking engagements'), talks);
  }

  function bookRow(book) {
    const row = element('li');
    const query = encodeURIComponent([book.title, book.author].filter(Boolean).join(' '));
    const link = externalLink('https://annas-archive.org/search?q=' + query);
    const title = element('span', 'book-title', book.title);
    if (book.note) title.append(element('small', '', book.note));
    if (book.stars) title.append(element('small', '', `${book.stars} / 5`));
    const byline = element('span', 'book-author', book.author);
    const meta = [book.edition && book.edition + ' ed.', book.year].filter(Boolean).join(' · ');
    if (meta) byline.append(element('small', '', meta));
    const arrow = element('span', 'book-arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(title, byline, arrow);
    row.append(link);
    return row;
  }

  function normalize(value) {
    return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  }

  function renderBookshelf() {
    const mount = document.getElementById('books-content');
    const toolbar = element('div', 'shelf-tools');
    const search = element('input');
    search.type = 'search';
    search.placeholder = 'Search title, author or subject';
    search.setAttribute('aria-label', 'Search books by title, author or subject');
    const results = element('span', 'shelf-count');
    results.setAttribute('role', 'status');
    const toggle = element('button', 'library-action', 'Expand all');
    toggle.type = 'button';
    toolbar.append(search, results, toggle);
    const shelf = element('div', 'shelf');
    const disclaimer = element('p', 'shelf-note',
      "Inclusion in this library doesn't imply endorsement of the book, its contents, or its author.");
    mount.append(toolbar, shelf, disclaimer);

    // Keep the source order for subjects and subsubjects. Textbooks use their own subject index.
    const categories = new Map();
    for (const book of books) {
      const textbook = book.status === 'textbook';
      const subject = textbook ? 'Textbooks' : book.status === 'reading' ? 'Currently reading' : book.subject;
      const topic = textbook ? book.subject : book.subsubject || 'General';
      if (!categories.has(subject)) categories.set(subject, new Map());
      const topics = categories.get(subject);
      if (!topics.has(topic)) topics.set(topic, []);
      topics.get(topic).push(book);
    }

    const textbookOrder = ['Finance', 'Economics', 'Business', 'Policy', 'History', 'Science', 'Technology'];
    const groups = [];
    for (const [subject, topics] of categories) {
      const details = element('details');
      const summary = element('summary', '', subject);
      const count = element('span', 'subject-count');
      summary.append(count);
      details.append(summary);
      const orderedTopics = [...topics.keys()];
      if (subject === 'Textbooks') {
        orderedTopics.sort((a, b) => textbookOrder.indexOf(a) - textbookOrder.indexOf(b));
      }
      const sections = orderedTopics.map(topic => {
        const section = element('div', 'shelf-topic');
        const list = element('ul');
        const rows = topics.get(topic).map(book => {
          const row = bookRow(book);
          list.append(row);
          return { row, text: normalize([subject, topic, book.title, book.author, book.year].join(' ')) };
        });
        section.append(element('h4', 'library-caption', topic), list);
        details.append(section);
        return { section, rows };
      });
      shelf.append(details);
      groups.push({ details, count, sections });
      details.addEventListener('toggle', updateToggle);
    }

    function allOpen() {
      return groups.every(({ details }) => details.hidden || details.open);
    }

    function updateToggle() {
      toggle.textContent = allOpen() ? 'Collapse all' : 'Expand all';
    }

    toggle.addEventListener('click', () => {
      const expand = !allOpen();
      groups.forEach(({ details }) => { if (!details.hidden) details.open = expand; });
    });

    let searching = false;
    function filterBooks() {
      const words = normalize(search.value).split(/\s+/).filter(Boolean);
      let total = 0;
      for (const group of groups) {
        const { details, count, sections } = group;
        let matches = 0;
        for (const { section, rows } of sections) {
          let visible = 0;
          for (const { row, text } of rows) {
            row.hidden = !words.every(word => text.includes(word));
            if (!row.hidden) visible++;
          }
          section.hidden = !visible;
          matches += visible;
        }
        details.hidden = !matches;
        count.textContent = String(matches);
        if (words.length) {
          if (!searching) group.wasOpen = details.open;
          details.open = !!matches;
        } else if (searching) {
          details.open = group.wasOpen;
        }
        total += matches;
      }
      searching = words.length > 0;
      results.textContent = total ? `${total} ${total === 1 ? 'book' : 'books'}` : 'No matching books';
      toggle.hidden = !total;
      updateToggle();
    }
    search.addEventListener('input', filterBooks);
    filterBooks();
  }

  if (document.getElementById('events-content')) renderEvents();
  renderBookshelf();
})();
