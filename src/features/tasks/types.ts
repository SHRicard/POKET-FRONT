export interface TaskChanges {
  text: string;
  /** ISO timestamp, or `null` to clear the due date. */
  due_date_time: string | null;
}
