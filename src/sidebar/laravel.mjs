// Sidebar groups owned by the Laravel section. Edit only the groups in this file.
const item = (label, slug) => ({ label, slug });

export default [
  {
    label: 'Laravel',
    items: [
      {
        label: 'Getting Started',
        items: [
          item('Introduction', 'laravel/overview'),
          item('Installation', 'laravel/installation'),
          item('Configuration', 'laravel/configuration'),
        ],
      },
      {
        label: 'Architecture Concepts',
        items: [
          item('Request Lifecycle', 'laravel/request-lifecycle'),
        ],
      },
      {
        label: 'Digging Deeper',
        items: [
          item('Artisan, Queues & Scheduler', 'laravel/artisan-and-workers'),
          item('Performance Tuning', 'laravel/performance'),
          item('Observability', 'laravel/observability'),
          item('Testing', 'laravel/testing'),
          item('Laravel Octane on PAM', 'laravel/octane'),
        ],
      },
      {
        label: 'Deployment',
        items: [
          item('Deploying Laravel', 'laravel/deployment'),
          item('Production Checklist', 'laravel/production-platform'),
          item('PAM Cloud & Forge', 'laravel/cloud-and-forge'),
          item('Autoscaling', 'laravel/autoscaling'),
        ],
      },
      {
        label: 'Upgrade & Migration',
        items: [
          item('Migrating From FPM or Octane', 'laravel/migrating'),
        ],
      },
      {
        label: 'Packages',
        items: [
          item('Compatibility Matrix', 'laravel/package-matrix'),
          item('Package Certification', 'laravel/package-certification'),
        ],
      },
      {
        label: 'Tooling',
        items: [
          item('MCP Automation', 'laravel/mcp'),
          item('Reference Application', 'laravel/reference-application'),
          item('Benchmarks', 'laravel/benchmarks'),
        ],
      },
      {
        label: 'Reference',
        items: [
          item('Commands & Configuration', 'laravel/api-reference'),
          item('Troubleshooting & FAQ', 'laravel/troubleshooting'),
        ],
      },
    ],
  },
];
