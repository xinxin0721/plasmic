import { Matcher } from "@/wab/client/components/view-common";
import { filterTeamMembers } from "@/wab/client/components/dashboard/TeamMemberList";
import type {
  ApiPermission,
  TeamMember,
  UserId,
} from "@/wab/shared/ApiSchema";

function makeUserMember(
  email: string,
  firstName: string | null,
  lastName: string | null
): TeamMember {
  return {
    type: "user",
    id: `user-${email}` as UserId,
    email,
    firstName,
    lastName,
    avatarUrl: null,
    needsIntroSplash: false,
    extraData: null,
    needsSurvey: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    createdById: null,
    updatedById: null,
    deletedById: null,
    lastActive: new Date(),
    projectsCreated: 0,
  };
}

function makeEmailMember(email: string): TeamMember {
  return {
    type: "email",
    email,
  };
}

function makePerm(
  email: string,
  accessLevel: ApiPermission["accessLevel"],
  opts: { withUser?: boolean } = {}
): ApiPermission {
  const withUser = opts.withUser ?? true;
  return {
    id: `perm-${email}`,
    projectId: null,
    workspaceId: null,
    teamId: null,
    userId: null,
    email,
    user: withUser
      ? {
          id: `user-${email}` as UserId,
          email,
          firstName: null,
          lastName: null,
          avatarUrl: null,
          needsIntroSplash: false,
          extraData: null,
          needsSurvey: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
          createdById: null,
          updatedById: null,
          deletedById: null,
        }
      : null,
    accessLevel,
  };
}

describe("filterTeamMembers", () => {
  const members: TeamMember[] = [
    makeUserMember("alice@example.com", "Alice", "Smith"),
    makeUserMember("bob@example.com", "Bob", "Jones"),
    makeEmailMember("charlie@example.com"),
  ];

  const perms: ApiPermission[] = [
    makePerm("alice@example.com", "owner"),
    makePerm("bob@example.com", "editor"),
    // charlie has no perm -> "none" role
  ];

  it("returns all members when no search and filter is 'all'", () => {
    const matcher = new Matcher("");
    const result = filterTeamMembers(members, perms, matcher, "all");
    expect(result).toHaveLength(3);
  });

  it("returns all members when filter is null", () => {
    const matcher = new Matcher("");
    const result = filterTeamMembers(members, perms, matcher, null);
    expect(result).toHaveLength(3);
  });

  it("filters by search query matching full name", () => {
    const matcher = new Matcher("Alice");
    const result = filterTeamMembers(members, perms, matcher, "all");
    expect(result).toHaveLength(1);
    expect(result[0].email).toBe("alice@example.com");
  });

  it("filters by search query matching email", () => {
    const matcher = new Matcher("charlie@");
    const result = filterTeamMembers(members, perms, matcher, "all");
    expect(result).toHaveLength(1);
    expect(result[0].email).toBe("charlie@example.com");
  });

  it("filters by role", () => {
    const matcher = new Matcher("");
    const result = filterTeamMembers(members, perms, matcher, "editor");
    expect(result).toHaveLength(1);
    expect(result[0].email).toBe("bob@example.com");
  });

  it("filters by 'none' role (members without perms)", () => {
    const matcher = new Matcher("");
    const result = filterTeamMembers(members, perms, matcher, "none");
    expect(result).toHaveLength(1);
    expect(result[0].email).toBe("charlie@example.com");
  });

  it("returns empty when search + role filter match nobody", () => {
    // Search matches Alice, but role filter is "editor" (Alice is owner)
    const matcher = new Matcher("Alice");
    const result = filterTeamMembers(members, perms, matcher, "editor");
    expect(result).toHaveLength(0);
  });

  it("returns empty when search matches nobody", () => {
    const matcher = new Matcher("nonexistent");
    const result = filterTeamMembers(members, perms, matcher, "all");
    expect(result).toHaveLength(0);
  });

  it("returns empty when role filter matches nobody", () => {
    const matcher = new Matcher("");
    const result = filterTeamMembers(members, perms, matcher, "viewer");
    expect(result).toHaveLength(0);
  });

  it("returns empty for empty members array", () => {
    const matcher = new Matcher("");
    const result = filterTeamMembers([], perms, matcher, "all");
    expect(result).toHaveLength(0);
  });

  it("combines search and role filter (intersection)", () => {
    // Search "example" matches all 3, role "owner" narrows to Alice only
    const matcher = new Matcher("example");
    const result = filterTeamMembers(members, perms, matcher, "owner");
    expect(result).toHaveLength(1);
    expect(result[0].email).toBe("alice@example.com");
  });
});
