import { ApiPermission, TeamMember } from "@/wab/shared/ApiSchema";
import { filterTeamMembers } from "./team-member-utils";

function makeUserMember(
  email: string,
  firstName: string,
  lastName: string
): TeamMember {
  return {
    type: "user",
    id: email as any,
    email,
    firstName,
    lastName,
    avatarUrl: null,
    needsIntroSplash: false,
    extraData: null,
    needsSurvey: false,
    lastActive: new Date().toISOString(),
    projectsCreated: 0,
  } as TeamMember;
}

function makeEmailMember(email: string): TeamMember {
  return { type: "email", email } as TeamMember;
}

function makePerm(email: string, accessLevel: string): ApiPermission {
  return {
    id: `perm-${email}`,
    projectId: null,
    workspaceId: null,
    teamId: null,
    userId: null,
    email,
    user: { email } as any,
    accessLevel,
  } as ApiPermission;
}

const alice = makeUserMember("alice@example.com", "Alice", "Wang");
const bob = makeUserMember("bob@example.com", "Bob", "Smith");
const carol = makeUserMember("carol@example.com", "Carol", "Jones");
const pendingInvite = makeEmailMember("dave@example.com");

const members: TeamMember[] = [alice, bob, carol, pendingInvite];

const perms: ApiPermission[] = [
  makePerm("alice@example.com", "owner"),
  makePerm("bob@example.com", "editor"),
  makePerm("carol@example.com", "viewer"),
  // dave has no permission entry
];

describe("filterTeamMembers", () => {
  describe("basic filtering", () => {
    it("returns all members when no filters are active", () => {
      const result = filterTeamMembers(members, perms, "", "all");
      expect(result).toHaveLength(4);
    });

    it("filters by search query matching name", () => {
      const result = filterTeamMembers(members, perms, "Alice", "all");
      expect(result).toHaveLength(1);
      expect(result[0].email).toBe("alice@example.com");
    });

    it("filters by search query matching email", () => {
      const result = filterTeamMembers(members, perms, "bob@", "all");
      expect(result).toHaveLength(1);
      expect(result[0].email).toBe("bob@example.com");
    });

    it("filters by role", () => {
      const result = filterTeamMembers(members, perms, "", "owner");
      expect(result).toHaveLength(1);
      expect(result[0].email).toBe("alice@example.com");
    });

    it("filters email-only members by email search", () => {
      const result = filterTeamMembers(members, perms, "dave", "all");
      expect(result).toHaveLength(1);
      expect(result[0].email).toBe("dave@example.com");
    });
  });

  describe("combined search + role filter yielding empty results", () => {
    it("returns empty when search matches but role does not", () => {
      // Alice matches "Alice" but is owner, not editor
      const result = filterTeamMembers(members, perms, "Alice", "editor");
      expect(result).toHaveLength(0);
    });

    it("returns empty when role matches but search does not", () => {
      // Bob is editor but "xyz" matches no one
      const result = filterTeamMembers(members, perms, "xyz", "editor");
      expect(result).toHaveLength(0);
    });

    it("returns empty when neither search nor role match any member", () => {
      const result = filterTeamMembers(members, perms, "nonexistent", "viewer");
      expect(result).toHaveLength(0);
    });
  });

  describe("none role filter", () => {
    it("returns members with no permission entry", () => {
      const result = filterTeamMembers(members, perms, "", "none");
      expect(result).toHaveLength(1);
      expect(result[0].email).toBe("dave@example.com");
    });

    it("returns empty when search + none role has no match", () => {
      // Alice has a permission, so none filter excludes her
      const result = filterTeamMembers(members, perms, "Alice", "none");
      expect(result).toHaveLength(0);
    });
  });

  describe("null role filter", () => {
    it("treats null role filter same as all", () => {
      const result = filterTeamMembers(members, perms, "", null);
      expect(result).toHaveLength(4);
    });
  });
});
