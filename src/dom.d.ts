// Los tipos de Cloudflare traen su propio `Element` y tapan estos métodos del navegador.
interface Element {
  append(...nodes: (Node | string)[]): void;
  prepend(...nodes: (Node | string)[]): void;
  before(...nodes: (Node | string)[]): void;
  after(...nodes: (Node | string)[]): void;
}
