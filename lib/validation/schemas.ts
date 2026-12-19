import { z } from "zod";

// Single source of truth for sign-up password rules. The schema below, the
// server route and the live checklist on the sign-up page all use this list.
// Order matters: the first unmet rule is the one reported as the error.
export const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 8 characters",
    message: "Password must be at least 8 characters",
    test: (p: string) => p.length >= 8,
  },
  {
    id: "upper",
    label: "One uppercase letter",
    message: "Password must include an uppercase letter",
    test: (p: string) => /\p{Lu}/u.test(p),
  },
  {
    id: "lower",
    label: "One lowercase letter",
    message: "Password must include a lowercase letter",
    test: (p: string) => /\p{Ll}/u.test(p),
  },
  {
    id: "number",
    label: "One number",
    message: "Password must include a number",
    test: (p: string) => /\p{N}/u.test(p),
  },
  {
    id: "special",
    label: "One special character",
    message: "Password must include a special character",
    // Not a letter, not a digit, not whitespace.
    test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p),
  },
];

// Shared by sign-up and login: trim and lowercase first, then validate.
export const EMAIL_MESSAGE = "Enter a valid email address, like name@example.com";
export const EmailSchema = z.string().trim().toLowerCase().email(EMAIL_MESSAGE);

export const SignupSchema = z.object({
  email: EmailSchema,
  name: z.string().min(2, "Name must be at least 2 characters"),
  password: PASSWORD_RULES.reduce(
    (schema, rule) => schema.refine(rule.test, rule.message),
    z.string(),
  ),
});

export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, "Password is required"),
});

export const CreateWorkspaceSchema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters"),
  plan: z.enum(["free", "pro", "enterprise"]).default("free"),
});

export const InviteMemberSchema = z.object({
  email: z.string().email("Invalid email address"),
  workspaceId: z.string(),
  role: z.enum(["admin", "editor", "viewer"]),
});

// Body for POST /api/workspaces/[workspaceId]/invites — workspaceId comes from
// the URL path, never the request body.
export const CreateInviteSchema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum(["admin", "editor", "viewer"]),
});

// Body for POST /api/invites/accept.
export const AcceptInviteSchema = z.object({
  token: z.string().min(1, "Invite token is required"),
});

// Body for POST /api/workspaces/[workspaceId]/folders.
export const CreateFolderSchema = z.object({
  name: z.string().min(1, "Folder name is required").trim(),
});

// Body for PATCH /api/workspaces/[workspaceId]/folders/[folderId].
export const RenameFolderSchema = z.object({
  name: z.string().min(1, "Folder name is required").trim(),
});

// Body for POST /api/workspaces/[workspaceId]/folders/[folderId]/documents.
export const CreateDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").trim(),
  content: z.string().default(""),
});

// Body for PATCH /api/workspaces/[workspaceId]/documents/[documentId].
// folderId lets a document be moved between folders within the same workspace.
export const UpdateDocumentSchema = z
  .object({
    title: z.string().min(1, "Title is required").trim().optional(),
    content: z.string().optional(),
    folderId: z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

// Body for POST /api/workspaces/[workspaceId]/search.
export const AskQuestionSchema = z.object({
  question: z.string().min(1, "Question is required").trim(),
});

export type SignupInput = z.infer<typeof SignupSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateWorkspaceInput = z.infer<typeof CreateWorkspaceSchema>;
export type InviteMemberInput = z.infer<typeof InviteMemberSchema>;
export type CreateInviteInput = z.infer<typeof CreateInviteSchema>;
export type AcceptInviteInput = z.infer<typeof AcceptInviteSchema>;
export type CreateFolderInput = z.infer<typeof CreateFolderSchema>;
export type RenameFolderInput = z.infer<typeof RenameFolderSchema>;
export type CreateDocumentInput = z.infer<typeof CreateDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof UpdateDocumentSchema>;
export type AskQuestionInput = z.infer<typeof AskQuestionSchema>;
