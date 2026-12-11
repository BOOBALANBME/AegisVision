import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditEntries,
  caliperMeasurements,
  clinicalQueries,
  customCases,
  users,
} from './schema.ts';
import type {
  AuditEntry,
  CaliperMeasurement,
  ClinicianRole,
  ScanCase,
} from '../types/index.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string,
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database operation failed. Please try again later.', {
      cause: error,
    });
  }
}

export async function updateUserPreferredRole(uid: string, preferredRole: ClinicianRole) {
  try {
    const updated = await db
      .update(users)
      .set({ preferredRole, updatedAt: new Date() })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database role update failed:', error);
    throw new Error('Failed to save clinician profile preference.', {
      cause: error,
    });
  }
}

export async function getCustomCasesForUid(uid: string): Promise<ScanCase[]> {
  try {
    const rows = await db
      .select({
        caseCode: customCases.caseCode,
        title: customCases.title,
        shortCode: customCases.shortCode,
        modality: customCases.modality,
        acquisitionDate: customCases.acquisitionDate,
        patientJson: customCases.patientJson,
        qualityMetricsJson: customCases.qualityMetricsJson,
        quantitativeFindingsJson: customCases.quantitativeFindingsJson,
        slicesJson: customCases.slicesJson,
        groundTruthDiagnosis: customCases.groundTruthDiagnosis,
        severity: customCases.severity,
      })
      .from(customCases)
      .innerJoin(users, eq(customCases.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(customCases.createdAt));

    return rows.map((row) => ({
      id: row.caseCode,
      title: row.title,
      shortCode: row.shortCode,
      modality: row.modality as ScanCase['modality'],
      acquisitionDate: row.acquisitionDate,
      patient: row.patientJson,
      qualityMetrics: row.qualityMetricsJson,
      quantitativeFindings: row.quantitativeFindingsJson,
      slices: row.slicesJson,
      groundTruthDiagnosis: row.groundTruthDiagnosis,
      severity: row.severity as ScanCase['severity'],
    }));
  } catch (error) {
    console.error('Database custom cases query failed:', error);
    throw new Error('Failed to load saved cases.', { cause: error });
  }
}

export async function saveCustomCaseForUser(userId: number, scanCase: ScanCase) {
  try {
    const inserted = await db
      .insert(customCases)
      .values({
        caseCode: scanCase.id,
        userId,
        title: scanCase.title,
        shortCode: scanCase.shortCode,
        modality: scanCase.modality,
        acquisitionDate: scanCase.acquisitionDate,
        patientJson: scanCase.patient,
        qualityMetricsJson: scanCase.qualityMetrics,
        quantitativeFindingsJson: scanCase.quantitativeFindings,
        slicesJson: scanCase.slices,
        groundTruthDiagnosis: scanCase.groundTruthDiagnosis,
        severity: scanCase.severity,
      })
      .onConflictDoNothing()
      .returning();
    return inserted[0] ?? null;
  } catch (error) {
    console.error('Database custom case insert failed:', error);
    throw new Error('Failed to save scan case.', { cause: error });
  }
}

export async function getAuditEntriesForUid(uid: string): Promise<AuditEntry[]> {
  try {
    const rows = await db
      .select({
        entryUid: auditEntries.entryUid,
        loggedAtText: auditEntries.loggedAtText,
        clinicianName: auditEntries.clinicianName,
        clinicianRole: auditEntries.clinicianRole,
        action: auditEntries.action,
        summary: auditEntries.summary,
        previousValue: auditEntries.previousValue,
        newValue: auditEntries.newValue,
        rationale: auditEntries.rationale,
        cryptographicHash: auditEntries.cryptographicHash,
      })
      .from(auditEntries)
      .innerJoin(users, eq(auditEntries.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(auditEntries.createdAt));

    return rows.map((row) => ({
      id: row.entryUid,
      timestamp: row.loggedAtText,
      clinicianName: row.clinicianName,
      clinicianRole: row.clinicianRole as ClinicianRole,
      action: row.action as AuditEntry['action'],
      summary: row.summary,
      previousValue: row.previousValue ?? undefined,
      newValue: row.newValue ?? undefined,
      rationale: row.rationale ?? undefined,
      cryptographicHash: row.cryptographicHash,
    }));
  } catch (error) {
    console.error('Database audit entries query failed:', error);
    throw new Error('Failed to load audit ledger.', { cause: error });
  }
}

export async function insertAuditEntryForUser(
  userId: number,
  caseId: string,
  caseTitle: string,
  entry: AuditEntry,
) {
  try {
    const inserted = await db
      .insert(auditEntries)
      .values({
        entryUid: entry.id,
        userId,
        caseId,
        caseTitle,
        clinicianName: entry.clinicianName,
        clinicianRole: entry.clinicianRole,
        action: entry.action,
        summary: entry.summary,
        previousValue: entry.previousValue ?? null,
        newValue: entry.newValue ?? null,
        rationale: entry.rationale ?? null,
        cryptographicHash: entry.cryptographicHash,
        loggedAtText: entry.timestamp,
      })
      .onConflictDoNothing()
      .returning();
    return inserted[0] ?? null;
  } catch (error) {
    console.error('Database audit entry insert failed:', error);
    throw new Error('Failed to record audit entry.', { cause: error });
  }
}

export async function getCalipersForUidAndCase(
  uid: string,
  caseId: string,
): Promise<(CaliperMeasurement & { sliceIndex: number })[]> {
  try {
    const rows = await db
      .select({
        measurementUid: caliperMeasurements.measurementUid,
        sliceIndex: caliperMeasurements.sliceIndex,
        type: caliperMeasurements.type,
        startX: caliperMeasurements.startX,
        startY: caliperMeasurements.startY,
        endX: caliperMeasurements.endX,
        endY: caliperMeasurements.endY,
        distanceMm: caliperMeasurements.distanceMm,
        label: caliperMeasurements.label,
      })
      .from(caliperMeasurements)
      .innerJoin(users, eq(caliperMeasurements.userId, users.id))
      .where(and(eq(users.uid, uid), eq(caliperMeasurements.caseId, caseId)))
      .orderBy(caliperMeasurements.createdAt);

    return rows.map((row) => ({
      id: row.measurementUid,
      sliceIndex: row.sliceIndex,
      type: row.type as CaliperMeasurement['type'],
      startPoint: { x: row.startX, y: row.startY },
      endPoint: { x: row.endX, y: row.endY },
      distanceMm: row.distanceMm,
      label: row.label,
    }));
  } catch (error) {
    console.error('Database calipers query failed:', error);
    throw new Error('Failed to load measurements.', { cause: error });
  }
}

export async function insertCaliperForUser(
  userId: number,
  caseId: string,
  sliceIndex: number,
  caliper: CaliperMeasurement,
) {
  try {
    const inserted = await db
      .insert(caliperMeasurements)
      .values({
        measurementUid: caliper.id,
        userId,
        caseId,
        sliceIndex,
        type: caliper.type,
        startX: caliper.startPoint.x,
        startY: caliper.startPoint.y,
        endX: caliper.endPoint.x,
        endY: caliper.endPoint.y,
        distanceMm: caliper.distanceMm,
        label: caliper.label,
      })
      .onConflictDoNothing()
      .returning();
    return inserted[0] ?? null;
  } catch (error) {
    console.error('Database caliper insert failed:', error);
    throw new Error('Failed to save caliper measurement.', { cause: error });
  }
}

export async function clearCalipersForUserCase(userId: number, caseId: string) {
  try {
    await db
      .delete(caliperMeasurements)
      .where(and(eq(caliperMeasurements.userId, userId), eq(caliperMeasurements.caseId, caseId)));
  } catch (error) {
    console.error('Database calipers delete failed:', error);
    throw new Error('Failed to clear measurements.', { cause: error });
  }
}

export async function getClinicalQueriesForUidAndCase(uid: string, caseId: string) {
  try {
    return await db
      .select({
        id: clinicalQueries.id,
        clinicianRole: clinicalQueries.clinicianRole,
        question: clinicalQueries.question,
        answer: clinicalQueries.answer,
        askedAtText: clinicalQueries.askedAtText,
      })
      .from(clinicalQueries)
      .innerJoin(users, eq(clinicalQueries.userId, users.id))
      .where(and(eq(users.uid, uid), eq(clinicalQueries.caseId, caseId)))
      .orderBy(clinicalQueries.createdAt);
  } catch (error) {
    console.error('Database clinical queries fetch failed:', error);
    throw new Error('Failed to load consultation history.', { cause: error });
  }
}

export async function insertClinicalQueryForUser(
  userId: number,
  caseId: string,
  clinicianRole: string,
  question: string,
  answer: string,
  askedAtText: string,
) {
  try {
    const inserted = await db
      .insert(clinicalQueries)
      .values({
        userId,
        caseId,
        clinicianRole,
        question,
        answer,
        askedAtText,
      })
      .returning();
    return inserted[0] ?? null;
  } catch (error) {
    console.error('Database clinical query insert failed:', error);
    throw new Error('Failed to save consultation query.', { cause: error });
  }
}
