export type FieldType = 'text' | 'textarea' | 'number' | 'bool' | 'select' | 'datetime' | 'date' | 'image' | 'rich' | 'speakers' | 'series';

export type Field = {
  key: string;
  label: string;
  type?: FieldType;
  help?: string;
  options?: string[];
  required?: boolean;
  section?: string;
  full?: boolean;
  placeholder?: string;
};

export type Resource = {
  key: string;
  label: string;
  singular: string;
  description: string;
  titleKey: string;
  columns: { key: string; label: string; width?: string }[];
  fields: Field[];
  filters?: { key: string; label: string; options: { value: string; label: string }[] }[];
  permission: string;
  publicPath?: (row: any) => string;
};

const statusField = (options: string[], label = 'Status'): Field => ({ key: 'status', label, type: 'select', options, section: 'Settings' });

export const RESOURCES: Record<string, Resource> = {
  members: {
    key: 'members', label: 'Members', singular: 'Member', permission: 'members',
    description: 'Member records, cards, categories and public profiles.',
    titleKey: 'fullName',
    publicPath: (row) => `/members/${row.id}`,
    columns: [
      { key: 'memberNo', label: 'Member ID' },
      { key: 'fullName', label: 'Name' },
      { key: 'position', label: 'Position' },
      { key: 'institution', label: 'Institution' },
      { key: 'category', label: 'Category' },
      { key: 'status', label: 'Status' },
    ],
    filters: [
      { key: 'status', label: 'Status', options: ['pending', 'active', 'suspended', 'expired', 'alumni'].map((value) => ({ value, label: value })) },
      { key: 'category', label: 'Category', options: ['founder', 'executive', 'researcher', 'general', 'volunteer', 'alumni', 'advisor'].map((value) => ({ value, label: value })) },
    ],
    fields: [
      { key: 'fullName', label: 'Full name', required: true, section: 'Profile' },
      { key: 'photoUrl', label: 'Photo', type: 'image', section: 'Profile' },
      { key: 'position', label: 'Position', section: 'Profile' },
      { key: 'institution', label: 'Institution', section: 'Profile' },
      { key: 'bio', label: 'Biography', type: 'textarea', section: 'Profile', full: true },
      { key: 'skills', label: 'Skills (comma separated)', section: 'Profile', full: true },
      { key: 'researchInterests', label: 'Research interests (comma separated)', section: 'Profile', full: true },
      { key: 'publicEmail', label: 'Public email', section: 'Contact' },
      { key: 'emailPublic', label: 'Show email on the public profile', type: 'bool', section: 'Contact' },
      { key: 'phone', label: 'Phone (private)', section: 'Contact' },
      { key: 'githubUrl', label: 'GitHub URL', section: 'Links' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', section: 'Links' },
      { key: 'scholarUrl', label: 'Scholar URL', section: 'Links' },
      { key: 'websiteUrl', label: 'Website URL', section: 'Links' },
      { key: 'category', label: 'Category', type: 'select', options: ['founder', 'executive', 'researcher', 'general', 'volunteer', 'alumni', 'advisor'], section: 'Membership' },
      statusField(['pending', 'active', 'suspended', 'expired', 'alumni']),
      { key: 'joinedOn', label: 'Joined on', type: 'date', section: 'Membership' },
      { key: 'expiresOn', label: 'Valid until', type: 'date', section: 'Membership' },
      { key: 'hidden', label: 'Hide from the public directory', type: 'bool', section: 'Membership' },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Settings' },
    ],
  },
  projects: {
    key: 'projects', label: 'Projects', singular: 'Project', permission: 'projects',
    description: 'Research and engineering projects.',
    titleKey: 'title',
    publicPath: (row) => `/projects/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'domain', label: 'Domain' },
      { key: 'status', label: 'Status' }, { key: 'publish', label: 'Published' },
    ],
    filters: [{ key: 'status', label: 'Status', options: ['planned', 'ongoing', 'completed', 'paused'].map((value) => ({ value, label: value })) }],
    fields: [
      { key: 'title', label: 'Title', required: true, section: 'Content', full: true },
      { key: 'summary', label: 'Short summary', type: 'textarea', section: 'Content', full: true },
      { key: 'description', label: 'Full description', type: 'textarea', section: 'Content', full: true },
      { key: 'domain', label: 'Domain', section: 'Details' },
      statusField(['planned', 'ongoing', 'completed', 'paused']),
      { key: 'startOn', label: 'Start date', type: 'date', section: 'Details' },
      { key: 'endOn', label: 'End date', type: 'date', section: 'Details' },
      { key: 'technologies', label: 'Technologies (comma separated)', section: 'Details', full: true },
      { key: 'leadMemberId', label: 'Lead member ID', help: 'Use the Members page to copy an ID.', section: 'Details' },
      { key: 'imageUrl', label: 'Cover image', type: 'image', section: 'Media', full: true },
      { key: 'githubUrl', label: 'Repository URL', section: 'Links' },
      { key: 'demoUrl', label: 'Demo URL', section: 'Links' },
      { key: 'publish', label: 'Published', type: 'bool', section: 'Settings' },
      { key: 'featured', label: 'Featured', type: 'bool', section: 'Settings' },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Settings' },
    ],
  },
  publications: {
    key: 'publications', label: 'Publications', singular: 'Publication', permission: 'publications',
    description: 'Peer-reviewed papers and conference records.',
    titleKey: 'title',
    publicPath: (row) => `/publications/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'venue', label: 'Venue' },
      { key: 'publishedOn', label: 'Published' }, { key: 'publish', label: 'Published?' },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, section: 'Content', full: true },
      { key: 'authors', label: 'Authors', section: 'Content', full: true },
      { key: 'venue', label: 'Journal or conference', section: 'Content' },
      { key: 'doi', label: 'DOI', section: 'Content' },
      { key: 'publishedOn', label: 'Published on', type: 'date', section: 'Content' },
      { key: 'domain', label: 'Domain', section: 'Content' },
      { key: 'abstract', label: 'Abstract', type: 'textarea', section: 'Content', full: true },
      { key: 'citation', label: 'Citation text', type: 'textarea', section: 'Content', full: true },
      { key: 'externalUrl', label: 'Publisher URL', section: 'Links' },
      { key: 'pdfUrl', label: 'PDF URL', section: 'Links' },
      { key: 'imageUrl', label: 'Image', type: 'image', section: 'Media', full: true },
      { key: 'publish', label: 'Published', type: 'bool', section: 'Settings' },
      { key: 'featured', label: 'Featured', type: 'bool', section: 'Settings' },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Settings' },
    ],
  },
  posts: {
    key: 'posts', label: 'News and blog', singular: 'Post', permission: 'posts',
    description: 'Announcements and blog articles.',
    titleKey: 'title',
    publicPath: (row) => `${row.type === 'news' ? '/news' : '/blog'}/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'type', label: 'Type' },
      { key: 'status', label: 'Status' }, { key: 'createdAt', label: 'Created' },
    ],
    filters: [
      { key: 'type', label: 'Type', options: [{ value: 'news', label: 'News' }, { value: 'blog', label: 'Blog' }] },
      { key: 'status', label: 'Status', options: ['draft', 'review', 'published', 'archived'].map((value) => ({ value, label: value })) },
    ],
    fields: [
      { key: 'type', label: 'Type', type: 'select', options: ['news', 'blog'], required: true, section: 'Content' },
      { key: 'title', label: 'Title', required: true, section: 'Content', full: true },
      { key: 'excerpt', label: 'Excerpt', type: 'textarea', section: 'Content', full: true },
      { key: 'body', label: 'Body', type: 'textarea', section: 'Content', full: true, help: 'Separate paragraphs with a blank line.' },
      { key: 'author', label: 'Author', section: 'Content' },
      { key: 'category', label: 'Category', section: 'Content' },
      { key: 'tags', label: 'Tags (comma separated)', section: 'Content', full: true },
      { key: 'coverUrl', label: 'Cover image', type: 'image', section: 'Media', full: true },
      statusField(['draft', 'review', 'published', 'archived']),
      { key: 'publishAt', label: 'Publish date (UTC)', type: 'datetime', section: 'Settings' },
      { key: 'seoTitle', label: 'SEO title', section: 'SEO', full: true },
      { key: 'seoDescription', label: 'SEO description', type: 'textarea', section: 'SEO', full: true },
      { key: 'featured', label: 'Featured', type: 'bool', section: 'Settings' },
    ],
  },
  agents: {
    key: 'agents', label: 'AI agents', singular: 'Agent', permission: 'agents',
    description: 'AI agent records with honest status labels.',
    titleKey: 'name',
    publicPath: (row) => `/agents/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' },
      { key: 'version', label: 'Version' }, { key: 'status', label: 'Status' }, { key: 'published', label: 'Published' },
    ],
    filters: [{ key: 'status', label: 'Status', options: ['planned', 'in_development', 'beta', 'operational', 'retired'].map((value) => ({ value, label: value })) }],
    fields: [
      { key: 'name', label: 'Name', required: true, section: 'Profile' },
      { key: 'tagline', label: 'Tagline', section: 'Profile', full: true },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Profile', full: true },
      { key: 'category', label: 'Category', type: 'select', options: ['research', 'education', 'productivity', 'healthcare', 'computer-vision', 'nlp', 'data-science', 'automation', 'other'], section: 'Profile' },
      { key: 'capabilities', label: 'Capabilities (comma separated)', section: 'Profile', full: true },
      { key: 'version', label: 'Version', section: 'Status' },
      statusField(['planned', 'in_development', 'beta', 'operational', 'retired']),
      { key: 'integrationStatus', label: 'API status', type: 'select', options: ['none', 'planned', 'connected'], section: 'Status' },
      { key: 'accessUrl', label: 'Private access URL', section: 'Status', full: true },
      { key: 'docs', label: 'Documentation text', type: 'textarea', section: 'Docs', full: true },
      { key: 'docsUrl', label: 'Documentation URL', section: 'Docs' },
      { key: 'developer', label: 'Developer', section: 'Ownership' },
      { key: 'maintainer', label: 'Maintainer', section: 'Ownership' },
      { key: 'logoUrl', label: 'Logo', type: 'image', section: 'Media', full: true },
      { key: 'published', label: 'Published', type: 'bool', section: 'Settings' },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Settings' },
    ],
  },
  webinars: {
    key: 'webinars', label: 'Webinars', singular: 'Webinar', permission: 'webinars',
    description: 'Weekly series sessions, speakers and registrations.',
    titleKey: 'title',
    publicPath: (row) => `/webinars/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'startsAt', label: 'Starts' },
      { key: 'status', label: 'Status' }, { key: 'publish', label: 'Published' },
    ],
    filters: [{ key: 'status', label: 'Status', options: ['draft', 'registration_open', 'upcoming', 'live', 'completed', 'cancelled'].map((value) => ({ value, label: value })) }],
    fields: [
      { key: 'title', label: 'Title', required: true, section: 'Content', full: true },
      { key: 'topic', label: 'Topic', section: 'Content' },
      { key: 'category', label: 'Category', section: 'Content' },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Content', full: true },
      { key: 'startsAt', label: 'Start time (Dhaka time)', type: 'datetime', required: true, section: 'Schedule', help: 'Type the clock time in Dhaka. The site shows the same time to visitors.' },
      { key: 'endsAt', label: 'End time (Dhaka time)', type: 'datetime', section: 'Schedule' },
      { key: 'timezone', label: 'Time zone shown on the page', placeholder: 'Asia/Dhaka', section: 'Schedule' },
      { key: 'durationMin', label: 'Length in minutes (60 = one hour)', type: 'number', section: 'Schedule' },
      { key: 'seriesId', label: 'Part of a series', type: 'series', section: 'Schedule', help: 'Sets the “every Saturday at 8:00 PM” line on the public page. Edit names and times under Webinar series.' },
      { key: 'registrationDeadline', label: 'Registration closes (Dhaka time)', type: 'datetime', section: 'Schedule', help: 'Leave empty to keep registration open until the session starts.' },
      statusField(['draft', 'registration_open', 'upcoming', 'live', 'completed', 'cancelled']),
      { key: 'capacity', label: 'Number of seats (0 = no limit)', type: 'number', section: 'Settings', help: 'The page shows how many seats are left.' },
      { key: 'fee', label: 'Fee in BDT (0 = free)', type: 'number', section: 'Settings', help: 'Above zero, the form asks for a bKash or Nagad TrxID and you confirm the payment.' },
      { key: 'meetingUrl', label: 'Join link', section: 'Links', full: true },
      { key: 'recordingUrl', label: 'Recording link', section: 'Links', full: true },
      { key: 'posterUrl', label: 'Poster', type: 'image', section: 'Media', full: true },
      { key: 'speakerIds', label: 'Who speaks', type: 'speakers', section: 'Speakers', full: true, help: 'Pick the speakers shown on the public page. Add people under Speakers first.' },
      { key: 'certificateEnabled', label: 'Issue certificates', type: 'bool', section: 'Settings' },
      { key: 'publish', label: 'Published', type: 'bool', section: 'Settings' },
    ],
  },
  series: {
    key: 'series', label: 'Webinar series', singular: 'Series', permission: 'webinars',
    description: 'The repeating slot: name, weekday and start time shown on every session.',
    titleKey: 'name',
    columns: [
      { key: 'name', label: 'Name' }, { key: 'weekday', label: 'Day' },
      { key: 'startTime', label: 'Start (BD)' }, { key: 'timezone', label: 'Time zone' }, { key: 'active', label: 'Active' },
    ],
    fields: [
      { key: 'name', label: 'Series name', required: true, section: 'Series', full: true },
      { key: 'weekday', label: 'Weekday (0 = Sunday, 6 = Saturday)', type: 'number', section: 'Series' },
      { key: 'startTime', label: 'Start time (BD, 24-hour)', placeholder: '20:00', section: 'Series', help: 'Bangladesh time (UTC+6). The public page shows this as 8:00 PM.' },
      { key: 'timezone', label: 'Time zone label', placeholder: 'Asia/Dhaka', section: 'Series' },
      { key: 'durationMin', label: 'Length (minutes)', type: 'number', section: 'Series' },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Series', full: true },
      { key: 'active', label: 'Active', type: 'bool', section: 'Series' },
    ],
  },
  events: {
    key: 'events', label: 'Events', singular: 'Event', permission: 'events',
    description: 'Workshops, competitions, seminars and community events.',
    titleKey: 'title',
    publicPath: (row) => `/events/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'category', label: 'Category' },
      { key: 'startsAt', label: 'Starts (UTC)' }, { key: 'status', label: 'Status' }, { key: 'publish', label: 'Published' },
    ],
    filters: [
      { key: 'category', label: 'Category', options: ['event', 'workshop', 'competition', 'seminar', 'community'].map((value) => ({ value, label: value })) },
      { key: 'status', label: 'Status', options: ['draft', 'registration_open', 'upcoming', 'live', 'completed', 'cancelled'].map((value) => ({ value, label: value })) },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, section: 'Content', full: true },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Content', full: true },
      { key: 'category', label: 'Category', type: 'select', options: ['event', 'workshop', 'competition', 'seminar', 'community'], section: 'Details' },
      { key: 'startsAt', label: 'Start time (UTC)', type: 'datetime', required: true, section: 'Schedule' },
      { key: 'endsAt', label: 'End time (Dhaka time)', type: 'datetime', section: 'Schedule' },
      { key: 'location', label: 'Location', section: 'Schedule' },
      { key: 'mode', label: 'Mode', type: 'select', options: ['online', 'in_person', 'hybrid'], section: 'Schedule' },
      { key: 'registrationDeadline', label: 'Registration closes (Dhaka time)', type: 'datetime', section: 'Schedule', help: 'Leave empty to keep registration open until the event starts.' },
      statusField(['draft', 'registration_open', 'upcoming', 'live', 'completed', 'cancelled']),
      { key: 'capacity', label: 'Number of seats (0 = no limit)', type: 'number', section: 'Settings' },
      { key: 'meetingUrl', label: 'Join link', section: 'Links', full: true },
      { key: 'posterUrl', label: 'Poster', type: 'image', section: 'Media', full: true },
      { key: 'certificateEnabled', label: 'Issue certificates', type: 'bool', section: 'Settings' },
      { key: 'publish', label: 'Published', type: 'bool', section: 'Settings' },
    ],
  },
  resources: {
    key: 'resources', label: 'Resources', singular: 'Resource', permission: 'resources',
    description: 'Documents, templates and learning material.',
    titleKey: 'title',
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'category', label: 'Category' },
      { key: 'size', label: 'Size' }, { key: 'publish', label: 'Published' },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, section: 'Content', full: true },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Content', full: true },
      { key: 'category', label: 'Category', section: 'Content' },
      { key: 'tags', label: 'Tags (comma separated)', section: 'Content', full: true },
      { key: 'externalUrl', label: 'External URL', section: 'File', full: true },
      { key: 'fileName', label: 'File name', section: 'File' },
      { key: 'mime', label: 'File type', section: 'File' },
      { key: 'size', label: 'File size (bytes)', type: 'number', section: 'File' },
      { key: 'requiresMember', label: 'Members only', type: 'bool', section: 'Settings' },
      { key: 'publish', label: 'Published', type: 'bool', section: 'Settings' },
    ],
  },
  gallery: {
    key: 'gallery', label: 'Gallery', singular: 'Gallery image', permission: 'gallery',
    description: 'Public gallery images and research area cards.',
    titleKey: 'title',
    columns: [{ key: 'title', label: 'Title' }, { key: 'category', label: 'Category' }, { key: 'publish', label: 'Published' }],
    fields: [
      { key: 'title', label: 'Title', section: 'Image', full: true },
      { key: 'imageUrl', label: 'Image', type: 'image', required: true, section: 'Image', full: true },
      { key: 'category', label: 'Category', section: 'Image' },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Image' },
      { key: 'publish', label: 'Published', type: 'bool', section: 'Image' },
    ],
  },
  teams: {
    key: 'teams', label: 'Teams', singular: 'Team', permission: 'teams',
    description: 'Departments, teams and leadership groups.',
    titleKey: 'name',
    columns: [{ key: 'name', label: 'Name' }, { key: 'kind', label: 'Kind' }, { key: 'description', label: 'Description' }],
    fields: [
      { key: 'name', label: 'Name', required: true, section: 'Team' },
      { key: 'kind', label: 'Kind', type: 'select', options: ['leadership', 'team', 'committee'], section: 'Team' },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Team', full: true },
      { key: 'departmentId', label: 'Department ID', section: 'Team' },
      { key: 'leadMemberId', label: 'Lead member ID', section: 'Team' },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Team' },
    ],
  },
  departments: {
    key: 'departments', label: 'Departments', singular: 'Department', permission: 'teams',
    description: 'Research and programme departments.',
    titleKey: 'name',
    columns: [{ key: 'name', label: 'Name' }, { key: 'slug', label: 'Slug' }, { key: 'sortOrder', label: 'Order' }],
    fields: [
      { key: 'name', label: 'Name', required: true, section: 'Department' },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Department', full: true },
      { key: 'sortOrder', label: 'Sort order', type: 'number', section: 'Department' },
    ],
  },
  speakers: {
    key: 'speakers', label: 'Speakers', singular: 'Speaker', permission: 'speakers',
    description: 'Guest speakers for webinars and events.',
    titleKey: 'name',
    columns: [{ key: 'name', label: 'Name' }, { key: 'title', label: 'Title' }, { key: 'organization', label: 'Organisation' }],
    fields: [
      { key: 'name', label: 'Name', required: true, section: 'Speaker' },
      { key: 'title', label: 'Title', section: 'Speaker' },
      { key: 'organization', label: 'Organisation', section: 'Speaker' },
      { key: 'bio', label: 'Short biography', type: 'textarea', section: 'Speaker', full: true },
      { key: 'photoUrl', label: 'Photo', type: 'image', section: 'Speaker', full: true },
      { key: 'email', label: 'Email (private)', section: 'Contact' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', section: 'Contact' },
    ],
  },
  forms: {
    key: 'forms', label: 'Forms', singular: 'Form', permission: 'forms',
    description: 'Application forms and their fields.',
    titleKey: 'title',
    publicPath: (row) => `/forms/${row.slug}`,
    columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'category', label: 'Category' },
      { key: 'publish', label: 'Open' },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, section: 'Form', full: true },
      { key: 'description', label: 'Description', type: 'textarea', section: 'Form', full: true },
      { key: 'category', label: 'Category', section: 'Form' },
      { key: 'deadline', label: 'Deadline (UTC)', type: 'datetime', section: 'Form' },
      { key: 'maxSubmissions', label: 'Maximum submissions (0 = no limit)', type: 'number', section: 'Form' },
      { key: 'confirmationTitle', label: 'Confirmation title', section: 'Messages' },
      { key: 'confirmationMessage', label: 'Confirmation message', type: 'textarea', section: 'Messages', full: true },
      { key: 'onePerEmail', label: 'One submission per email', type: 'bool', section: 'Rules' },
      { key: 'requireLogin', label: 'Sign-in required', type: 'bool', section: 'Rules' },
      { key: 'publish', label: 'Accepting submissions', type: 'bool', section: 'Rules' },
    ],
  },
};

export const statusTone = (value: any) => {
  const text = String(value);
  if (['active', 'published', 'completed', 'operational', 'approved', 'sent', 'valid'].includes(text) || value === true) return 'green';
  if (['pending', 'draft', 'planned', 'beta', 'in_development', 'under_review', 'shortlisted'].includes(text)) return 'amber';
  if (['suspended', 'rejected', 'revoked', 'cancelled', 'failed', 'expired'].includes(text)) return 'red';
  if (['registration_open', 'upcoming', 'scheduled', 'live', 'new', 'open'].includes(text)) return 'blue';
  return 'gray';
};
