export interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

export interface DatabaseError extends ApiError {
  details?: string;
  hint?: string;
}

export interface SupabaseError extends DatabaseError {
  details: string;
  hint?: string;
  code: string;
}