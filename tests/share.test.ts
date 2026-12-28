import { afterEach, describe, expect, it, vi } from "vitest";
import { share } from "../src/share";

interface FakeElement {
  id: string;
  tagName: string;
  type: string;
  readOnly: boolean;
  value: string;
  textContent: string;
  style: { cssText: string };
  children: FakeElement[];
  attributes: Record<string, string>;
  focused: boolean;
  selected: boolean;
  setAttribute: (name: string, value: string) => void;
  append: (...nodes: FakeElement[]) => void;
  remove: () => void;
  addEventListener: (event: string, listener: () => void) => void;
  focus: () => void;
  select: () => void;
}

/** Crea un DOM mínimo en memoria para probar el aviso y el respaldo manual en Node. */
function installFakeDom() {
  const byId = new Map<string, FakeElement>();
  const bodyChildren: FakeElement[] = [];

  const createElement = (tagName: string): FakeElement => {
    const el: FakeElement = {
      id: "",
      tagName,
      type: "",
      readOnly: false,
      value: "",
      textContent: "",
      style: { cssText: "" },
      children: [],
      attributes: {},
      focused: false,
      selected: false,
      setAttribute(name, value) {
        this.attributes[name] = value;
      },
      append(...nodes) {
        this.children.push(...nodes);
      },
      remove() {
        if (this.id) byId.delete(this.id);
        const index = bodyChildren.indexOf(this);
        if (index !== -1) bodyChildren.splice(index, 1);
      },
      addEventListener() {},
      focus() {
        this.focused = true;
      },
      select() {
        this.selected = true;
      },
    };
    return el;
  };

  const fakeDocument = {
    createElement,
    getElementById(id: string) {
      return byId.get(id) ?? null;
    },
    body: {
      append(...nodes: FakeElement[]) {
        for (const node of nodes) {
          if (node.id) byId.set(node.id, node);
          bodyChildren.push(node);
        }
      },
    },
  };

  vi.stubGlobal("document", fakeDocument);
  vi.stubGlobal("window", {
    setTimeout: vi.fn(),
  });

  return { byId, bodyChildren };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const SAMPLE = {
  title: "Quema el Viejo",
  text: "Sumate a armar el viejo",
  url: "https://quemaelviejo.example/v/abc123",
};

describe("share", () => {
  it("usa el menú nativo cuando navigator.share está disponible", async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const writeTextMock = vi.fn();

    vi.stubGlobal("navigator", {
      share: shareMock,
      canShare: vi.fn().mockReturnValue(true),
      clipboard: { writeText: writeTextMock },
    });

    const result = await share(SAMPLE);

    expect(result).toBe("shared");
    expect(shareMock).toHaveBeenCalledWith(SAMPLE);
    expect(writeTextMock).not.toHaveBeenCalled();
  });

  it("no muestra error ni copia al portapapeles si el usuario cancela el menú", async () => {
    const abortError = new Error("Share cancelled");
    abortError.name = "AbortError";

    const shareMock = vi.fn().mockRejectedValue(abortError);
    const writeTextMock = vi.fn();
    const { bodyChildren } = installFakeDom();

    vi.stubGlobal("navigator", {
      share: shareMock,
      clipboard: { writeText: writeTextMock },
    });

    const result = await share(SAMPLE);

    expect(result).toBe("cancelled");
    expect(writeTextMock).not.toHaveBeenCalled();
    expect(bodyChildren).toHaveLength(0);
  });

  it("copia el link y muestra 'Link copiado' cuando no existe navigator.share", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    const { byId } = installFakeDom();

    vi.stubGlobal("navigator", {
      clipboard: { writeText: writeTextMock },
    });

    const result = await share(SAMPLE);

    expect(result).toBe("copied");
    expect(writeTextMock).toHaveBeenCalledWith(SAMPLE.url);
    expect(byId.get("qev-share-toast")?.textContent).toBe("Link copiado");
    expect(byId.get("qev-share-manual")).toBeUndefined();
  });

  it("muestra el link seleccionado para copiar a mano si el portapapeles falla", async () => {
    const writeTextMock = vi.fn().mockRejectedValue(new Error("Permission denied"));
    const { byId } = installFakeDom();

    vi.stubGlobal("navigator", {
      clipboard: { writeText: writeTextMock },
    });

    const result = await share(SAMPLE);

    expect(result).toBe("manual");
    expect(byId.get("qev-share-toast")).toBeUndefined();

    const box = byId.get("qev-share-manual");
    const input = box?.children.find((child) => child.tagName === "input");
    expect(input?.readOnly).toBe(true);
    expect(input?.value).toBe(SAMPLE.url);
    expect(input?.focused).toBe(true);
    expect(input?.selected).toBe(true);
  });
});
