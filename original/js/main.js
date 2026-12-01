'use strict';

const CARD_IMAGE_SIZE = 200;
const AGE_THRESHOLD = 30;

const READ_MORE_LABEL = 'קרא עוד';
const READ_LESS_LABEL = 'הצג פחות';

function removeFootnoteMarkers(text) {
    return text.replace(/\[\d+\]/g, '');
}

// Height is animated between the clamped CSS height and the measured full height.
// The line clamp is restored only after collapsing finishes, so the text stays whole while shrinking.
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

function createSingerCard(singer) {
    const article = document.createElement('article');

    const nameHeading = document.createElement('h2');
    nameHeading.textContent = singer.name;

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

    article.append(nameHeading, description, toggleButton, image);
    return article;
}

// Overflow can only be measured once the cards are laid out, and changes with card width.
function markLongDescriptions() {
    for (const article of document.querySelectorAll('#singer-cards article:not(.expanded)')) {
        const description = article.querySelector('p');
        const isClipped = description.scrollHeight > description.clientHeight;
        article.classList.toggle('has-long-description', isClipped);
    }
}

function renderSingerCards(singersToShow) {
    const cardsContainer = document.getElementById('singer-cards');
    cardsContainer.replaceChildren(...singersToShow.map(createSingerCard));
    markLongDescriptions();
}

function calculateAge(birthYear, currentYear = new Date().getFullYear()) {
    return currentYear - birthYear;
}

const hasGender = (singer, gender) => singer.gender === gender;
const isUnder30 = (singer) => calculateAge(singer.year) < AGE_THRESHOLD;

const singerFiltersByButtonId = {
    'show-all': () => true,
    'show-female': (singer) => hasGender(singer, 'female'),
    'show-male': (singer) => hasGender(singer, 'male'),
    'show-under-30': isUnder30,
    'show-female-over-30': (singer) => hasGender(singer, 'female') && !isUnder30(singer),
    'show-male-over-30': (singer) => hasGender(singer, 'male') && !isUnder30(singer),
};

for (const [buttonId, matchesFilter] of Object.entries(singerFiltersByButtonId)) {
    document.getElementById(buttonId).addEventListener('click', () => {
        renderSingerCards(singers.filter(matchesFilter));
    });
}

window.addEventListener('resize', markLongDescriptions);

renderSingerCards(singers);
