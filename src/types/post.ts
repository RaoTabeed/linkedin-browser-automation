export interface Post {
  topic: string;

  content: string;

  imagePrompt?: string;

  imagePath?: string;

  account?: number;

  status?:
    | "pending"
    | "post-generated"
    | "image-generated"
    | "scheduled"
    | "linkedin-scheduled"
    | "posted"
    | "failed";

  generatedAt?: number;

  scheduledAt?: number;

  scheduledDate?: string;

  linkedinStatus?:
    | "pending"
    | "scheduled"
    | "dry-run"
    | "failed"
    | "posted";

  linkedinScheduledAt?: number;

  linkedinScheduledDate?: string;

  linkedinScheduledOn?: number;

  linkedinFailedAt?: number;

  linkedinError?: string;

  lastDryRunAt?: number;
}