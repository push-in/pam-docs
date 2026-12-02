// Sidebar groups owned by the community section. Edit only the groups in this file.
const item = (label, slug) => ({ label, slug });

export default [
  {
    label: 'Community',
    items: [
      item('Support', 'community/support'),
      item('Code of Conduct', 'community/code-of-conduct'),
      item('Security Policy', 'community/security'),
      item('Writing Documentation', 'community/documentation'),
      item('Roadmap', 'community/roadmap'),
      item('Licensing', 'community/licensing'),
      item('Repository Map', 'project/repository-map'),
    ],
  },
];
