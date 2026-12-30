/* ============================================================
   PORTFOLIO INTERACTIVITY (v3 — redesigned site)
   Fixes: all element references are declared BEFORE any function
   that uses them (the previous version referenced scrollTopBtn
   inside onScroll() before its const declaration, which threw a
   ReferenceError and silently killed every feature below it).

   Features:
   - Mobile hamburger menu (Escape closes it)
   - Dark/light mode toggle (light default, localStorage persistence)
   - Navbar scrolled state + active-link highlighting
   - Stats counters — values DERIVED from live page data (no hardcoded
     numbers: counts project cards, unique project tech tags, dev
     skill domains and design cards, so they update with the content)
   - Typewriter hero tagline
   - Case study modal (focus restore) + lightbox
   - Contact form thank-you message
   - Scroll-to-top button
   ============================================================ */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  /* ---------- Element references (declared FIRST) ---------- */
  const root = document.documentElement;
  const hamburger = document.getElementById("hamburger");
  const navMenu = document.getElementById("nav-menu");
  const navLinks = document.querySelectorAll(".nav-link");
  const themeToggle = document.getElementById("theme-toggle");
  const themeIcon = document.getElementById("theme-icon");
  const themeToggleDesktop = document.getElementById("theme-toggle-desktop");
  const themeIconDesktop = themeToggleDesktop ? themeToggleDesktop.querySelector("i") : null;
  const navbar = document.getElementById("navbar");
  const sections = document.querySelectorAll("section[id]");
  // Sub-pages (projects.html, designs.html) carry their own key so the
  // matching nav item stays highlighted instead of the scroll position.
  const pageKey = document.body.dataset.page || "home";
  const typewriterEl = document.getElementById("typewriter");
  const modal = document.getElementById("case-study-modal");
  const modalCategory = document.getElementById("modal-category");
  const modalTitle = document.getElementById("modal-title");
  const modalImage = document.getElementById("modal-image");
  const modalImageTrigger = document.getElementById("modal-image-trigger");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxClose = document.getElementById("lightbox-close");
  const contactForm = document.getElementById("contact-form");
  const formSuccess = document.getElementById("form-success");
  const scrollTopBtn = document.getElementById("scroll-top");

  /* ----------------------------------------------------------
     1. MOBILE HAMBURGER MENU
     ---------------------------------------------------------- */
  const navOverlay = document.getElementById("nav-overlay");

  let savedScrollY = 0;

  function closeMobileMenu() {
    navMenu.classList.remove("open");
    hamburger.classList.remove("open");
    navOverlay.classList.remove("active");
    hamburger.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
    window.scrollTo(0, savedScrollY);
  }

  function openMobileMenu() {
    savedScrollY = window.scrollY;
    navMenu.classList.add("open");
    hamburger.classList.add("open");
    navOverlay.classList.add("active");
    hamburger.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
  }

  // Hamburger click
  hamburger.addEventListener("click", (e) => {
    e.stopPropagation();
    if (navMenu.classList.contains("open")) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  });

  // Click overlay to close
  navOverlay.addEventListener("click", closeMobileMenu);

  // Click outside to close
  document.addEventListener("click", (e) => {
    if (navMenu.classList.contains("open")) {
      const isHamburger = hamburger.contains(e.target);
      const isNavMenu = navMenu.contains(e.target);
      const isOverlay = navOverlay.contains(e.target);
      if (!isHamburger && !isNavMenu && !isOverlay) {
        closeMobileMenu();
      }
    }
  });

  // Close on nav link click
  navLinks.forEach((link) =>
    link.addEventListener("click", closeMobileMenu),
  );

  // Close on Escape key (keyboard accessibility)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navMenu.classList.contains("open")) {
      closeMobileMenu();
    }
  });

  /* ----------------------------------------------------------
     2. DARK / LIGHT MODE TOGGLE
        - Light theme is the default on first visit (Section 14)
        - localStorage overrides the default once toggled
     ---------------------------------------------------------- */
  const STORAGE_KEY = "portfolio-theme";

  function applyTheme(theme, save) {
    root.setAttribute("data-theme", theme);
    const iconClass = theme === "dark" ? "fa-solid fa-moon" : "fa-solid fa-sun";
    themeIcon.className = iconClass;
    if (themeIconDesktop) themeIconDesktop.className = iconClass;
    if (save) localStorage.setItem(STORAGE_KEY, theme);
  }

  // Saved choice wins; otherwise start light.
  const savedTheme = localStorage.getItem(STORAGE_KEY);
  applyTheme(savedTheme || "light", false);

  // Toggle button: saves the choice so it persists across visits
  function toggleTheme() {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next, true);
  }
  themeToggle.addEventListener("click", toggleTheme);
  if (themeToggleDesktop) themeToggleDesktop.addEventListener("click", toggleTheme);

  /* ----------------------------------------------------------
     3. NAVBAR: SCROLLED STATE + ACTIVE LINK + SCROLL-TOP VISIBILITY
     ---------------------------------------------------------- */
  // The nav links to the section anchors, e.g. "#about" on the home page
  // and "index.html#about" on the sub-pages. Only the hash identifies the
  // section, so compare hashes instead of whole hrefs.
  function navHash(link) {
    return (link.getAttribute("href") || "").split("#")[1] || "";
  }

  function onScroll() {
    const scrollPos = window.scrollY;

    navbar.classList.toggle("scrolled", scrollPos > 40);

    let currentId = pageKey;

    if (pageKey === "home") {
      currentId = "home";
      sections.forEach((section) => {
        if (scrollPos >= section.offsetTop - 120) currentId = section.id;
      });

      // On tall viewports the final nav-linked section may never cross the
      // offset threshold before the page ends — pin the highlight to it then.
      if (scrollPos + window.innerHeight >= document.documentElement.scrollHeight - 8) {
        const navIds = new Set(
          Array.from(navLinks).map((l) => navHash(l)),
        );
        for (let i = sections.length - 1; i >= 0; i -= 1) {
          if (navIds.has(sections[i].id)) {
            currentId = sections[i].id;
            break;
          }
        }
      }
    }

    navLinks.forEach((link) =>
      link.classList.toggle("active", navHash(link) === currentId),
    );

    scrollTopBtn.classList.toggle("visible", scrollPos > 500);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll(); // set initial state

  /* ----------------------------------------------------------
     STATISTIC TARGETS — computed from the live page data.
     Nothing is hardcoded: add or remove a project, tech tag,
     skill domain or design card and the numbers follow.
     ---------------------------------------------------------- */
  const statTargets = (() => {
    const uniqueTags = new Set(
      Array.from(document.querySelectorAll(".project-card .tech-tags .tag"))
        .map((tag) => tag.textContent.trim().toLowerCase())
        .filter(Boolean),
    );
    return {
      projects: document.querySelectorAll(".project-card").length,
      technologies: uniqueTags.size,
      domains: document.querySelectorAll(".skill-col[data-dev-domain]").length,
      design: document.querySelectorAll(".design-card").length,
    };
  })();

  /* ----------------------------------------------------------
     4. STATS COUNTERS — count up when scrolled into view
     ---------------------------------------------------------- */
  if ("IntersectionObserver" in window) {
    const statObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const counter = entry.target;
          const target = statTargets[counter.dataset.stat] || 0;
          const duration = 1400;
          const start = performance.now();

          (function tick(now) {
            const progress = Math.min(
              ((now || performance.now()) - start) / duration,
              1,
            );
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out
            counter.textContent = Math.round(eased * target);
            if (progress < 1) requestAnimationFrame(tick);
          })();

          observer.unobserve(counter);
        });
      },
      { threshold: 0.6 },
    );
    document
      .querySelectorAll(".stat-number")
      .forEach((el) => statObserver.observe(el));
  } else {
    // Very old browser fallback: show the final numbers immediately
    document.querySelectorAll(".stat-number").forEach((el) => {
      el.textContent = statTargets[el.dataset.stat] || 0;
    });
  }

  /* ----------------------------------------------------------
     6. TYPEWRITER EFFECT — hero tagline (home page only)
     ---------------------------------------------------------- */
  const phrases = [
    "Building database-driven web applications with Python and Flask.",
    "Creating practical systems for businesses and organizations.",
    "Designing clean interfaces backed by solid data architecture.",
  ];
  let phraseIndex = 0;
  let charIndex = 0;
  let deleting = false;

  function runTypewriter() {
    const phrase = phrases[phraseIndex];
    typewriterEl.textContent = phrase.slice(0, charIndex);

    let delay = deleting ? 28 : 55;

    if (!deleting && charIndex === phrase.length) {
      delay = 3200; // pause when sentence is complete
      deleting = true;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length; // loop phrases
      delay = 400;
    } else {
      charIndex += deleting ? -1 : 1;
    }
    setTimeout(runTypewriter, delay);
  }

  if (typewriterEl) runTypewriter();

  /* ----------------------------------------------------------
     7. CASE STUDY MODAL
     Detailed problem/solution content lives here so the project
     cards stay compact (Sections 6–9). All facts are taken from
     the existing portfolio content — nothing invented.
     ---------------------------------------------------------- */
  const caseStudies = {
    pos: {
      category: "Web Development · Database Design",
      title: "Restaurant Point of Sale System",
      image: "assets/Restaurant POS Desktop and mobile showcase.png",
      alt: "Restaurant Point of Sale System dashboard screenshot",
      body: `
        <h4>Overview</h4>
        <p>A full-featured POS system built with Python Flask and PostgreSQL for small-to-medium
           restaurants, covering orders, inventory, reporting and billing.</p>
        <h4>Problem</h4>
        <p>Small and medium restaurants often rely on manual order tracking, paper-based
           records, and disconnected inventory management. This leads to order errors,
           stock discrepancies, and difficulty tracking daily sales.</p>
        <h4>Solution</h4>
        <p>A web-based point-of-sale system that centralizes order entry, tracks inventory
           in real time, generates sales reports, and produces PDF invoices, all in one
           application built for daily restaurant operations.</p>
        <h4>My Role</h4>
        <p>Designed the normalized database schema, developed the front end with Bootstrap,
           implemented role-based authentication (cashier/admin), and built PDF invoice generation.</p>
        <h4>Key Features</h4>
        <ul>
          <li>Order entry &amp; management with live status tracking</li>
          <li>Real-time inventory updates on every sale</li>
          <li>Sales reports &amp; analytics dashboard</li>
          <li>PDF invoice generation</li>
          <li>Cashier/admin role-based access control</li>
        </ul>
        <h4>Challenges &amp; Solutions</h4>
        <p>Concurrency during peak hours was handled with transactional database updates,
           ensuring inventory counts never drift out of sync.</p>
        <h4>Links</h4>
        <p><a href="https://github.com/jaxman25/restaurant-pos" target="_blank" rel="noopener">View on GitHub</a></p>
        <p>Live demo: coming soon</p>
      `,
    },
    localkit: {
      category: "Web Development · Desktop App",
      title: "LocalKit",
      image: "assets/LocalKit Desktop and mobile showcase.png",
      alt: "LocalKit desktop and mobile showcase",
      body: `
        <h4>Overview</h4>
        <p>LocalKit is a private, local-first file tools application for converting and
           processing audio and other files directly on the user's machine, with no uploads.</p>
        <h4>Problem</h4>
        <p>Many file conversion tools require uploading private files to remote servers,
           raising privacy concerns and depending on network speed.</p>
        <h4>Solution</h4>
        <p>A local-first tool that processes files on the device, with a queue for batch
           jobs and a clean, responsive interface for desktop and mobile.</p>
        <h4>My Role</h4>
        <p>Designed and built the interface and the client-side processing workflow,
           including the job queue and responsive layouts.</p>
        <h4>Key Features</h4>
        <ul>
          <li>Local file processing with no uploads</li>
          <li>Job queue with cancel and clear actions</li>
          <li>Responsive desktop and mobile layouts</li>
          <li>Free to use with no tiers or upsells</li>
        </ul>
        <h4>Links</h4>
        <p><a href="https://github.com/jaxman25/LocalKit.git" target="_blank" rel="noopener">View on GitHub</a></p>
        <p>Live demo: coming soon</p>
      `,
    },
    portfolio: {
      category: "Web Development · Portfolio",
      title: "My Portfolio Website",
      image: "assets/My portifolio showcase.png",
      alt: "My portfolio website desktop and mobile showcase",
      body: `
        <h4>Overview</h4>
        <p>A personal portfolio website showcasing my projects, designs, and contact
           information, with light and dark themes and responsive layouts.</p>
        <h4>Problem</h4>
        <p>Needed a central place to present my work, skills, and contact details to
           potential clients and employers.</p>
        <h4>Solution</h4>
        <p>A responsive portfolio site with project case studies, a design gallery,
           contact form, and theme toggle, built with HTML, CSS, and JavaScript.</p>
        <h4>Key Features</h4>
        <ul>
          <li>Project cards with case study modals</li>
          <li>Design gallery with lightbox</li>
          <li>Light and dark themes</li>
          <li>Responsive desktop and mobile layouts</li>
          <li>Contact form via Formspree</li>
        </ul>
        <h4>Links</h4>
        <p><a href="https://github.com/jaxman25/my-portfolio.git" target="_blank" rel="noopener">View on GitHub</a></p>
        <p><a href="https://johnbundiportfolio.netlify.app/" target="_blank" rel="noopener">Live Demo</a></p>
      `,
    },
    madaraka: {
      category: "Graphic Design · Print Design",
      title: "Madaraka Day Intake Poster",
      image: "assets/HAPPY MADARAKA DAY.png",
      alt: "Ndia Technical and Vocational College Madaraka Day intake poster",
      body: `
        <h4>Overview</h4>
        <p>An intake poster for a technical college's May intake, built around Kenya's
           Madaraka Day celebrations and shared digitally as well as in print.</p>
        <h4>Brief</h4>
        <p>Announce the open intake while marking Madaraka Day.</p>
        <h4>Approach</h4>
        <ul>
          <li>National colours and a flag motif for instant recognition</li>
          <li>Two-line masthead so the college name and greeting read first</li>
          <li>Course list split into two columns to keep every programme scannable</li>
          <li>Contact and location details placed in a closing footer band</li>
        </ul>
      `,
    },
    courses: {
      category: "Graphic Design · Print Design",
      title: "Courses Offered Poster",
      image: "assets/School-poster-PNG.png",
      alt: "Ndia Technical and Vocational College courses offered poster",
      body: `
        <h4>Overview</h4>
        <p>A programme poster showing the college campus, its workshops and the full list
           of courses on offer.</p>
        <h4>Brief</h4>
        <p>Show prospective students what is studied on campus and where it is studied.</p>
        <h4>Approach</h4>
        <ul>
          <li>Campus and workshop photography to build confidence in the facilities</li>
          <li>Course list grouped under one heading for quick scanning</li>
          <li>Intake dates and contact details in a high-contrast footer band</li>
          <li>Colour-blocked footer to separate the call to action from the imagery</li>
        </ul>
      `,
    },
    greenharvest: {
      category: "Graphic Design · Branding",
      title: "Green Harvest Product Poster",
      image: "assets/STARTUP COMPANY DESIGN-JPEG.jpg",
      alt: "Green Harvest fruit juice brand poster",
      body: `
        <h4>Overview</h4>
        <p>A brand poster for Green Harvest, a fruit juice line, built around a hero shot
           of the product range.</p>
        <h4>Brief</h4>
        <p>Introduce the juice range with a poster that reads as fresh at a glance.</p>
        <h4>Approach</h4>
        <ul>
          <li>Green and white palette kept consistent with the packaging</li>
          <li>Full-bleed product shot with fruit accents around it</li>
          <li>Four feature badges stacked in a single column</li>
          <li>Tagline band closing the layout at the base</li>
        </ul>
      `,
    },
    businesscard: {
      category: "Graphic Design · Branding",
      title: "JAX Tech Solutions Business Card",
      image: "assets/business-card-2.png",
      alt: "JAX Tech Solutions business card back with contact details and QR code",
      body: `
        <h4>Overview</h4>
        <p>A two-sided business card for JAX Tech Solutions, a web development and digital
           solutions service, used for client meetings and events.</p>
        <h4>Brief</h4>
        <p>Carry the brand colours and the essentials on a standard card that works printed
           and shared as a photo.</p>
        <h4>Approach</h4>
        <ul>
          <li>Deep teal, red and gold palette taken from the logo</li>
          <li>Angular corner shapes framing a clean white field</li>
          <li>Logo and service line on the front; name, role and QR code on the back</li>
          <li>Portrait kept small so the name and role read first</li>
        </ul>
      `,
    },
    talentnight: {
      category: "Graphic Design · Infographic",
      title: "Talent Night 2026 Infographic",
      image: "assets/Innovative_infographic.png",
      alt: "County Youth Council Talent Night 2026 infographic",
      body: `
        <h4>Overview</h4>
        <p>A long-form infographic recapping the County Youth Council's Talent Night 2026
           for attendees, partners and the wider public.</p>
        <h4>Brief</h4>
        <p>Turn the event's results into a summary worth sharing.</p>
        <h4>Approach</h4>
        <ul>
          <li>Dark night-time palette with gold accents to match the event branding</li>
          <li>Three headline figures set in a row so the scale reads immediately</li>
          <li>Impact statement and audience feedback given their own separated blocks</li>
          <li>Event details and contact line in the closing footer band</li>
        </ul>
      `,
    },
  };

  let lastFocused = null; // element to restore focus to when modal closes

  document.querySelectorAll("[data-project], [data-design]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.project || btn.dataset.design;
      const study = caseStudies[key];
      if (!study) return;
      lastFocused = btn;
      modalCategory.textContent = study.category;
      modalTitle.textContent = study.title;
      modalImage.src = study.image;
      modalImage.alt = study.alt;
      modalBody.innerHTML = study.body;
      modal.classList.add("open");
      document.body.classList.add("no-scroll");
      modalClose.focus(); // keyboard users land on the close button
    });
  });

  function closeModal() {
    modal.classList.remove("open");
    document.body.classList.remove("no-scroll");
    if (lastFocused) {
      lastFocused.focus(); // return focus to the Case Study button
      lastFocused = null;
    }
  }

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal(); // click on backdrop closes
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });

  /* ----------------------------------------------------------
     8. LIGHTBOX — full-screen image viewer
     ---------------------------------------------------------- */
  let lastLightboxFocus = null; // element to restore focus to when lightbox closes

  function openLightbox(src, alt) {
    lightboxImg.src = src || modalImage.src;
    lightboxImg.alt = alt || modalImage.alt;
    lightbox.classList.add("open");
    document.body.classList.add("no-scroll");
    lastLightboxFocus = document.activeElement;
    lightboxClose.focus();
  }
  function closeLightbox() {
    lightbox.classList.remove("open");
    // Only remove no-scroll if modal is also closed
    if (!modal.classList.contains("open")) {
      document.body.classList.remove("no-scroll");
    }
    if (lastLightboxFocus) {
      lastLightboxFocus.focus(); // return focus to whatever opened it
      lastLightboxFocus = null;
    }
  }

  modalImageTrigger.addEventListener("click", () => openLightbox());
  modalImageTrigger.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox();
    }
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  /* Design gallery: each poster opens full size in the same lightbox */
  document.querySelectorAll(".design-card").forEach((card) => {
    card.addEventListener("click", () => {
      const img = card.querySelector("img");
      if (img) openLightbox(img.src, img.alt);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
  });

  /* ----------------------------------------------------------
     9. CONTACT FORM — sends to Formspree + thank-you message
        (home page only)
     ---------------------------------------------------------- */
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      const formData = new FormData(contactForm);

      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          body: formData,
          headers: {
            Accept: "application/json",
          },
        });

        if (response.ok) {
          formSuccess.hidden = false;
          contactForm.reset();
          setTimeout(() => (formSuccess.hidden = true), 6000);
        } else {
          alert("Oops! Something went wrong. Please try again.");
        }
      } catch (error) {
        alert("Network error. Please check your connection and try again.");
      }
    });
  }

  /* ----------------------------------------------------------
     10. SCROLL-TO-TOP BUTTON
     ---------------------------------------------------------- */
  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ----------------------------------------------------------
     11. SUB-PAGE BACK BUTTON (projects.html, designs.html)
       Returns to wherever the visitor came from. On a direct
       visit (no referrer) it falls back to the home page.
     ---------------------------------------------------------- */
  const pageBack = document.getElementById("page-back");

  if (pageBack) {
    pageBack.addEventListener("click", () => {
      const isDesigns = document.body.dataset.page === "designs";
      window.location.href = isDesigns ? "index.html#design" : "index.html#projects";
    });
  }
});
