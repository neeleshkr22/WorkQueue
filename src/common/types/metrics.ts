// worker and queue stats
export interface Metrics {
  totalJobsInQueue: number;
  jobsProcessing: number;
  jobsDone: number;
  jobsFailed: number;
  jobsInDeadLetter: number;
  uptime: number;
  lastUpdated: Date;
}

// api response format for metrics
export interface MetricsSummary {
  total_jobs_in_queue: number;
  jobs_processing: number;
  jobs_done: number;
  jobs_failed: number;
  jobs_in_dead_letter: number;
  uptime_ms: number;
  last_updated: string;
}
