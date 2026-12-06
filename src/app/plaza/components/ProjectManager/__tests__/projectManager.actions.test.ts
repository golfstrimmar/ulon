import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  mockAuth,
  mockFolderFindMany,
  mockFolderFindFirst,
  mockFolderCreate,
  mockFolderUpdateMany,
  mockFolderDeleteMany,
  mockProjectCreate,
  mockProjectFindFirst,
  mockProjectUpdateMany,
  mockProjectDeleteMany,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockFolderFindMany: vi.fn(),
  mockFolderFindFirst: vi.fn(),
  mockFolderCreate: vi.fn(),
  mockFolderUpdateMany: vi.fn(),
  mockFolderDeleteMany: vi.fn(),
  mockProjectCreate: vi.fn(),
  mockProjectFindFirst: vi.fn(),
  mockProjectUpdateMany: vi.fn(),
  mockProjectDeleteMany: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    folder: {
      findMany: mockFolderFindMany,
      findFirst: mockFolderFindFirst,
      create: mockFolderCreate,
      updateMany: mockFolderUpdateMany,
      deleteMany: mockFolderDeleteMany,
    },
    project: {
      create: mockProjectCreate,
      findFirst: mockProjectFindFirst,
      updateMany: mockProjectUpdateMany,
      deleteMany: mockProjectDeleteMany,
    },
  },
}));

import {
  getFoldersAction,
  createFolderAction,
  renameFolderAction,
  deleteFolderAction,
  saveProjectAction,
  loadProjectAction,
  updateProjectAction,
  deleteProjectAction,
} from "../projectManager.actions";

describe("projectManager.actions (DB save & load)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("blocks unauthenticated DB reads and writes", async () => {
    mockAuth.mockResolvedValue(null);

    const foldersRes = await getFoldersAction();
    expect(foldersRes.success).toBe(false);
    expect(foldersRes.error).toContain("Unauthorized");

    const saveRes = await saveProjectAction({
      name: "Test",
      folderId: "f1",
      htmlJson: [],
    });
    expect(saveRes.success).toBe(false);
    expect(saveRes.error).toContain("Unauthorized");

    const loadRes = await loadProjectAction("p1");
    expect(loadRes.success).toBe(false);
    expect(loadRes.error).toContain("Unauthorized");
  });

  it("reads folders and projects for current user and serializes dates", async () => {
    const now = new Date("2026-12-06T12:00:00.000Z");
    mockFolderFindMany.mockResolvedValueOnce([
      {
        id: "f1",
        name: "Landing",
        createdAt: now,
        updatedAt: now,
        projects: [
          {
            id: "p1",
            name: "Hero",
            createdAt: now,
            updatedAt: now,
          },
        ],
      },
    ]);

    const res = await getFoldersAction();
    expect(res.success).toBe(true);
    expect(mockFolderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1" } }),
    );
    expect(res.folders).toEqual([
      {
        id: "f1",
        name: "Landing",
        createdAt: "2026-12-06T12:00:00.000Z",
        updatedAt: "2026-12-06T12:00:00.000Z",
        projects: [
          {
            id: "p1",
            name: "Hero",
            createdAt: "2026-12-06T12:00:00.000Z",
            updatedAt: "2026-12-06T12:00:00.000Z",
          },
        ],
      },
    ]);
  });

  it("creates folder with duplicate and empty-name guards", async () => {
    const emptyRes = await createFolderAction("   ");
    expect(emptyRes).toEqual({
      success: false,
      error: "Folder name is required",
    });

    mockFolderFindFirst.mockResolvedValueOnce({ id: "f-dup" });
    const dupRes = await createFolderAction("Existing");
    expect(dupRes).toEqual({
      success: false,
      error: "Folder with this name already exists",
    });

    mockFolderFindFirst.mockResolvedValueOnce(null);
    mockFolderCreate.mockResolvedValueOnce({
      id: "f-new",
      name: "NewSite",
      projects: [],
    });
    const okRes = await createFolderAction("  NewSite  ");
    expect(okRes.success).toBe(true);
    expect(mockFolderCreate).toHaveBeenCalledWith({
      data: { name: "NewSite", userId: "user-1" },
      include: { projects: true },
    });
  });

  it("validates ownership and saves project snapshot to DB", async () => {
    const badTree = await saveProjectAction({
      name: "Proj",
      folderId: "f1",
      htmlJson: { not: "array" },
    });
    expect(badTree).toEqual({
      success: false,
      error: "Invalid project tree format",
    });

    mockFolderFindFirst.mockResolvedValueOnce(null);
    const foreignFolder = await saveProjectAction({
      name: "Proj",
      folderId: "foreign-f",
      htmlJson: [],
    });
    expect(foreignFolder).toEqual({
      success: false,
      error: "Target folder not found",
    });

    mockFolderFindFirst.mockResolvedValueOnce({ id: "f1", userId: "user-1" });
    mockProjectCreate.mockResolvedValueOnce({
      id: "p-created",
      name: "My Hero",
      folderId: "f1",
    });

    const saved = await saveProjectAction({
      name: "  My Hero  ",
      folderId: "f1",
      htmlJson: [{ tag: "section", class: "hero", style: "", children: [] }],
      scss: ".hero { color: red; }",
      js: "console.log(1);",
    });

    expect(saved.success).toBe(true);
    expect(mockProjectCreate).toHaveBeenCalledWith({
      data: {
        name: "My Hero",
        folderId: "f1",
        userId: "user-1",
        htmlJson: [{ tag: "section", class: "hero", style: "", children: [] }],
        scss: ".hero { color: red; }",
        js: "console.log(1);",
      },
    });
  });

  it("loads, updates, renames, and deletes only user-owned records", async () => {
    mockProjectFindFirst.mockResolvedValueOnce(null);
    const missing = await loadProjectAction("p-missing");
    expect(missing).toEqual({ success: false, error: "Project not found" });

    const updatedAt = new Date("2026-12-06T15:00:00.000Z");
    mockProjectFindFirst.mockResolvedValueOnce({
      id: "p1",
      name: "Header",
      folderId: "f1",
      htmlJson: [{ tag: "header", class: "hdr", style: "", children: [] }],
      scss: ".hdr {}",
      js: "",
      updatedAt,
    });
    const loaded = await loadProjectAction("p1");
    expect(loaded.success).toBe(true);
    expect(loaded.project?.updatedAt).toBe("2026-12-06T15:00:00.000Z");

    mockProjectUpdateMany.mockResolvedValueOnce({ count: 0 });
    const updateMissing = await updateProjectAction("p-missing", { name: "X" });
    expect(updateMissing).toEqual({
      success: false,
      error: "Project not found",
    });

    mockProjectUpdateMany.mockResolvedValueOnce({ count: 1 });
    const updateOk = await updateProjectAction("p1", {
      name: "  Header v2  ",
      scss: ".hdr { padding: 8px; }",
    });
    expect(updateOk).toEqual({ success: true });

    mockProjectDeleteMany.mockResolvedValueOnce({ count: 1 });
    expect(await deleteProjectAction("p1")).toEqual({ success: true });

    mockFolderUpdateMany.mockResolvedValueOnce({ count: 1 });
    expect(await renameFolderAction("f1", "Renamed")).toEqual({
      success: true,
    });

    mockFolderDeleteMany.mockResolvedValueOnce({ count: 1 });
    expect(await deleteFolderAction("f1")).toEqual({ success: true });
  });
});
