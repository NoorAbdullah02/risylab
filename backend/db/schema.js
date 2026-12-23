import { sql } from 'drizzle-orm';
import { pgTable, text, integer, boolean, primaryKey, index, uniqueIndex } from 'drizzle-orm/pg-core';

const createdAt = () => text('created_at').notNull().default(sql`now()::text`);
const updatedAt = () => text('updated_at').notNull().default(sql`now()::text`);
const bool = (name, value = false) => boolean(name).notNull().default(value ? true : false);

export const migrations = pgTable('migrations', {
  name: text('name').primaryKey(),
  appliedAt: text('applied_at').notNull().default(sql`now()::text`),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull().default(''),
  updatedAt: updatedAt(),
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull().default('member'),
  status: text('status').notNull().default('active'),
  tokenVersion: integer('token_version').notNull().default(0),
  isEmailVerified: bool('is_email_verified', 0),
  lastLoginAt: text('last_login_at'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('idx_users_role').on(t.role)]);

export const emailVerificationTokens = pgTable('email_verification_tokens', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull(),
  expiresAt: text('expires_at').notNull(),
  createdAt: createdAt(),
}, (t) => [index('idx_email_verify_user').on(t.userId)]);

export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull(),
  expiresAt: text('expires_at').notNull(),
  createdAt: createdAt(),
}, (t) => [index('idx_password_reset_user').on(t.userId)]);

export const rolePermissions = pgTable('role_permissions', {
  role: text('role').notNull(),
  permission: text('permission').notNull(),
}, (t) => [primaryKey({ columns: [t.role, t.permission] })]);

export const departments = pgTable('departments', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const members = pgTable('members', {
  id: text('id').primaryKey(),
  memberNo: text('member_no').notNull().unique(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  fullName: text('full_name').notNull(),
  photoUrl: text('photo_url').notNull().default(''),
  position: text('position').notNull().default(''),
  departmentId: text('department_id').references(() => departments.id, { onDelete: 'set null' }),
  institution: text('institution').notNull().default(''),
  bio: text('bio').notNull().default(''),
  skills: text('skills').notNull().default(''),
  researchInterests: text('research_interests').notNull().default(''),
  publicEmail: text('public_email').notNull().default(''),
  emailPublic: bool('email_public'),
  phone: text('phone').notNull().default(''),
  githubUrl: text('github_url').notNull().default(''),
  linkedinUrl: text('linkedin_url').notNull().default(''),
  scholarUrl: text('scholar_url').notNull().default(''),
  websiteUrl: text('website_url').notNull().default(''),
  joinedOn: text('joined_on').notNull().default(sql`(date('now'))`),
  category: text('category').notNull().default('general'),
  status: text('status').notNull().default('active'),
  cardToken: text('card_token').unique(),
  cardIssuedOn: text('card_issued_on'),
  expiresOn: text('expires_on'),
  hidden: bool('hidden'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index('idx_members_status').on(t.status),
  index('idx_members_category').on(t.category),
  index('idx_members_user').on(t.userId),
]);

export const teams = pgTable('teams', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  kind: text('kind').notNull().default('team'),
  description: text('description').notNull().default(''),
  departmentId: text('department_id').references(() => departments.id, { onDelete: 'set null' }),
  leadMemberId: text('lead_member_id').references(() => members.id, { onDelete: 'set null' }),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
});

export const teamMembers = pgTable('team_members', {
  teamId: text('team_id').notNull().references(() => teams.id, { onDelete: 'cascade' }),
  memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('Member'),
}, (t) => [primaryKey({ columns: [t.teamId, t.memberId] })]);

export const agents = pgTable('agents', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull().default(''),
  description: text('description').notNull().default(''),
  category: text('category').notNull().default('other'),
  capabilities: text('capabilities').notNull().default(''),
  version: text('version').notNull().default('0.1.0'),
  status: text('status').notNull().default('planned'),
  integrationStatus: text('integration_status').notNull().default('none'),
  docs: text('docs').notNull().default(''),
  docsUrl: text('docs_url').notNull().default(''),
  accessUrl: text('access_url').notNull().default(''),
  maintainer: text('maintainer').notNull().default(''),
  developer: text('developer').notNull().default(''),
  logoUrl: text('logo_url').notNull().default(''),
  published: bool('published'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('idx_agents_category').on(t.category)]);

export const agentVersions = pgTable('agent_versions', {
  id: text('id').primaryKey(),
  agentId: text('agent_id').notNull().references(() => agents.id, { onDelete: 'cascade' }),
  version: text('version').notNull(),
  notes: text('notes').notNull().default(''),
  releasedOn: text('released_on').notNull().default(sql`(date('now'))`),
  createdAt: createdAt(),
});

export const speakers = pgTable('speakers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  title: text('title').notNull().default(''),
  organization: text('organization').notNull().default(''),
  bio: text('bio').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  email: text('email').notNull().default(''),
  linkedinUrl: text('linkedin_url').notNull().default(''),
  createdAt: createdAt(),
});

export const webinarSeries = pgTable('webinar_series', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  weekday: integer('weekday').notNull().default(6),
  startTime: text('start_time').notNull().default('20:00'),
  timezone: text('timezone').notNull().default('Asia/Dhaka'),
  durationMin: integer('duration_min').notNull().default(60),
  description: text('description').notNull().default(''),
  active: bool('active', 1),
  createdAt: createdAt(),
});

