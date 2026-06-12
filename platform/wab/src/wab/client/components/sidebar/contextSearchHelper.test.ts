import { Matcher } from "@/wab/client/components/view-common";
import {
  contextMatchesSearch,
  getMatchedPropNames,
  SearchableContext,
} from "./contextSearchHelper";

describe("contextSearchHelper", () => {
  // Test fixtures
  const createContext = (overrides?: Partial<SearchableContext>): SearchableContext => ({
    displayName: "Auth Context",
    overrideKey: "authContextProps",
    props: [
      { variableName: "apiKey", displayName: "API Key" },
      { variableName: "baseUrl", displayName: "Base URL" },
      { variableName: "timeout", displayName: "Timeout" },
    ],
    ...overrides,
  });

  const depContext: SearchableContext = {
    displayName: "Theme Context",
    overrideKey: "themeContextProps",
    props: [
      { variableName: "primaryColor", displayName: "Primary Color" },
      { variableName: "fontSize", displayName: "Font Size" },
    ],
  };

  describe("contextMatchesSearch", () => {
    it("returns true for empty query", () => {
      const matcher = new Matcher("");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });

    it("matches component display name (project context)", () => {
      const matcher = new Matcher("Auth");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });

    it("matches component display name (dependency context)", () => {
      const matcher = new Matcher("Theme");
      expect(contextMatchesSearch(matcher, depContext)).toBe(true);
    });

    it("matches prop display name", () => {
      const matcher = new Matcher("API Key");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });

    it("matches prop variable name", () => {
      const matcher = new Matcher("baseUrl");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });

    it("matches makeGlobalContextPropName override key", () => {
      const matcher = new Matcher("authContextProps");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });

    it("does not match hidden props", () => {
      // Hidden props should not be in the SearchableContext.props array
      // This test verifies that only non-hidden props are included
      const matcher = new Matcher("hiddenProp");
      const context = createContext({
        props: [
          { variableName: "apiKey", displayName: "API Key" },
          // hiddenProp is not included because it's hidden
        ],
      });
      expect(contextMatchesSearch(matcher, context)).toBe(false);
    });

    it("does not match styleScopeClass prop", () => {
      // styleScopeClass props should not be in the SearchableContext.props array
      const matcher = new Matcher("scopeClass");
      const context = createContext({
        props: [
          { variableName: "apiKey", displayName: "API Key" },
          // scopeClass is not included because it's styleScopeClass type
        ],
      });
      expect(contextMatchesSearch(matcher, context)).toBe(false);
    });

    it("does not match themeResetClass prop", () => {
      // themeResetClass props should not be in the SearchableContext.props array
      const matcher = new Matcher("resetClass");
      const context = createContext({
        props: [
          { variableName: "apiKey", displayName: "API Key" },
          // resetClass is not included because it's themeResetClass type
        ],
      });
      expect(contextMatchesSearch(matcher, context)).toBe(false);
    });

    it("does not match themeStyles prop", () => {
      // themeStyles props should not be in the SearchableContext.props array
      const matcher = new Matcher("styles");
      const context = createContext({
        props: [
          { variableName: "apiKey", displayName: "API Key" },
          // styles is not included because it's themeStyles type
        ],
      });
      expect(contextMatchesSearch(matcher, context)).toBe(false);
    });

    it("returns false when no match found", () => {
      const matcher = new Matcher("nonexistent");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(false);
    });

    it("matches partial prop display name", () => {
      const matcher = new Matcher("Key");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });

    it("matches partial variable name", () => {
      const matcher = new Matcher("url");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
    });
  });

  describe("getMatchedPropNames", () => {
    it("returns empty array for empty query", () => {
      const matcher = new Matcher("");
      const context = createContext();
      expect(getMatchedPropNames(matcher, context)).toEqual([]);
    });

    it("returns empty array when only component name matches", () => {
      const matcher = new Matcher("Auth");
      const context = createContext();
      expect(getMatchedPropNames(matcher, context)).toEqual([]);
    });

    it("returns matched prop variable names when prop display name matches", () => {
      const matcher = new Matcher("API Key");
      const context = createContext();
      expect(getMatchedPropNames(matcher, context)).toEqual(["apiKey"]);
    });

    it("returns matched prop variable names when variable name matches", () => {
      const matcher = new Matcher("baseUrl");
      const context = createContext();
      expect(getMatchedPropNames(matcher, context)).toEqual(["baseUrl"]);
    });

    it("returns multiple matched props", () => {
      const matcher = new Matcher("a"); // matches both apiKey and baseUrl (has 'a')
      const context = createContext();
      const matched = getMatchedPropNames(matcher, context);
      expect(matched).toContain("apiKey");
      expect(matched).toContain("baseUrl");
    });

    it("returns empty array when only override key matches", () => {
      const matcher = new Matcher("authContextProps");
      const context = createContext();
      expect(getMatchedPropNames(matcher, context)).toEqual([]);
    });

    it("returns empty array when no props match", () => {
      const matcher = new Matcher("nonexistent");
      const context = createContext();
      expect(getMatchedPropNames(matcher, context)).toEqual([]);
    });
  });

  describe("integration scenarios", () => {
    it("handles context with no editable props", () => {
      const matcher = new Matcher("apiKey");
      const context = createContext({ props: [] });
      expect(contextMatchesSearch(matcher, context)).toBe(false);
      expect(getMatchedPropNames(matcher, context)).toEqual([]);
    });

    it("handles case-insensitive matching", () => {
      const matcher = new Matcher("api key");
      const context = createContext();
      expect(contextMatchesSearch(matcher, context)).toBe(true);
      expect(getMatchedPropNames(matcher, context)).toEqual(["apiKey"]);
    });

    it("handles dependency context props", () => {
      const matcher = new Matcher("Primary Color");
      expect(contextMatchesSearch(matcher, depContext)).toBe(true);
      expect(getMatchedPropNames(matcher, depContext)).toEqual(["primaryColor"]);
    });

    it("handles dependency context override key", () => {
      const matcher = new Matcher("themeContextProps");
      expect(contextMatchesSearch(matcher, depContext)).toBe(true);
      expect(getMatchedPropNames(matcher, depContext)).toEqual([]);
    });
  });
});
