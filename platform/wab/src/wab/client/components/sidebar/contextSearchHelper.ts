import { Matcher } from "@/wab/client/components/view-common";

/**
 * A prop that can be searched in the global contexts settings panel.
 */
export interface SearchableContextProp {
  variableName: string;
  displayName: string;
}

/**
 * Data structure representing a searchable global context.
 * Built from a TplComponent + StudioCtx in LeftProjectSettingsPanel.
 */
export interface SearchableContext {
  /** Component display name (from getComponentDisplayName) */
  displayName: string;
  /** Override key from makeGlobalContextPropName() */
  overrideKey: string;
  /** Editable props (excluding hidden, styleScopeClass, themeResetClass, themeStyles) */
  props: SearchableContextProp[];
}

/**
 * Returns true if the context matches the search query.
 * Matches against: display name, override key, and prop display/variable names.
 */
export function contextMatchesSearch(
  matcher: Matcher,
  context: SearchableContext
): boolean {
  if (!matcher.hasQuery()) {
    return true;
  }

  if (matcher.matches(context.displayName)) {
    return true;
  }

  if (matcher.matches(context.overrideKey)) {
    return true;
  }

  return context.props.some(
    (prop) =>
      matcher.matches(prop.displayName) || matcher.matches(prop.variableName)
  );
}

/**
 * Returns the list of prop variable names that matched the search query.
 * Only checks prop display names and variable names (not component name or override key).
 * Returns empty array if no props matched or if there's no query.
 */
export function getMatchedPropNames(
  matcher: Matcher,
  context: SearchableContext
): string[] {
  if (!matcher.hasQuery()) {
    return [];
  }

  return context.props
    .filter(
      (prop) =>
        matcher.matches(prop.displayName) || matcher.matches(prop.variableName)
    )
    .map((prop) => prop.variableName);
}