export const webinars = pgTable('webinars', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  seriesId: text('series_id').references(() => webinarSeries.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  topic: text('topic').notNull().default(''),
  category: text('category').notNull().default('research'),
  startsAt: text('starts_at').notNull(),
  endsAt: text('ends_at'),
  timezone: text('timezone').notNull().default('Asia/Dhaka'),
  durationMin: integer('duration_min').notNull().default(60),
  registrationUrl: text('registration_url').notNull().default(''),
  meetingUrl: text('meeting_url').notNull().default(''),
  posterUrl: text('poster_url').notNull().default(''),
  capacity: integer('capacity').notNull().default(0),
  fee: integer('fee').notNull().default(0),
  status: text('status').notNull().default('draft'),
  registrationDeadline: text('registration_deadline'),
  recordingUrl: text('recording_url').notNull().default(''),
  certificateEnabled: bool('certificate_enabled', 1),
  publish: bool('publish'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index('idx_webinars_starts').on(t.startsAt),
  index('idx_webinars_status').on(t.status),
]);

export const webinarSpeakers = pgTable('webinar_speakers', {
  webinarId: text('webinar_id').notNull().references(() => webinars.id, { onDelete: 'cascade' }),
  speakerId: text('speaker_id').notNull().references(() => speakers.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.webinarId, t.speakerId] })]);

export const webinarRegistrations = pgTable('webinar_registrations', {
  id: text('id').primaryKey(),
  webinarId: text('webinar_id').notNull().references(() => webinars.id, { onDelete: 'cascade' }),
  memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  organization: text('organization').notNull().default(''),
  status: text('status').notNull().default('registered'),
  paymentStatus: text('payment_status').notNull().default('free'),
  paymentRef: text('payment_ref').notNull().default(''),
  amount: integer('amount').notNull().default(0),
  token: text('token').notNull().unique(),
  attendedAt: text('attended_at'),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex('idx_webinar_reg_unique').on(t.webinarId, t.email),
  index('idx_webinar_reg_event').on(t.webinarId, t.status),
]);

export const events = pgTable('events', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull().default('event'),
  startsAt: text('starts_at').notNull(),
  endsAt: text('ends_at'),
  location: text('location').notNull().default(''),
  mode: text('mode').notNull().default('online'),
  posterUrl: text('poster_url').notNull().default(''),
  capacity: integer('capacity').notNull().default(0),
  registrationDeadline: text('registration_deadline'),
  meetingUrl: text('meeting_url').notNull().default(''),
  status: text('status').notNull().default('draft'),
  publish: bool('publish'),
  gallery: text('gallery').notNull().default('[]'),
  certificateEnabled: bool('certificate_enabled', 1),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('idx_events_starts').on(t.startsAt)]);

export const eventRegistrations = pgTable('event_registrations', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  organization: text('organization').notNull().default(''),
  status: text('status').notNull().default('registered'),
  ticketCode: text('ticket_code').notNull().unique(),
  checkedInAt: text('checked_in_at'),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('idx_event_reg_unique').on(t.eventId, t.email)]);

