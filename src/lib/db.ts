import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  MotionAnalysisRecord,
  RideSessionLog,
  SavedYouTubeVideo,
  StageId,
  StageProgress,
} from '../types/domain';

const DB_NAME = 'snowboard_coach_db';
const DB_VERSION = 1;

interface SnowboardCoachDB extends DBSchema {
  stageProgress: {
    key: StageId;
    value: StageProgress;
  };
  savedVideos: {
    key: string;
    value: SavedYouTubeVideo;
    indexes: { 'by-stage': StageId };
  };
  rideLogs: {
    key: string;
    value: RideSessionLog;
    indexes: { 'by-date': string };
  };
  analysisRecords: {
    key: string;
    value: MotionAnalysisRecord;
    indexes: { 'by-createdAt': string };
  };
}

let dbPromise: Promise<IDBPDatabase<SnowboardCoachDB>> | null = null;

function getDb(): Promise<IDBPDatabase<SnowboardCoachDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SnowboardCoachDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('stageProgress')) {
          db.createObjectStore('stageProgress', { keyPath: 'stageId' });
        }
        if (!db.objectStoreNames.contains('savedVideos')) {
          const store = db.createObjectStore('savedVideos', { keyPath: 'id' });
          store.createIndex('by-stage', 'stageId');
        }
        if (!db.objectStoreNames.contains('rideLogs')) {
          const store = db.createObjectStore('rideLogs', { keyPath: 'id' });
          store.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('analysisRecords')) {
          const store = db.createObjectStore('analysisRecords', { keyPath: 'id' });
          store.createIndex('by-createdAt', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllStageProgress(): Promise<StageProgress[]> {
  const db = await getDb();
  return db.getAll('stageProgress');
}

export async function saveStageProgress(progress: StageProgress): Promise<void> {
  const db = await getDb();
  await db.put('stageProgress', progress);
}

export async function saveAllStageProgress(items: StageProgress[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('stageProgress', 'readwrite');
  for (const item of items) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function getAllSavedVideos(): Promise<SavedYouTubeVideo[]> {
  const db = await getDb();
  return db.getAll('savedVideos');
}

export async function saveCustomVideo(video: SavedYouTubeVideo): Promise<void> {
  const db = await getDb();
  await db.put('savedVideos', video);
}

export async function deleteCustomVideo(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('savedVideos', id);
}

export async function getAllRideLogs(): Promise<RideSessionLog[]> {
  const db = await getDb();
  const all = await db.getAll('rideLogs');
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveRideLog(log: RideSessionLog): Promise<void> {
  const db = await getDb();
  await db.put('rideLogs', log);
}

export async function deleteRideLog(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('rideLogs', id);
}

export async function getAllAnalysisRecords(): Promise<MotionAnalysisRecord[]> {
  const db = await getDb();
  const all = await db.getAll('analysisRecords');
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveAnalysisRecord(record: MotionAnalysisRecord): Promise<void> {
  const db = await getDb();
  await db.put('analysisRecords', record);
}

export async function deleteAnalysisRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('analysisRecords', id);
}

export async function clearAllDatabaseData(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    ['stageProgress', 'savedVideos', 'rideLogs', 'analysisRecords'],
    'readwrite'
  );
  await Promise.all([
    tx.objectStore('stageProgress').clear(),
    tx.objectStore('savedVideos').clear(),
    tx.objectStore('rideLogs').clear(),
    tx.objectStore('analysisRecords').clear(),
  ]);
  await tx.done;
}

export async function restoreDatabaseData(data: {
  stageProgress: StageProgress[];
  savedVideos: SavedYouTubeVideo[];
  rideLogs: RideSessionLog[];
  analysisRecords: MotionAnalysisRecord[];
}): Promise<void> {
  await clearAllDatabaseData();
  const db = await getDb();
  const tx = db.transaction(
    ['stageProgress', 'savedVideos', 'rideLogs', 'analysisRecords'],
    'readwrite'
  );
  for (const item of data.stageProgress) await tx.objectStore('stageProgress').put(item);
  for (const item of data.savedVideos) await tx.objectStore('savedVideos').put(item);
  for (const item of data.rideLogs) await tx.objectStore('rideLogs').put(item);
  for (const item of data.analysisRecords) await tx.objectStore('analysisRecords').put(item);
  await tx.done;
}
