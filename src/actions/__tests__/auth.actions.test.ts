import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockSignIn, mockAuth, mockFindUnique, mockCreate, mockDelete, mockHash } =
  vi.hoisted(() => ({
    mockSignIn: vi.fn(),
    mockAuth: vi.fn(),
    mockFindUnique: vi.fn(),
    mockCreate: vi.fn(),
    mockDelete: vi.fn(),
    mockHash: vi.fn(async (pw: string) => `hashed:${pw}`),
  }));

vi.mock("next-auth", () => {
  class MockAuthError extends Error {
    type: string;
    constructor(type = "Default") {
      super(type);
      this.type = type;
    }
  }
  return {
    default: vi.fn(),
    AuthError: MockAuthError,
  };
});

vi.mock("@/auth", () => ({
  signIn: mockSignIn,
  auth: mockAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockFindUnique,
      create: mockCreate,
      delete: mockDelete,
    },
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: mockHash,
  },
}));

import { AuthError } from "next-auth";
import {
  loginUserAction,
  registerUserAction,
  deleteAccountAction,
} from "../auth.actions";

describe("auth.actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("loginUserAction", () => {
    it("rejects invalid email or empty password via Zod", async () => {
      const badEmail = await loginUserAction({
        email: "not-an-email",
        password: "secret",
      });
      expect(badEmail.success).toBe(false);
      expect(mockSignIn).not.toHaveBeenCalled();

      const emptyPass = await loginUserAction({
        email: "user@example.com",
        password: "",
      });
      expect(emptyPass.success).toBe(false);
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it("normalizes email and signs in with credentials", async () => {
      mockSignIn.mockResolvedValueOnce(undefined);

      const res = await loginUserAction({
        email: "User@Example.COM",
        password: "password123",
      });

      expect(res).toEqual({ success: true });
      expect(mockSignIn).toHaveBeenCalledWith("credentials", {
        email: "user@example.com",
        password: "password123",
        redirect: false,
      });
    });

    it("returns friendly error on CredentialsSignin", async () => {
      const err = new (AuthError as unknown as new (t: string) => Error)(
        "CredentialsSignin",
      );
      mockSignIn.mockRejectedValueOnce(err);

      const res = await loginUserAction({
        email: "user@example.com",
        password: "wrong",
      });

      expect(res).toEqual({
        success: false,
        error: "Invalid email or password",
      });
    });

    it("rethrows NEXT_REDIRECT errors", async () => {
      mockSignIn.mockRejectedValueOnce({ digest: "NEXT_REDIRECT;/plaza" });

      await expect(
        loginUserAction({ email: "user@example.com", password: "secret" }),
      ).rejects.toEqual({ digest: "NEXT_REDIRECT;/plaza" });
    });
  });

  describe("registerUserAction", () => {
    it("validates short name/password and invalid email", async () => {
      const res = await registerUserAction({
        name: "A",
        email: "user@example.com",
        password: "123",
      });
      expect(res.success).toBe(false);
      expect(mockFindUnique).not.toHaveBeenCalled();
    });

    it("rejects duplicate email", async () => {
      mockFindUnique.mockResolvedValueOnce({ id: "u1" });

      const res = await registerUserAction({
        name: "Viktor",
        email: "Viktor@Example.com",
        password: "password123",
      });

      expect(res).toEqual({
        success: false,
        error: "User with this email already exists",
      });
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("hashes password, normalizes email, and creates user", async () => {
      mockFindUnique.mockResolvedValueOnce(null);
      mockCreate.mockResolvedValueOnce({
        id: "u-new",
        name: "Viktor",
        email: "viktor@example.com",
      });

      const res = await registerUserAction({
        name: "  Viktor  ",
        email: "Viktor@Example.com",
        password: "password123",
      });

      expect(mockHash).toHaveBeenCalledWith("password123", 10);
      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          name: "Viktor",
          email: "viktor@example.com",
          password: "hashed:password123",
        },
        select: { id: true, name: true, email: true },
      });
      expect(res).toEqual({
        success: true,
        message: "Account created successfully!",
        user: {
          id: "u-new",
          name: "Viktor",
          email: "viktor@example.com",
        },
      });
    });
  });

  describe("deleteAccountAction", () => {
    it("returns Unauthorized when no session exists", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const res = await deleteAccountAction();
      expect(res).toEqual({ success: false, error: "Unauthorized" });
      expect(mockDelete).not.toHaveBeenCalled();
    });

    it("deletes user when authenticated", async () => {
      mockAuth.mockResolvedValueOnce({ user: { id: "u-1" } });
      mockDelete.mockResolvedValueOnce({ id: "u-1" });

      const res = await deleteAccountAction();
      expect(mockDelete).toHaveBeenCalledWith({ where: { id: "u-1" } });
      expect(res).toEqual({ success: true });
    });
  });
});