export const forms = pgTable('forms', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull().default('custom'),
  confirmationTitle: text('confirmation_title').notNull().default('Application received'),
  confirmationMessage: text('confirmation_message').notNull().default('Thank you. We will contact you by email.'),
  deadline: text('deadline'),
  maxSubmissions: integer('max_submissions').notNull().default(0),
  onePerEmail: bool('one_per_email', 1),
  requireLogin: bool('require_login'),
  publish: bool('publish'),
  theme: text('theme').notNull().default(''),
  fee: integer('fee').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const formFields = pgTable('form_fields', {
  id: text('id').primaryKey(),
  formId: text('form_id').notNull().references(() => forms.id, { onDelete: 'cascade' }),
  section: text('section').notNull().default('Details'),
  label: text('label').notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  placeholder: text('placeholder').notNull().default(''),
  help: text('help').notNull().default(''),
  required: bool('required'),
  options: text('options').notNull().default('[]'),
  validation: text('validation').notNull().default('{}'),
  conditional: text('conditional').notNull().default('{}'),
  sortOrder: integer('sort_order').notNull().default(0),
}, (t) => [
  uniqueIndex('idx_form_fields_name').on(t.formId, t.name),
  index('idx_form_fields_form').on(t.formId),
]);

export const formSubmissions = pgTable('form_submissions', {
  id: text('id').primaryKey(),
  formId: text('form_id').notNull().references(() => forms.id, { onDelete: 'cascade' }),
  code: text('code').notNull().unique(),
  applicantName: text('applicant_name').notNull().default(''),
  applicantEmail: text('applicant_email').notNull().default(''),
  memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  data: text('data').notNull().default('{}'),
  status: text('status').notNull().default('pending'),
  paymentStatus: text('payment_status').notNull().default('free'),
  paymentMethod: text('payment_method').notNull().default(''),
  paymentSender: text('payment_sender').notNull().default(''),
  paymentRef: text('payment_ref').notNull().default(''),
  amount: integer('amount').notNull().default(0),
  reviewNote: text('review_note').notNull().default(''),
  reviewedBy: text('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: text('reviewed_at'),
  ipHash: text('ip_hash').notNull().default(''),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index('idx_submissions_form').on(t.formId),
  index('idx_submissions_status').on(t.status),
]);

export const formFiles = pgTable('form_files', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id').notNull().references(() => formSubmissions.id, { onDelete: 'cascade' }),
  fieldName: text('field_name').notNull(),
  storedName: text('stored_name').notNull(),
  originalName: text('original_name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  createdAt: createdAt(),
});

export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull().default(''),
  description: text('description').notNull().default(''),
  domain: text('domain').notNull().default(''),
  status: text('status').notNull().default('ongoing'),
  leadMemberId: text('lead_member_id').references(() => members.id, { onDelete: 'set null' }),
  startOn: text('start_on'),
  endOn: text('end_on'),
  technologies: text('technologies').notNull().default(''),
  githubUrl: text('github_url').notNull().default(''),
  demoUrl: text('demo_url').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  gallery: text('gallery').notNull().default('[]'),
  publish: bool('publish', 1),
  featured: bool('featured'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('idx_projects_status').on(t.status)]);

export const projectMembers = pgTable('project_members', {
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('Researcher'),
}, (t) => [primaryKey({ columns: [t.projectId, t.memberId] })]);

export const publications = pgTable('publications', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  authors: text('authors').notNull().default(''),
  abstract: text('abstract').notNull().default(''),
  venue: text('venue').notNull().default(''),
  doi: text('doi').notNull().default(''),
  publishedOn: text('published_on'),
  domain: text('domain').notNull().default(''),
  pdfUrl: text('pdf_url').notNull().default(''),
  externalUrl: text('external_url').notNull().default(''),
  citation: text('citation').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  publish: bool('publish', 1),
  featured: bool('featured'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('idx_publications_domain').on(t.domain)]);

export const bkashPayments = pgTable('bkash_payments', {
  id: text('id').primaryKey(),
  paymentID: text('payment_id').notNull().unique(),
  trxID: text('trx_id'),
  amount: text('amount').notNull(),
  currency: text('currency').notNull().default('BDT'),
  intent: text('intent').notNull().default('sale'),
  merchantInvoiceNumber: text('merchant_invoice_number'),
  status: text('status').notNull().default('initiated'),
  customerMsisdn: text('customer_msisdn'),
  payerReference: text('payer_reference'),
  relatedType: text('related_type'),
  relatedId: text('related_id'),
  bkashURL: text('bkash_url'),
  callbackStatus: text('callback_status'),
  errorMessage: text('error_message'),
  raw: text('raw'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('idx_bkash_related').on(t.relatedType, t.relatedId), index('idx_bkash_status').on(t.status)]);

export const certificateTemplates = pgTable('certificate_templates', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  accent: text('accent').notNull().default('#e6007e'),
  signatory: text('signatory').notNull().default(''),
  signatoryTitle: text('signatory_title').notNull().default(''),
  isDefault: bool('is_default'),
  createdAt: createdAt(),
});

export const certificates = pgTable('certificates', {
  id: text('id').primaryKey(),
  certNo: text('cert_no').notNull().unique(),
  token: text('token').notNull().unique(),
  type: text('type').notNull().default('participation'),
  title: text('title').notNull(),
  recipientName: text('recipient_name').notNull(),
  recipientEmail: text('recipient_email').notNull().default(''),
  memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
  eventId: text('event_id').references(() => events.id, { onDelete: 'set null' }),
  webinarId: text('webinar_id').references(() => webinars.id, { onDelete: 'set null' }),
  templateId: text('template_id').references(() => certificateTemplates.id, { onDelete: 'set null' }),
  issuedOn: text('issued_on').notNull().default(sql`(date('now'))`),
  signatory: text('signatory').notNull().default(''),
  signatoryTitle: text('signatory_title').notNull().default(''),
  status: text('status').notNull().default('valid'),
  revokedAt: text('revoked_at'),
  revokeReason: text('revoke_reason').notNull().default(''),
  createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, (t) => [
  index('idx_certificates_recipient').on(t.recipientEmail),
  index('idx_certificates_event').on(t.eventId),
]);

export const posts = pgTable('posts', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  type: text('type').notNull().default('blog'),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull().default(''),
  body: text('body').notNull().default(''),
  coverUrl: text('cover_url').notNull().default(''),
  author: text('author').notNull().default(''),
  category: text('category').notNull().default(''),
  tags: text('tags').notNull().default(''),
  status: text('status').notNull().default('draft'),
  publishAt: text('publish_at'),
  seoTitle: text('seo_title').notNull().default(''),
  seoDescription: text('seo_description').notNull().default(''),
  featured: bool('featured'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index('idx_posts_type').on(t.type, t.status),
  index('idx_posts_slug').on(t.slug),
]);

export const resources = pgTable('resources', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull().default('Document'),
  tags: text('tags').notNull().default(''),
  fileName: text('file_name').notNull().default(''),
  mime: text('mime').notNull().default(''),
  size: integer('size').notNull().default(0),
  externalUrl: text('external_url').notNull().default(''),
  isPrivate: bool('is_private'),
  requiresMember: bool('requires_member'),
  downloadCount: integer('download_count').notNull().default(0),
  publish: bool('publish', 1),
  createdAt: createdAt(),
});

export const galleryItems = pgTable('gallery_items', {
  id: text('id').primaryKey(),
  title: text('title').notNull().default(''),
  imageUrl: text('image_url').notNull(),
  category: text('category').notNull().default('Activities'),
  sortOrder: integer('sort_order').notNull().default(0),
  publish: bool('publish', 1),
  createdAt: createdAt(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default(''),
  token: text('token').notNull().unique(),
  status: text('status').notNull().default('pending'),
  source: text('source').notNull().default('website'),
  createdAt: createdAt(),
  confirmedAt: text('confirmed_at'),
  unsubscribedAt: text('unsubscribed_at'),
});

export const emailOutbox = pgTable('email_outbox', {
  id: text('id').primaryKey(),
  toEmail: text('to_email').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull().default(''),
  category: text('category').notNull().default('transactional'),
  status: text('status').notNull().default('queued'),
  error: text('error').notNull().default(''),
  attempts: integer('attempts').notNull().default(0),
  createdAt: createdAt(),
  sentAt: text('sent_at'),
}, (t) => [index('idx_outbox_status').on(t.status)]);

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull().default('info'),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  link: text('link').notNull().default(''),
  readAt: text('read_at'),
  createdAt: createdAt(),
}, (t) => [index('idx_notifications_user').on(t.userId, t.readAt)]);

