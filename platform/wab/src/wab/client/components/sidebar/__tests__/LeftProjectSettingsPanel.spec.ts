import { Matcher } from "@/wab/client/components/view-common";
import {
  getVisibleContextParams,
  matchesGlobalContext,
} from "@/wab/client/components/sidebar/LeftProjectSettingsPanel";
import { ComponentPropOrigin } from "@/wab/shared/core/lang";

// Mock getRealParams to return component.params directly,
// avoiding complex model dependencies (slots, variant groups, states).
jest.mock("@/wab/shared/core/components", () => {
  const actual = jest.requireActual("@/wab/shared/core/components");
  return {
    ...actual,
    getRealParams: (component: any) => component.params,
  };
});

function mockParam(
  name: string,
  opts?: { displayName?: string; origin?: number }
) {
  return {
    variable: { name },
    displayName: opts?.displayName ?? null,
    origin: opts?.origin ?? undefined,
    type: { name: "text" },
    uuid: name,
  } as any;
}

function mockCodeComponent(
  name: string,
  params: any[],
  opts?: { displayName?: string; importName?: string }
) {
  return {
    name,
    type: "code",
    codeComponentMeta: {
      displayName: opts?.displayName ?? null,
      importName: opts?.importName ?? name,
      isContext: true,
      defaultExport: false,
    },
    params,
    variantGroups: [],
    states: [],
  } as any;
}

describe("matchesGlobalContext", () => {
  it("matches component display name", () => {
    const comp = mockCodeComponent("ThemeProvider", [], {
      displayName: "My Theme",
    });
    expect(matchesGlobalContext(new Matcher("Theme"), comp, [])).toBe(true);
  });

  it("matches component name when no display name", () => {
    const comp = mockCodeComponent("ThemeProvider", []);
    expect(matchesGlobalContext(new Matcher("ThemeProvider"), comp, [])).toBe(
      true
    );
  });

  it("matches prop display name", () => {
    const param = mockParam("apiKey", { displayName: "API Key" });
    const comp = mockCodeComponent("MyCtx", [param]);
    expect(matchesGlobalContext(new Matcher("API Key"), comp, [param])).toBe(
      true
    );
  });

  it("matches prop variable name", () => {
    const param = mockParam("primaryColor");
    const comp = mockCodeComponent("MyCtx", [param]);
    expect(
      matchesGlobalContext(new Matcher("primaryColor"), comp, [param])
    ).toBe(true);
  });

  it("matches override key from makeGlobalContextPropName", () => {
    const comp = mockCodeComponent("ThemeProvider", [], {
      importName: "ThemeProvider",
    });
    // makeGlobalContextPropName returns "themeProviderProps"
    expect(
      matchesGlobalContext(new Matcher("themeProviderProps"), comp, [])
    ).toBe(true);
  });

  it("returns true when query is empty", () => {
    const comp = mockCodeComponent("Anything", []);
    expect(matchesGlobalContext(new Matcher(""), comp, [])).toBe(true);
  });

  it("returns false when nothing matches", () => {
    const param = mockParam("color");
    const comp = mockCodeComponent("ThemeProvider", [param], {
      displayName: "My Theme",
      importName: "ThemeProvider",
    });
    expect(
      matchesGlobalContext(new Matcher("nonexistent"), comp, [param])
    ).toBe(false);
  });

  it("matches dependency context the same way as project context", () => {
    const param = mockParam("stripeKey", { displayName: "Stripe Key" });
    const depComp = mockCodeComponent("StripeProvider", [param], {
      displayName: "Stripe",
      importName: "StripeProvider",
    });
    // Match by prop display name
    expect(
      matchesGlobalContext(new Matcher("Stripe Key"), depComp, [param])
    ).toBe(true);
    // Match by override key
    expect(
      matchesGlobalContext(new Matcher("stripeProviderProps"), depComp, [param])
    ).toBe(true);
  });
});

describe("getVisibleContextParams", () => {
  it("includes normal props", () => {
    const param = mockParam("apiKey");
    const comp = mockCodeComponent("Ctx", [param]);
    const result = getVisibleContextParams(comp, { apiKey: "string" }, {});
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(param);
  });

  it("excludes styleScopeClass props", () => {
    const normal = mockParam("color");
    const excluded = mockParam("scope");
    const comp = mockCodeComponent("Ctx", [normal, excluded]);
    const result = getVisibleContextParams(
      comp,
      { color: "string", scope: "styleScopeClass" },
      {}
    );
    expect(result).toEqual([normal]);
  });

  it("excludes themeResetClass props", () => {
    const normal = mockParam("color");
    const excluded = mockParam("reset");
    const comp = mockCodeComponent("Ctx", [normal, excluded]);
    const result = getVisibleContextParams(
      comp,
      { color: "string", reset: "themeResetClass" },
      {}
    );
    expect(result).toEqual([normal]);
  });

  it("excludes themeStyles props", () => {
    const normal = mockParam("color");
    const excluded = mockParam("styles");
    const comp = mockCodeComponent("Ctx", [normal, excluded]);
    const result = getVisibleContextParams(
      comp,
      { color: "string", styles: "themeStyles" },
      {}
    );
    expect(result).toEqual([normal]);
  });

  it("excludes hidden props", () => {
    const normal = mockParam("color");
    const hidden = mockParam("secret");
    const comp = mockCodeComponent("Ctx", [normal, hidden]);
    const result = getVisibleContextParams(
      comp,
      {
        color: { type: "string" },
        secret: { type: "string", hidden: () => true },
      },
      {}
    );
    expect(result).toEqual([normal]);
  });

  it("includes props where hidden returns false", () => {
    const param = mockParam("visible");
    const comp = mockCodeComponent("Ctx", [param]);
    const result = getVisibleContextParams(
      comp,
      { visible: { type: "string", hidden: () => false } },
      {}
    );
    expect(result).toEqual([param]);
  });

  it("excludes ReactHTMLAttributes props", () => {
    const normal = mockParam("color");
    const htmlAttr = mockParam("className", {
      origin: ComponentPropOrigin.ReactHTMLAttributes,
    });
    const comp = mockCodeComponent("Ctx", [normal, htmlAttr]);
    const result = getVisibleContextParams(comp, {}, {});
    expect(result).toEqual([normal]);
  });
});
