// Sidebar groups owned by the core documentation. Edit only the groups in this file.
const item = (label, slug) => ({ label, slug });

export default [
  {
    label: 'Prologue',
    items: [
      item('Release Notes', 'project/release-notes'),
      item('Upgrade Guide', 'project/upgrade'),
      item('Contribution Guide', 'community/contributing'),
      item('Project Status', 'project/status'),
      {
        label: 'Release Archive',
        collapsed: true,
        items: [
          item('2.2.27', 'project/release-2-2-27'),
          item('2.2.4', 'project/release-2-2-4'),
          item('1.0.2', 'project/release-1-0-2'),
          item('1.0.0', 'project/release-1-0-0'),
          item('0.1.36', 'project/release-0-1-36'),
          item('0.1.35', 'project/release-0-1-35'),
          item('0.1.34', 'project/release-0-1-34'),
          item('0.1.33', 'project/release-0-1-33'),
          item('0.1.26', 'project/release-0-1-26'),
        ],
      },
    ],
  },
  {
    label: 'Getting Started',
    items: [
      item('Introduction', 'introduction'),
      item('Installation', 'getting-started/installation'),
      item('Your First Application', 'getting-started/first-app'),
      item('Configuration', 'getting-started/configuration'),
      item('Directory Structure', 'getting-started/directory-structure'),
      item('The PAM CLI', 'getting-started/cli'),
      item('Choose a Target', 'getting-started/choose-a-target'),
      item('Capability Catalog', 'ecosystem'),
      item('Deployment', 'getting-started/deployment'),
    ],
  },
  {
    label: 'Architecture Concepts',
    items: [
      item('How PAM Works', 'runtime/how-pam-works'),
      item('Request Lifecycle', 'runtime/request-lifecycle'),
      item('Workers & Supervision', 'runtime/cluster-services'),
      item('Memory & State', 'runtime/memory-and-state'),
      item('PHP Runtime Manager', 'runtime/php-runtime-manager'),
      item('Composer Integration', 'runtime/composer'),
      item('Package Commands', 'getting-started/extending-cli'),
    ],
  },
  {
    label: 'The Basics',
    items: [
      item('HTTP Server', 'runtime/http'),
      item('Routing', 'basics/routing'),
      item('Middleware', 'basics/middleware'),
      item('Controllers', 'basics/controllers'),
      item('Requests', 'basics/requests'),
      item('Responses', 'basics/responses'),
      item('Validation', 'basics/validation'),
      item('Error Handling', 'basics/errors'),
      item('Logging', 'basics/logging'),
    ],
  },
  {
    label: 'Digging Deeper',
    items: [
      item('Async I/O', 'runtime/async-io'),
      item('HTTP Client', 'runtime/http-client'),
      item('Concurrency', 'runtime/concurrency'),
      item('Background Tasks', 'runtime/tasks'),
      item('Streams & SSE', 'runtime/streams'),
      item('WebSockets', 'runtime/websockets'),
      item('Database', 'runtime/database'),
      item('Redis', 'runtime/redis'),
      item('Shared Memory & Caching', 'runtime/cache'),
      item('Filesystem & Processes', 'runtime/filesystem'),
      item('Scheduling', 'runtime/scheduling'),
      item('Observability & Diagnostics', 'runtime/observability'),
    ],
  },
  {
    label: 'Operations',
    items: [
      item('Production', 'runtime/production'),
      item('Clustering', 'operations/clustering'),
      item('Declarative Deploys', 'operations/declarative-deploys'),
      item('Process Management', 'operations/process-management'),
      item('Security & Bundle Integrity', 'runtime/security-replay-and-trust'),
      item('Performance & Benchmarks', 'runtime/benchmarks'),
      item('Compatibility', 'runtime/compatibility'),
    ],
  },
  {
    label: 'Reference',
    items: [
      item('CLI Reference', 'reference/cli'),
      item('Configuration Reference', 'reference/configuration'),
      item('Environment Variables', 'reference/environment'),
      item('Error Codes', 'reference/errors'),
    ],
  },
];