export const notificationPrefs = pgTable('notification_prefs', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topic: text('topic').notNull(),
  enabled: bool('enabled', 1),
}, (t) => [primaryKey({ columns: [t.userId, t.topic] })]);

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id'),
  actorEmail: text('actor_email').notNull().default(''),
  action: text('action').notNull(),
  entity: text('entity').notNull().default(''),
  entityId: text('entity_id').notNull().default(''),
  detail: text('detail').notNull().default(''),
  ip: text('ip').notNull().default(''),
  createdAt: createdAt(),
}, (t) => [index('idx_audit_created').on(t.createdAt)]);

export const pageViews = pgTable('page_views', {
  id: text('id').primaryKey(),
  path: text('path').notNull(),
  referrer: text('referrer').notNull().default(''),
  sessionId: text('session_id').notNull().default(''),
  createdAt: createdAt(),
}, (t) => [index('idx_views_created').on(t.createdAt)]);

export const media = pgTable('media', {
  id: text('id').primaryKey(),
  storedName: text('stored_name').notNull(),
  originalName: text('original_name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  folder: text('folder').notNull().default('media'),
  uploadedBy: text('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
});

export const contactMessages = pgTable('contact_messages', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull().default(''),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'),
  createdAt: createdAt(),
}, (t) => [index('idx_contact_status').on(t.status)]);
