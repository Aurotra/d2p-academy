export interface EducationInvoiceRow {
  id: string;
  storage_path: string;
  original_filename: string;
  batch_label: string | null;
  detected_name: string | null;
  parent_id: string | null;
  matched_profile_id: string | null;
  recipient_email: string | null;
  match_status: "matched" | "unmatched" | "ambiguous";
  match_note: string | null;
  emailed_at: string | null;
  email_error: string | null;
  created_at: string;
}

export interface InvoiceParentOption {
  id: string;
  fullName: string;
  email: string | null;
}
