import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CustomLayer } from '../types/layers';
import {
  sanitizeCompositionId,
  sanitizeLayersForFirestore,
  sanitizeProjectId,
  sanitizeProjectName,
  sanitizePropsForFirestore,
  type PersistedProjectProps,
  type StudioProject,
} from '../types/projects';
import type { CompositionId, StudioProps } from '../types/studio';

const PROJECTS_COLLECTION = 'projects';
const MAX_LIST_LIMIT = 50;

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    value &&
    typeof value === 'object' &&
    'seconds' in value &&
    typeof (value as { seconds: number }).seconds === 'number'
  ) {
    return (value as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

export async function listUserProjects(uid: string): Promise<StudioProject[]> {
  try {
    const q = query(
      collection(db, PROJECTS_COLLECTION),
      where('ownerId', '==', uid),
      limit(MAX_LIST_LIMIT)
    );
    const snapshot = await getDocs(q);
    const items: StudioProject[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        name: sanitizeProjectName(String(data.name ?? 'Proyecto sin título')),
        compositionId: sanitizeCompositionId(String(data.compositionId ?? 'pueblo')),
        props: sanitizePropsForFirestore(data.props as StudioProps),
        layers: Array.isArray(data.layers)
          ? sanitizeLayersForFirestore(data.layers as CustomLayer[])
          : [],
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
        isLocalOnly: false,
      };
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROJECTS_COLLECTION);
  }
}

export async function createUserProject(params: {
  id: string;
  ownerId: string;
  name: string;
  compositionId: CompositionId;
  props: PersistedProjectProps;
  layers: CustomLayer[];
}): Promise<StudioProject> {
  const safeId = sanitizeProjectId(params.id);
  const path = `${PROJECTS_COLLECTION}/${safeId}`;
  const cleanName = sanitizeProjectName(params.name);
  const cleanComp = sanitizeCompositionId(params.compositionId);
  const cleanProps = sanitizePropsForFirestore(params.props, params.props.voiceEnabled);
  const cleanLayers = sanitizeLayersForFirestore(params.layers);

  try {
    await setDoc(doc(db, PROJECTS_COLLECTION, safeId), {
      ownerId: params.ownerId,
      name: cleanName,
      compositionId: cleanComp,
      props: cleanProps,
      layers: cleanLayers,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: safeId,
      ownerId: params.ownerId,
      name: cleanName,
      compositionId: cleanComp,
      props: cleanProps,
      layers: cleanLayers,
      createdAtMs: now,
      updatedAtMs: now,
      isLocalOnly: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveUserProject(params: {
  id: string;
  name: string;
  compositionId: CompositionId;
  props: PersistedProjectProps;
  layers: CustomLayer[];
}): Promise<void> {
  const safeId = sanitizeProjectId(params.id);
  const path = `${PROJECTS_COLLECTION}/${safeId}`;
  const cleanName = sanitizeProjectName(params.name);
  const cleanComp = sanitizeCompositionId(params.compositionId);
  const cleanProps = sanitizePropsForFirestore(params.props, params.props.voiceEnabled);
  const cleanLayers = sanitizeLayersForFirestore(params.layers);

  try {
    await updateDoc(doc(db, PROJECTS_COLLECTION, safeId), {
      name: cleanName,
      compositionId: cleanComp,
      props: cleanProps,
      layers: cleanLayers,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function renameUserProject(id: string, name: string): Promise<void> {
  const safeId = sanitizeProjectId(id);
  const path = `${PROJECTS_COLLECTION}/${safeId}`;
  const cleanName = sanitizeProjectName(name);

  try {
    await updateDoc(doc(db, PROJECTS_COLLECTION, safeId), {
      name: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserProject(id: string): Promise<void> {
  const safeId = sanitizeProjectId(id);
  const path = `${PROJECTS_COLLECTION}/${safeId}`;

  try {
    await deleteDoc(doc(db, PROJECTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
