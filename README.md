# Jordan Leopold

GitHub Pages serves [jordanleopold.com](https://jordanleopold.com/) from the root of `main`. The `CNAME` file sets the custom domain.

## Local preview

Run `node serve.js` from this folder and open [the local preview](http://localhost:8002/). The server listens on loopback only and supports MP4 byte ranges. Choose a different port with `node serve.js 8010`. No package installation is required.

The site hosts Bebas Neue and Alexandria locally with their licenses in `assets/fonts/`.

## Editing

Selected Work and Events are hidden. To restore a section and its navigation link, set `showWork` or `showEvents` to `true` in `build.js` and run `node build.js`.

- Edit the bio, GitHub username, projects, events, talks and books in `content/`. A GitHub project without a `repo` field appears in the archive as text.
- Edit `page.html` for the layout, hero, advisory copy, navigation and social links. Edit `experience.html` for the résumé and `booking.html` for the calendar link used in the header, About section and footer.
- After editing content or HTML templates, run `node build.js`. Commit the generated `index.html` and `content.js` alongside their sources. GitHub Pages serves the generated files directly.
- The browser loads `styles.css` and `site.js` for the main page. The project index, experience, events and books have section-specific styles and scripts. Changes to these files need just a refresh.
- The hero loops the full original recording from `assets/videos/bg.mp4`. It fades into `assets/images/loop-start.jpg` during the empty final seconds. Reduced motion starts with a still poster. Project recordings load when opened.
- The site works locally without an internet connection. External destinations and optional public star counts in the GitHub archive require internet access.
