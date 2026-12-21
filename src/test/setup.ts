import '@testing-library/jest-dom';

// jsdom does not implement scrollTo/scrollBy on Element — several components
// (e.g. carousels) call these for manual and autoplay scrolling. Stub them so
// tests can render and interact with those components without crashing.
if (typeof Element !== 'undefined' && !Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo() {};
}
if (typeof Element !== 'undefined' && !Element.prototype.scrollBy) {
  Element.prototype.scrollBy = function scrollBy() {};
}
