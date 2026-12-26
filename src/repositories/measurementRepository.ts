import { insertRecord, softDelete, updateRecord } from '@/database/records';
import type { Database } from '@/database/types';
import type {
  CustomMeasurementType,
  Measurement,
  MeasurementSession,
  MeasurementSessionDraft,
} from '@/features/clients/types';
import { newId } from '@/utils/id';

type SessionRow = Omit<MeasurementSession, 'measurements'>;

const SELECT = `
SELECT id, client_id AS clientId, measured_on AS measuredOn, notes
FROM measurement_sessions WHERE deleted_at IS NULL`;

export function createMeasurementRepository(db: Database) {
  const withValues = async (session: SessionRow): Promise<MeasurementSession> => ({
    ...session,
    measurements: await db.getAll<Measurement>(
      `SELECT m.standard_type AS standardType, m.custom_type_id AS customTypeId,
         m.value, m.unit, m.notes, t.name AS customName
       FROM measurements m LEFT JOIN custom_measurement_types t ON t.id = m.custom_type_id
       WHERE m.session_id = ? ORDER BY m.rowid`,
      [session.id],
    ),
  });

  const saveValues = async (sessionId: string, draft: MeasurementSessionDraft) => {
    for (const item of draft.measurements) {
      await insertRecord(db, 'measurements', {
        id: newId(),
        sessionId,
        ...item,
      });
    }
  };

  return {
    /** Newest first. */
    async listForClient(clientId: string): Promise<MeasurementSession[]> {
      const sessions = await db.getAll<SessionRow>(
        `${SELECT} AND client_id = ? ORDER BY measured_on DESC, created_at DESC`,
        [clientId],
      );
      return Promise.all(sessions.map(withValues));
    },

    async get(id: string): Promise<MeasurementSession | null> {
      const session = await db.getFirst<SessionRow>(`${SELECT} AND id = ?`, [id]);
      return session && withValues(session);
    },

    async create(draft: MeasurementSessionDraft): Promise<string> {
      const id = newId();
      await db.transaction(async () => {
        await insertRecord(db, 'measurement_sessions', {
          id,
          clientId: draft.clientId,
          measuredOn: draft.measuredOn,
          notes: draft.notes,
        });
        await saveValues(id, draft);
      });
      return id;
    },

    /** Corrects one session. Other sessions, the history, are never touched. */
    update: (id: string, draft: MeasurementSessionDraft) =>
      db.transaction(async () => {
        await updateRecord(db, 'measurement_sessions', id, {
          measuredOn: draft.measuredOn,
          notes: draft.notes,
        });
        await db.run('DELETE FROM measurements WHERE session_id = ?', [id]);
        await saveValues(id, draft);
      }),

    remove: (id: string) => softDelete(db, 'measurement_sessions', id),

    listCustomTypes: () =>
      db.getAll<CustomMeasurementType>(
        `SELECT id, name, unit FROM custom_measurement_types
         WHERE deleted_at IS NULL ORDER BY created_at`,
      ),

    async createCustomType(name: string, unit: string): Promise<CustomMeasurementType> {
      const type = { id: newId(), name: name.trim(), unit: unit.trim() };
      await insertRecord(db, 'custom_measurement_types', type);
      return type;
    },
  };
}
