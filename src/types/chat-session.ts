export interface ChatSession {
  account: number;

  chatUrl?: string;

  imagesGeneratedThisWeek: number;

  styleInitialized: boolean;

  lastGenerationDate?: string;
}