import { Matcher } from "@/wab/client/components/view-common";
import { ApiPermission, TeamMember } from "@/wab/shared/ApiSchema";
import { fullName } from "@/wab/shared/ApiSchemaUtil";

export function filterTeamMembers(
  members: TeamMember[],
  perms: ApiPermission[],
  query: string,
  roleFilter: string | null
): TeamMember[] {
  const matcher = new Matcher(query);
  return members
    .filter(
      (m) =>
        (m.type === "user" && matcher.matches(fullName(m))) ||
        matcher.matches(m.email)
    )
    .filter((m) => {
      if (roleFilter === "all" || roleFilter == null) {
        return true;
      }
      if (roleFilter === "none") {
        return !perms.some((p) => p.user?.email === m.email);
      }
      return perms.some(
        (p) =>
          (p.user?.email || p?.email) === m.email &&
          p.accessLevel === roleFilter
      );
    });
}
