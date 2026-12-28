(function () {
  "use strict";

  function formatDate(value) {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en", {
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(date);
  }

  function getBookDetailLink(book) {
    return `books/${encodeURIComponent(book.id)}.html`;
  }

  function getCoverSrc(book) {
    return book.cover || book.fallbackCover || "images/book-placeholder-1.svg";
  }

  function getCoverFallback(book) {
    return book.fallbackCover || "images/book-placeholder-1.svg";
  }

  function releaseDatePill(book) {
    const releaseDate = formatDate(book.releaseDate);
    return releaseDate ? `<li class="pill">${releaseDate}</li>` : "";
  }

  function orderPill(book) {
    return book.seriesOrderLabel ? `<li class="pill">${window.Affiliate.escapeHtml(book.seriesOrderLabel)}</li>` : "";
  }

  function purchaseButton(book, buttonText) {
    return book.amazonLink
      ? window.Affiliate.createAffiliateButton(book.amazonLink, buttonText)
      : '<p class="form-note stack-top">Amazon link pending for this title.</p>';
  }

  const seriesLinks = {
    "Grumpy Chef Series": "books/grumpy-chef-series.html",
    "Love is Wating Series": "books/love-is-wating-series.html",
    "Hope Ranch Series": "books/hope-ranch-series.html",
    "Mesquite Ridge Series": "books/mesquite-ridge-series.html",
    "Mystic Falls Cozy Mysteries": "books/mystic-falls-cozy-mysteries.html"
  };

  const seriesBanners = {
    "Hope Ranch Series": {
      src: "images/series/hope-ranch-banner.jpg",
      alt: "Hope Ranch Series banner",
      width: 1024,
      height: 595
    },
    "Mystic Falls Cozy Mysteries": {
      src: "images/series/mystic-falls-banner.jpg",
      alt: "Mystic Falls Cozy Mysteries banner",
      width: 1024,
      height: 341
    }
  };

  function seriesHeading(group) {
    const title = window.Affiliate.escapeHtml(group.series);
    const link = seriesLinks[group.series];
    return link ? `<a href="${link}">${title}</a>` : title;
  }

  function seriesBreadcrumb(book) {
    const series = window.Affiliate.escapeHtml(book.series);
    const link = seriesLinks[book.series];
    return link ? `<a href="${link}">${series}</a>` : series;
  }

  function seriesBanner(group) {
    const banner = seriesBanners[group.series];
    if (!banner) return "";

    return `
      <img class="book-series-banner" src="${window.Affiliate.escapeHtml(banner.src)}" alt="${window.Affiliate.escapeHtml(banner.alt)}" loading="lazy" width="${banner.width}" height="${banner.height}">
    `;
  }

  function bookCard(book, options = {}) {
    const buttonText = options.buttonText || "Buy on Amazon";
    const detailLink = getBookDetailLink(book);
    const coverSrc = getCoverSrc(book);
    const coverFallback = getCoverFallback(book);
    const displayTitle = options.useFeaturedLabel && book.featuredLabel ? book.featuredLabel : book.title;
    const displayLink = options.useFeaturedUrl && book.featuredUrl ? book.featuredUrl : detailLink;
    const detailLinkText = options.useFeaturedUrl && book.featuredUrl ? "View series page" : "Read book details";
    const metaList = options.hideMeta
      ? ""
      : `<ul class="meta-list" aria-label="Book details">
            <li class="pill">${window.Affiliate.escapeHtml(book.genre)}</li>
            ${orderPill(book)}
            ${releaseDatePill(book)}
          </ul>`;

    return `
      <article class="book-card fade-in" data-genre="${window.Affiliate.escapeHtml(book.genre)}" data-title="${window.Affiliate.escapeHtml(displayTitle)}">
        <div class="book-body">
          ${metaList}
          <h3><a href="${displayLink}">${window.Affiliate.escapeHtml(displayTitle)}</a></h3>
          <a class="book-card-cover-link" href="${displayLink}" aria-label="${window.Affiliate.escapeHtml(detailLinkText)} for ${window.Affiliate.escapeHtml(displayTitle)}">
            <img class="book-cover" src="${window.Affiliate.escapeHtml(coverSrc)}" alt="Cover for ${window.Affiliate.escapeHtml(displayTitle)}" loading="lazy" width="480" height="720" onerror="this.onerror=null; this.src='${window.Affiliate.escapeHtml(coverFallback)}';">
          </a>
          <p>${window.Affiliate.escapeHtml(book.description)}</p>
          <ul class="tag-list" aria-label="Book themes">
            ${book.tags.map((tag) => `<li>${window.Affiliate.escapeHtml(tag)}</li>`).join("")}
          </ul>
          <a class="book-detail-link" href="${displayLink}">${detailLinkText}</a>
          ${purchaseButton(book, buttonText)}
        </div>
      </article>
    `;
  }

  function groupBooksBySeries(books) {
    return books.reduce((groups, book) => {
      let group = groups.find((item) => item.series === book.series);
      if (!group) {
        group = { series: book.series, books: [] };
        groups.push(group);
      }
      group.books.push(book);
      return groups;
    }, []);
  }

  function renderBookGroups(books) {
    return groupBooksBySeries(books).map((group) => `
      <section class="book-series-group fade-in">
        <div class="book-series-heading">
          <h3>${seriesHeading(group)}</h3>
          <p>${group.books.length} ${group.books.length === 1 ? "title" : "titles"} in reading order.</p>
        </div>
        ${seriesBanner(group)}
        <div class="card-grid book-grid">
          ${[...group.books].sort((a, b) => (a.seriesOrder ?? 999) - (b.seriesOrder ?? 999)).map((book) => bookCard(book)).join("")}
        </div>
      </section>
    `).join("");
  }

  function populateGenreFilter(books) {
    const filter = document.querySelector("[data-book-filter]");
    if (!filter) return;

    const genres = [...new Set(books.map((book) => book.genre))].sort();
    filter.innerHTML = '<option value="all">All genres</option>' + genres.map((genre) => (
      `<option value="${window.Affiliate.escapeHtml(genre)}">${window.Affiliate.escapeHtml(genre)}</option>`
    )).join("");
  }

  function renderBooks(books, selector, options = {}) {
    const target = document.querySelector(selector);
    if (!target) return;

    const list = options.featuredOnly ? books.filter((book) => book.featured) : books;
    target.innerHTML = list.map((book) => bookCard(book, options)).join("");
    window.Site.initRevealAnimations();
  }

  function initBookSearch(books) {
    const search = document.querySelector("[data-book-search]");
    const filter = document.querySelector("[data-book-filter]");
    const target = document.querySelector("[data-books-grid]");
    const authorTabs = Array.from(document.querySelectorAll("[data-author-tab]"));
    const authorSubline = document.querySelector("[data-author-tab-subline]");
    if (!target) return;

    const authorSublines = {
      "Mia Hope": "Clean and Wholesome Romance.",
      "Lucy Wren": "Cozy Mysteries."
    };
    let activeAuthor = authorTabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.authorTab || "";

    function booksForActiveAuthor() {
      return activeAuthor ? books.filter((book) => book.author === activeAuthor) : books;
    }

    function updateGenreOptions(authorBooks) {
      if (!filter) return;

      const currentValue = filter.value || "all";
      populateGenreFilter(authorBooks);
      const values = Array.from(filter.options).map((option) => option.value);
      filter.value = values.includes(currentValue) ? currentValue : "all";
    }

    function updateAuthorSubline() {
      if (!authorSubline) return;
      authorSubline.textContent = authorSublines[activeAuthor] || "";
    }

    function applyFilters() {
      const query = (search && search.value ? search.value : "").toLowerCase().trim();
      const genre = filter && filter.value ? filter.value : "all";
      const authorBooks = booksForActiveAuthor();
      const filtered = authorBooks.filter((book) => {
        const matchesQuery = !query || `${book.title} ${book.description} ${book.genre} ${book.tags.join(" ")}`.toLowerCase().includes(query);
        const matchesGenre = genre === "all" || book.genre === genre;
        return matchesQuery && matchesGenre;
      });

      target.innerHTML = filtered.length
        ? renderBookGroups(filtered)
        : `<p class="empty-state">No ${window.Affiliate.escapeHtml(activeAuthor || "selected author")} books match that search yet. Try a different keyword or genre.</p>`;
      window.Site.initRevealAnimations();
    }

    authorTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        activeAuthor = tab.dataset.authorTab || "";
        authorTabs.forEach((item) => {
          const isActive = item === tab;
          item.classList.toggle("is-active", isActive);
          item.setAttribute("aria-selected", String(isActive));
        });
        updateAuthorSubline();
        updateGenreOptions(booksForActiveAuthor());
        applyFilters();
      });
    });

    if (search) search.addEventListener("input", applyFilters);
    if (filter) filter.addEventListener("change", applyFilters);
    updateAuthorSubline();
    updateGenreOptions(booksForActiveAuthor());
    applyFilters();
  }

  function renderBookDetail(books) {
    const panel = document.querySelector("[data-book-detail]");
    if (!panel) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("book");
    const book = books.find((item) => item.id === id);
    if (!book) return;

    panel.classList.add("is-visible");
    const listing = document.querySelector("[data-book-listing]");
    if (listing) listing.hidden = true;
    const releaseDate = formatDate(book.releaseDate);
    const coverSrc = getCoverSrc(book);
    const coverFallback = getCoverFallback(book);
    panel.innerHTML = `
      <p class="breadcrumb"><a href="index.html">Home</a> &gt; <a href="books.html">Books</a> &gt; ${seriesBreadcrumb(book)} &gt; ${window.Affiliate.escapeHtml(book.title)}</p>
      <div class="split-grid">
        <img class="book-cover" src="${window.Affiliate.escapeHtml(coverSrc)}" alt="Cover for ${window.Affiliate.escapeHtml(book.title)}" loading="eager" width="480" height="720" onerror="this.onerror=null; this.src='${window.Affiliate.escapeHtml(coverFallback)}';">
        <div>
          <p class="eyebrow">${window.Affiliate.escapeHtml(book.genre)}</p>
          <h2>${window.Affiliate.escapeHtml(book.title)}</h2>
          <p class="lead">${window.Affiliate.escapeHtml(book.subtitle)}</p>
          ${releaseDate ? `<p><strong>Release date:</strong> ${releaseDate}</p>` : ""}
          <p>${window.Affiliate.escapeHtml(book.longDescription)}</p>
          <div class="reviews" aria-label="Reviews for ${window.Affiliate.escapeHtml(book.title)}">
            ${book.reviews.map((review) => `
              <blockquote>
                <p>"${window.Affiliate.escapeHtml(review.quote)}"</p>
                <cite>${window.Affiliate.escapeHtml(review.source)}</cite>
              </blockquote>
            `).join("")}
          </div>
          <div class="card-grid">
            ${book.purchaseOptions.map((option) => window.Affiliate.createAffiliateButton(option.url, `Buy ${option.label} on Amazon`)).join("")}
          </div>
        </div>
      </div>
    `;
    panel.scrollIntoView({ block: "start" });
  }

  function injectBookSchema(books) {
    window.Site.injectJsonLd("schema-books", {
      "@context": "https://schema.org",
      "@graph": books.map((book) => ({
        "@type": "Book",
        "name": book.title,
        "description": book.description,
        "genre": book.genre,
        "datePublished": book.releaseDate,
        "author": {
          "@type": "Person",
          "name": book.author
        },
        "publisher": {
          "@type": "Organization",
          "name": "Lucy Nell Publishing"
        },
        "url": `https://www.lucynellpublishing.com/books/${book.id}.html`
      }))
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.Site.fetchJson("data/books.json?v=20261228-banner-order")
      .then((books) => {
        renderBooks(books, "[data-featured-books]", { featuredOnly: true, useFeaturedLabel: true, useFeaturedUrl: true, hideMeta: true, buttonText: "Explore on Amazon" });
        populateGenreFilter(books);
        initBookSearch(books);
        renderBookDetail(books);
        injectBookSchema(books);
      })
      .catch(() => {
        document.querySelectorAll("[data-featured-books], [data-books-grid]").forEach((target) => {
          target.innerHTML = '<p class="empty-state">Book data could not be loaded. Please check data/books.json.</p>';
        });
      });
  });
})();
