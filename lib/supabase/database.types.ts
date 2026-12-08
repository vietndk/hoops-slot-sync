export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type MatchMode = "roster" | "poll";

export type MatchRow = {
  created_at: string;
  fee_text: string | null;
  id: string;
  location: string | null;
  max_slots: number | null;
  mode: MatchMode;
  notes: string | null;
  poll_option_one: string | null;
  poll_option_two: string | null;
  slug: string;
  start_time: string | null;
  title: string;
};

export type MatchEntryRow = {
  display_name: string;
  id: string;
  match_id: string;
  queue_order: number;
  slot_count: number;
  slot_end: number | null;
  slot_range: string | null;
  slot_start: number | null;
  status: "confirmed" | "waitlist";
};

export type PollVoteRow = {
  display_name: string;
  id: string;
  match_id: string;
  option_number: number;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      matches: {
        Row: MatchRow;
        Insert: {
          created_at?: string;
          fee_text?: string | null;
          id?: string;
          location?: string | null;
          max_slots?: number | null;
          mode: MatchMode;
          notes?: string | null;
          poll_option_one?: string | null;
          poll_option_two?: string | null;
          slug: string;
          start_time?: string | null;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["matches"]["Insert"]>;
        Relationships: [];
      };
      match_entries: {
        Row: MatchEntryRow;
        Insert: {
          display_name: string;
          id?: string;
          match_id: string;
          slot_count: number;
          slot_end?: number | null;
          slot_start?: number | null;
          status: "confirmed" | "waitlist";
        };
        Update: Partial<Database["public"]["Tables"]["match_entries"]["Insert"]>;
        Relationships: [];
      };
      poll_votes: {
        Row: PollVoteRow;
        Insert: {
          display_name: string;
          id?: string;
          match_id: string;
          option_number: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["poll_votes"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      cancel_slots: {
        Args: { p_entry_id: string; p_match_id: string; p_player_token: string };
        Returns: boolean;
      };
      cast_poll_vote: {
        Args: {
          p_display_name: string;
          p_match_id: string;
          p_option_number: number;
          p_player_token: string;
        };
        Returns: PollVoteRow;
      };
      claim_slots: {
        Args: {
          p_display_name: string;
          p_match_id: string;
          p_player_token: string;
          p_slot_count: number;
        };
        Returns: MatchEntryRow;
      };
      create_match: {
        Args: {
          p_fee_text?: string | null;
          p_location?: string | null;
          p_max_slots?: number | null;
          p_mode: MatchMode;
          p_notes?: string | null;
          p_poll_option_one?: string | null;
          p_poll_option_two?: string | null;
          p_slug: string;
          p_start_time?: string | null;
          p_title: string;
        };
        Returns: MatchRow;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
