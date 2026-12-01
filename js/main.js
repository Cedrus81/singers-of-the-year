'use strict';

/**
 * One entry of the global `singers` array from singers-data.js.
 * @typedef {Object} Singer
 * @property {number} id
 * @property {string} name
 * @property {'female' | 'male'} gender
 * @property {number} year - Birth year.
 * @property {string} description - Biography text, may contain Wikipedia footnote markers like "[1]".
 * @property {string} pic - Image URL.
 */

/**
 * Decides whether a singer appears under a filter.
 * @callback SingerFilter
 * @param {Singer} singer
 * @returns {boolean}
 */


/* ==========================================================================
   Constants
   ========================================================================== */

const CARD_IMAGE_SIZE = 200;
const AGE_THRESHOLD = 30;

const READ_MORE_LABEL = 'קרא עוד';
const READ_LESS_LABEL = 'הצג פחות';

/** Gendered Hebrew words for the birth-year line on each card. */
const BIRTH_LINE_WORDS = {
    female: { born: 'נולדה', age: 'בת' },
    male: { born: 'נולד', age: 'בן' },
};


/* ==========================================================================
   Helpers
   ========================================================================== */

/**
 * Strips Wikipedia-style footnote markers such as "[1]" or "[12]".
 * @param {string} text
 * @returns {string}
 */
const removeFootnoteMarkers = (text) => text.replace(/\[\d+\]/g, '');

/**
 * Age by calendar year only (current year minus birth year), ignoring the birthday.
 * @param {number} birthYear
 * @param {number} [currentYear] - Defaults to this year.
 * @returns {number}
 */
const calculateAge = (birthYear, currentYear = new Date().getFullYear()) => currentYear - birthYear;

/**
 * @param {Singer} singer
 * @param {'female' | 'male'} gender
 * @returns {boolean}
 */
const hasGender = (singer, gender) => singer.gender === gender;

/** @type {SingerFilter} Under 30 means younger than 30; 30 itself counts as over 30. */
const isUnder30 = (singer) => calculateAge(singer.year) < AGE_THRESHOLD;


/* ==========================================================================
   Cards
   ========================================================================== */

/**
 * Expands or collapses a card's description with a height animation.
 * Height is animated between the clamped CSS height and the measured full height.
 * The line clamp is restored only after collapsing finishes, so the text stays whole while shrinking.
 * @param {HTMLElement} article - The card; carries the `expanded` class while open.
 * @param {HTMLParagraphElement} description - The paragraph whose height animates.
 * @param {HTMLButtonElement} toggleButton - The "read more" button; its label and aria-expanded follow the state.
 */
function toggleDescription(article, description, toggleButton) {
    const isExpanding = !article.classList.contains('expanded');

    if (isExpanding) {
        article.classList.add('expanded');
        description.style.height = `${description.scrollHeight}px`;
    } else {
        description.style.height = '';
        description.addEventListener('transitionend', () => {
            const wasReexpanded = description.style.height !== '';
            if (!wasReexpanded) {
                article.classList.remove('expanded');
            }
        }, { once: true });
    }

    toggleButton.textContent = isExpanding ? READ_LESS_LABEL : READ_MORE_LABEL;
    toggleButton.setAttribute('aria-expanded', String(isExpanding));
}

/**
 * Builds one singer card: name, birth-year line, description, "read more" button and photo.
 * The card is returned detached; the caller inserts it into the page.
 * @param {Singer} singer
 * @returns {HTMLElement} The `<article>` element.
 */
function createSingerCard(singer) {
    const article = document.createElement('article');
    article.classList.add(`singer-${singer.gender}`); // picks the card's accent colour in CSS

    const nameHeading = document.createElement('h2');
    nameHeading.textContent = singer.name;

    const words = BIRTH_LINE_WORDS[singer.gender];
    const birthLine = document.createElement('span');
    birthLine.className = 'singer-meta';
    birthLine.textContent = `${words.born} ב־${singer.year}, ${words.age} ${calculateAge(singer.year)}`;

    const description = document.createElement('p');
    description.textContent = removeFootnoteMarkers(singer.description);

    const toggleButton = document.createElement('button');
    toggleButton.type = 'button';
    toggleButton.className = 'read-more-button';
    toggleButton.textContent = READ_MORE_LABEL;
    toggleButton.setAttribute('aria-expanded', 'false');
    toggleButton.addEventListener('click', () => toggleDescription(article, description, toggleButton));

    const image = document.createElement('img');
    image.src = singer.pic;
    image.alt = singer.name;
    image.width = CARD_IMAGE_SIZE;
    image.height = CARD_IMAGE_SIZE;
    image.loading = 'lazy';

    article.append(nameHeading, birthLine, description, toggleButton, image);
    return article;
}

/**
 * Adds `has-long-description` to every collapsed card whose text is cut off by the line clamp,
 * which makes its "read more" button visible.
 * Overflow can only be measured once the cards are laid out, and changes with card width.
 */
function markLongDescriptions() {
    for (const article of document.querySelectorAll('#singer-cards article:not(.expanded)')) {
        const description = article.querySelector('p');
        const isClipped = description.scrollHeight > description.clientHeight;
        article.classList.toggle('has-long-description', isClipped);
    }
}

/**
 * Replaces the cards in `#singer-cards` with cards for the given singers.
 * @param {Singer[]} singersToShow
 */
function renderSingerCards(singersToShow) {
    const cardsContainer = document.getElementById('singer-cards');
    cardsContainer.replaceChildren(...singersToShow.map(createSingerCard));
    markLongDescriptions();
}


/* ==========================================================================
   Filters
   ========================================================================== */

/**
 * Each filter button's id mapped to the filter it applies.
 * @type {Object<string, SingerFilter>}
 */
const singerFiltersByButtonId = {
    'show-all': () => true,
    'show-female': (singer) => hasGender(singer, 'female'),
    'show-male': (singer) => hasGender(singer, 'male'),
    'show-under-30': isUnder30,
    'show-female-over-30': (singer) => hasGender(singer, 'female') && !isUnder30(singer),
    'show-male-over-30': (singer) => hasGender(singer, 'male') && !isUnder30(singer),
};

/**
 * Marks the active filter button with aria-pressed and shows a result count such as "זמרות (4)".
 * @param {string} activeButtonId - A key of `singerFiltersByButtonId`.
 * @param {number} resultCount
 */
function showActiveFilter(activeButtonId, resultCount) {
    for (const buttonId of Object.keys(singerFiltersByButtonId)) {
        document.getElementById(buttonId).setAttribute('aria-pressed', String(buttonId === activeButtonId));
    }
    const label = document.getElementById(activeButtonId).textContent;
    document.getElementById('result-count').textContent = `${label} (${resultCount})`;
}


/* ==========================================================================
   Startup
   ========================================================================== */

// attach a listener to every filter button
for (const [buttonId, matchesFilter] of Object.entries(singerFiltersByButtonId)) {
    document.getElementById(buttonId).addEventListener('click', () => {
        const matchingSingers = singers.filter(matchesFilter);
        renderSingerCards(matchingSingers);
        showActiveFilter(buttonId, matchingSingers.length);
    });
}

window.addEventListener('resize', markLongDescriptions);

renderSingerCards(singers);
showActiveFilter('show-all', singers.length);
