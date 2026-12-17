// Ambiente dos testes (jsdom): APIs do navegador que o jsdom não tem e que as telas usam.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false, media: query, onchange: null,
    addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  }) as MediaQueryList;
}
if (typeof window !== 'undefined' && !window.scrollTo.toString().includes('noop')) {
  // O jsdom avisa "not implemented" a cada scrollTo; as telas chamam ao trocar de aba.
  window.scrollTo = function noop() {} as typeof window.scrollTo;
}
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = function noop() {};
