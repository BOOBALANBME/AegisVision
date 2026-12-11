import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  PatientContext,
  QualityMetrics,
  QuantitativeFindings,
  SliceData,
} from '../types/index.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  preferredRole: text('preferred_role').notNull().default('junior_resident'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const customCases = pgTable('custom_cases', {
  id: serial('id').primaryKey(),
  caseCode: text('case_code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  shortCode: text('short_code').notNull(),
  modality: text('modality').notNull(),
  acquisitionDate: text('acquisition_date').notNull(),
  patientJson: jsonb('patient_json').$type<PatientContext>().notNull(),
  qualityMetricsJson: jsonb('quality_metrics_json').$type<QualityMetrics>().notNull(),
  quantitativeFindingsJson: jsonb('quantitative_findings_json')
    .$type<QuantitativeFindings>()
    .notNull(),
  slicesJson: jsonb('slices_json').$type<SliceData[]>().notNull(),
  groundTruthDiagnosis: text('ground_truth_diagnosis').notNull(),
  severity: text('severity').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditEntries = pgTable('audit_entries', {
  id: serial('id').primaryKey(),
  entryUid: text('entry_uid').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  caseId: text('case_id').notNull(),
  caseTitle: text('case_title').notNull(),
  clinicianName: text('clinician_name').notNull(),
  clinicianRole: text('clinician_role').notNull(),
  action: text('action').notNull(),
  summary: text('summary').notNull(),
  previousValue: text('previous_value'),
  newValue: text('new_value'),
  rationale: text('rationale'),
  cryptographicHash: text('cryptographic_hash').notNull(),
  loggedAtText: text('logged_at_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const caliperMeasurements = pgTable('caliper_measurements', {
  id: serial('id').primaryKey(),
  measurementUid: text('measurement_uid').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  caseId: text('case_id').notNull(),
  sliceIndex: integer('slice_index').notNull(),
  type: text('type').notNull(),
  startX: doublePrecision('start_x').notNull(),
  startY: doublePrecision('start_y').notNull(),
  endX: doublePrecision('end_x').notNull(),
  endY: doublePrecision('end_y').notNull(),
  distanceMm: doublePrecision('distance_mm').notNull(),
  label: text('label').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clinicalQueries = pgTable('clinical_queries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  caseId: text('case_id').notNull(),
  clinicianRole: text('clinician_role').notNull(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  askedAtText: text('asked_at_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  customCases: many(customCases),
  auditEntries: many(auditEntries),
  caliperMeasurements: many(caliperMeasurements),
  clinicalQueries: many(clinicalQueries),
}));

export const customCasesRelations = relations(customCases, ({ one }) => ({
  owner: one(users, {
    fields: [customCases.userId],
    references: [users.id],
  }),
}));

export const auditEntriesRelations = relations(auditEntries, ({ one }) => ({
  owner: one(users, {
    fields: [auditEntries.userId],
    references: [users.id],
  }),
}));

export const caliperMeasurementsRelations = relations(caliperMeasurements, ({ one }) => ({
  owner: one(users, {
    fields: [caliperMeasurements.userId],
    references: [users.id],
  }),
}));

export const clinicalQueriesRelations = relations(clinicalQueries, ({ one }) => ({
  owner: one(users, {
    fields: [clinicalQueries.userId],
    references: [users.id],
  }),
}));
