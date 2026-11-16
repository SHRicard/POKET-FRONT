export const BYTES_PER_MB = 1024 * 1024;

/** Maximum page size accepted by the backend (`?limit=`). */
export const MAX_PAGE_SIZE = 100;

/** Interval used to poll the backend while a recording pipeline step is `queued` or `processing`. */
export const PROCESSING_POLL_INTERVAL_MS = 4000;
