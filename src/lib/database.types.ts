export type ProjectRow = {
  id: string;
  title: string;
  category: string;
  summary: string;
  highlights: string[];
  tags: string[];
  link_url: string | null;
  image_url: string | null;
  sort_order: number;
  published: boolean;
  created_at: string;
};

export type ExperienceRow = {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
  sort_order: number;
  published: boolean;
  created_at: string;
};

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: ProjectRow;
        Insert: Omit<ProjectRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<ProjectRow, 'id' | 'created_at'>>;
        Relationships: [];
      };
      experiences: {
        Row: ExperienceRow;
        Insert: Omit<ExperienceRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<ExperienceRow, 'id' | 'created_at'>>;
        Relationships: [];
      };
      portfolio_admins: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
