type Attributes = Record<string, string | number | boolean>;
type Child = Node | string | false | null | undefined;

/**
 * Creates an element with its attributes and children.
 * Text always goes in as text, never as HTML, so it is safe for what people write.
 */
export function el<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  attributes: Attributes = {},
  ...children: Child[]
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== false) element.setAttribute(name, value === true ? "" : String(value));
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}
