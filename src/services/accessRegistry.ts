import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
} from '../firebase';
import {
  AccessAcceptanceLog,
  ActivityActionType,
  ActivityModule,
  ActivityNotification,
  STAFF_ROLE_LABELS,
  STAFF_UNIT_TYPES,
  StaffDirectoryProfile,
  StaffPrivateContact,
  StaffRegistrationInput,
  StaffRole,
  StaffUnitType,
} from '../types/access';

import { clampText, createSafeId, getTimestampMillis } from '../utils/common';

export const NOTICE_TITLE_DEFAULT =
  'Дотоод ашиглалт ба Нууцлалын баталгаажуулалт';

// Volumetric bounds synced verbatim with firebase-blueprint.json & firestore.rules
function normalizeUnitType(value: string): StaffUnitType {
  return STAFF_UNIT_TYPES.includes(value as StaffUnitType)
    ? (value as StaffUnitType)
    : 'Цех';
}

export function validateRegistrationInput(
  input: StaffRegistrationInput
): string | null {
  if (clampText(input.fullName, 80).length < 2) {
    return 'Овог нэрээ дор хаяж 2 тэмдэгтээр оруулна уу.';
  }
  if (clampText(input.department, 100).length < 2) {
    return 'Цех / Хэлтэс / Албаны нэрээ оруулна уу.';
  }
  if (clampText(input.position, 80).length < 2) {
    return 'Албан тушаалаа оруулна уу.';
  }
  return null;
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function fetchOwnStaffRecord(uid: string): Promise<{
  profile: StaffDirectoryProfile | null;
  privateContact: StaffPrivateContact | null;
}> {
  const dirPath = `staffDirectory/${uid}`;
  const privPath = `staffPrivate/${uid}`;

  let profile: StaffDirectoryProfile | null = null;
  let privateContact: StaffPrivateContact | null = null;

  try {
    const snap = await getDoc(doc(db, 'staffDirectory', uid));
    if (snap.exists()) {
      profile = snap.data() as StaffDirectoryProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, dirPath);
  }

  try {
    const privSnap = await getDoc(doc(db, 'staffPrivate', uid));
    if (privSnap.exists()) {
      privateContact = privSnap.data() as StaffPrivateContact;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, privPath);
  }

  return { profile, privateContact };
}

export async function registerAndAcceptNotice(params: {
  user: User;
  input: StaffRegistrationInput;
  existingProfile: StaffDirectoryProfile | null;
  existingPrivate: StaffPrivateContact | null;
  orderNumber: string;
}): Promise<{
  log: AccessAcceptanceLog;
  profile: StaffDirectoryProfile;
  privateContact: StaffPrivateContact;
}> {
  const { user, input, existingProfile, existingPrivate, orderNumber } = params;

  const fullName = clampText(input.fullName, 80);
  const unitType = normalizeUnitType(input.unitType);
  const department = clampText(input.department, 100);
  const position = clampText(input.position, 80);
  const employeeCode = clampText(input.employeeCode, 32);
  const phone = clampText(input.phone, 24);
  const email = clampText(user.email || '', 120);
  const safeOrderNumber = clampText(orderNumber || 'А/551', 40) || 'А/551';
  const noticeTitle = clampText(NOTICE_TITLE_DEFAULT, 120);

  if (!email) {
    throw new Error('Баталгаажсан имэйл хаяг олдсонгүй.');
  }

  const logId = createSafeId('acc', user.uid);
  const eventId = createSafeId('evt', user.uid);
  const batch = writeBatch(db);

  const dirRef = doc(db, 'staffDirectory', user.uid);
  const privRef = doc(db, 'staffPrivate', user.uid);
  const logRef = doc(db, 'accessAcceptances', logId);
  const evtRef = doc(db, 'activityNotifications', eventId);

  const dirPayload: Record<string, unknown> = {
    uid: user.uid,
    fullName,
    unitType,
    department,
    position,
    role: existingProfile
      ? existingProfile.role
      : isAdminEmail(email)
      ? 'admin'
      : 'staff',
    createdAt: existingProfile?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (existingProfile?.canViewInventory !== undefined) {
    dirPayload.canViewInventory = existingProfile.canViewInventory;
  } else if (!existingProfile) {
    dirPayload.canViewInventory = isAdminEmail(email);
  }
  if (employeeCode) {
    dirPayload.employeeCode = employeeCode;
  }

  const privPayload: Record<string, unknown> = {
    uid: user.uid,
    email,
    createdAt: existingPrivate?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (phone) {
    privPayload.phone = phone;
  }

  const logPayload: Record<string, unknown> = {
    logId,
    uid: user.uid,
    fullName,
    unitType,
    department,
    position,
    email,
    orderNumber: safeOrderNumber,
    noticeTitle,
    agreedTerms: true,
    acceptedAt: serverTimestamp(),
  };
  if (employeeCode) {
    logPayload.employeeCode = employeeCode;
  }

  const evtPayload: Record<string, unknown> = {
    eventId,
    actorUid: user.uid,
    actorName: fullName,
    actorDepartment: department,
    actorPosition: position,
    module: 'Бүртгэл',
    action: 'accept',
    summary: existingProfile
      ? `Нууцлалын баталгааг зөвшөөрч системд нэвтэрсэн`
      : `Шинээр бүртгэл үүсгэж, нууцлалын баталгааг зөвшөөрсөн`,
    details: clampText(
      `${unitType} · ${department} · ${position} (${safeOrderNumber} дугаар тушаал)`,
      320
    ),
    createdAt: serverTimestamp(),
  };

  batch.set(dirRef, dirPayload);
  batch.set(privRef, privPayload);
  batch.set(logRef, logPayload);
  batch.set(evtRef, evtPayload);

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `accessAcceptances/${logId}`);
  }

  const resolvedRole: StaffRole = existingProfile
    ? existingProfile.role
    : isAdminEmail(email)
    ? 'admin'
    : 'staff';
  const resolvedCanViewInventory =
    existingProfile?.canViewInventory !== undefined
      ? existingProfile.canViewInventory
      : isAdminEmail(email);

  return {
    log: {
      logId,
      uid: user.uid,
      fullName,
      unitType,
      department,
      position,
      employeeCode: employeeCode || undefined,
      email,
      orderNumber: safeOrderNumber,
      noticeTitle,
      agreedTerms: true,
    },
    profile: {
      uid: user.uid,
      fullName,
      unitType,
      department,
      position,
      employeeCode: employeeCode || undefined,
      role: resolvedRole,
      canViewInventory: resolvedCanViewInventory,
      createdAt: existingProfile?.createdAt,
    },
    privateContact: {
      uid: user.uid,
      email,
      phone: phone || undefined,
      createdAt: existingPrivate?.createdAt,
    },
  };
}

export async function updateStaffProfileOnly(params: {
  user: User;
  targetUid: string;
  input: StaffRegistrationInput;
  existingProfile: StaffDirectoryProfile;
  existingPrivate: StaffPrivateContact | null;
}): Promise<void> {
  const { user, targetUid, input, existingProfile, existingPrivate } = params;

  const fullName = clampText(input.fullName, 80);
  const unitType = normalizeUnitType(input.unitType);
  const department = clampText(input.department, 100);
  const position = clampText(input.position, 80);
  const employeeCode = clampText(input.employeeCode, 32);
  const phone = clampText(input.phone, 24);
  const email = clampText(
    existingPrivate?.email || user.email || '',
    120
  );

  const batch = writeBatch(db);
  const dirRef = doc(db, 'staffDirectory', targetUid);
  const eventId = createSafeId('evt', user.uid);
  const evtRef = doc(db, 'activityNotifications', eventId);

  const dirPayload: Record<string, unknown> = {
    uid: targetUid,
    fullName,
    unitType,
    department,
    position,
    role: existingProfile.role,
    createdAt: existingProfile.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (existingProfile.canViewInventory !== undefined) {
    dirPayload.canViewInventory = existingProfile.canViewInventory;
  }
  if (employeeCode) {
    dirPayload.employeeCode = employeeCode;
  }
  batch.set(dirRef, dirPayload);

  if (email) {
    const privRef = doc(db, 'staffPrivate', targetUid);
    const privPayload: Record<string, unknown> = {
      uid: targetUid,
      email,
      createdAt: existingPrivate?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (phone) {
      privPayload.phone = phone;
    }
    batch.set(privRef, privPayload);
  }

  batch.set(evtRef, {
    eventId,
    actorUid: user.uid,
    actorName: fullName,
    actorDepartment: department,
    actorPosition: position,
    module: 'Бүртгэл',
    action: 'update',
    summary: `Ажилтны бүртгэлийн мэдээлэл шинэчилсэн`,
    details: clampText(`${unitType} · ${department} · ${position}`, 320),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `staffDirectory/${targetUid}`);
  }
}

export async function updateStaffPermissionsByAdmin(params: {
  adminUser: User;
  adminProfile: StaffDirectoryProfile | null;
  targetProfile: StaffDirectoryProfile;
  nextRole: StaffRole;
  nextCanViewInventory: boolean;
}): Promise<void> {
  const {
    adminUser,
    adminProfile,
    targetProfile,
    nextRole,
    nextCanViewInventory,
  } = params;

  const batch = writeBatch(db);
  const dirRef = doc(db, 'staffDirectory', targetProfile.uid);
  const eventId = createSafeId('evt', adminUser.uid);
  const evtRef = doc(db, 'activityNotifications', eventId);

  const dirPayload: Record<string, unknown> = {
    uid: targetProfile.uid,
    fullName: clampText(targetProfile.fullName, 80),
    unitType: normalizeUnitType(targetProfile.unitType),
    department: clampText(targetProfile.department, 100),
    position: clampText(targetProfile.position, 80),
    role: nextRole,
    canViewInventory: nextCanViewInventory,
    createdAt: targetProfile.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (targetProfile.employeeCode) {
    dirPayload.employeeCode = clampText(targetProfile.employeeCode, 32);
  }
  batch.set(dirRef, dirPayload);

  const roleLabel = STAFF_ROLE_LABELS[nextRole] || nextRole;
  const invAllowed =
    nextRole === 'admin' ||
    nextRole === 'accountant' ||
    nextRole === 'storekeeper' ||
    nextCanViewInventory;

  batch.set(evtRef, {
    eventId,
    actorUid: adminUser.uid,
    actorName:
      clampText(
        adminProfile?.fullName || adminUser.displayName || adminUser.email || 'Админ',
        80
      ) || 'Админ',
    actorDepartment:
      clampText(adminProfile?.department || 'Удирдлага', 100) || 'Удирдлага',
    actorPosition: clampText(adminProfile?.position || 'Системийн админ', 80),
    module: 'Бүртгэл',
    action: 'update',
    summary: clampText(
      `${targetProfile.fullName} ажилтны эрх өөрчилсөн`,
      160
    ),
    details: clampText(
      `Үүрэг: ${roleLabel} · Тооллого харах эрх: ${
        invAllowed ? 'Зөвшөөрсөн' : 'Хаалттай'
      }`,
      320
    ),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `staffDirectory/${targetProfile.uid}`
    );
  }
}

export async function recordActivityNotification(params: {
  user: User;
  profile: StaffDirectoryProfile | null;
  module: ActivityModule;
  action: ActivityActionType;
  summary: string;
  details?: string;
  sessionName?: string;
}): Promise<void> {
  const { user, profile, module, action, summary, details, sessionName } = params;
  const eventId = createSafeId('evt', user.uid);
  const actorName =
    clampText(profile?.fullName || user.displayName || user.email || 'Ажилтан', 80) ||
    'Ажилтан';
  const actorDepartment =
    clampText(profile?.department || 'Тодорхойгүй нэгж', 100) || 'Тодорхойгүй нэгж';
  const actorPosition = clampText(profile?.position || '', 80);
  const safeSummary = clampText(summary, 160);
  const safeDetails = details ? clampText(details, 320) : '';
  const safeSession = sessionName ? clampText(sessionName, 100) : '';

  if (safeSummary.length < 2) return;

  const payload: Record<string, unknown> = {
    eventId,
    actorUid: user.uid,
    actorName,
    actorDepartment,
    module,
    action,
    summary: safeSummary,
    createdAt: serverTimestamp(),
  };
  if (actorPosition) payload.actorPosition = actorPosition;
  if (safeDetails) payload.details = safeDetails;
  if (safeSession) payload.sessionName = safeSession;

  try {
    await setDoc(doc(db, 'activityNotifications', eventId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `activityNotifications/${eventId}`);
  }
}

export async function deleteAcceptanceLogRecord(logId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'accessAcceptances', logId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `accessAcceptances/${logId}`);
  }
}

export async function deleteActivityNotificationRecord(eventId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'activityNotifications', eventId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `activityNotifications/${eventId}`);
  }
}

export function subscribeAccessRegistry(params: {
  uid: string;
  isAdmin: boolean;
  onDirectory: (items: StaffDirectoryProfile[]) => void;
  onPrivateContacts: (items: StaffPrivateContact[]) => void;
  onAcceptanceLogs: (items: AccessAcceptanceLog[]) => void;
  onActivityNotifications?: (
    items: ActivityNotification[],
    meta?: { fromCache: boolean; hasPendingWrites: boolean }
  ) => void;
}): () => void {
  const {
    uid,
    isAdmin,
    onDirectory,
    onPrivateContacts,
    onAcceptanceLogs,
    onActivityNotifications,
  } = params;
  const unsubscribers: Unsubscribe[] = [];

  if (isAdmin) {
    unsubscribers.push(
      onSnapshot(
        collection(db, 'staffDirectory'),
        (snap) => {
          const rows = snap.docs.map((d) => d.data() as StaffDirectoryProfile);
          rows.sort((a, b) => a.fullName.localeCompare(b.fullName, 'mn'));
          onDirectory(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'staffDirectory')
      )
    );

    unsubscribers.push(
      onSnapshot(
        collection(db, 'staffPrivate'),
        (snap) => {
          onPrivateContacts(
            snap.docs.map((d) => d.data() as StaffPrivateContact)
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'staffPrivate')
      )
    );

    unsubscribers.push(
      onSnapshot(
        query(
          collection(db, 'accessAcceptances'),
          orderBy('acceptedAt', 'desc'),
          limit(200)
        ),
        (snap) => {
          const rows = snap.docs.map((d) => d.data() as AccessAcceptanceLog);
          rows.sort(
            (a, b) =>
              getTimestampMillis(b.acceptedAt) - getTimestampMillis(a.acceptedAt)
          );
          onAcceptanceLogs(rows);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, 'accessAcceptances')
      )
    );

    if (onActivityNotifications) {
      unsubscribers.push(
        onSnapshot(
          query(
            collection(db, 'activityNotifications'),
            orderBy('createdAt', 'desc'),
            limit(200)
          ),
          (snap) => {
            const rows = snap.docs.map((d) => d.data() as ActivityNotification);
            rows.sort(
              (a, b) =>
                getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
            );
            onActivityNotifications(rows, {
              fromCache: snap.metadata.fromCache,
              hasPendingWrites: snap.metadata.hasPendingWrites,
            });
          },
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'activityNotifications')
        )
      );
    }
  } else {
    unsubscribers.push(
      onSnapshot(
        doc(db, 'staffDirectory', uid),
        (snap) => {
          onDirectory(snap.exists() ? [snap.data() as StaffDirectoryProfile] : []);
        },
        (err) =>
          handleFirestoreError(err, OperationType.GET, `staffDirectory/${uid}`)
      )
    );

    unsubscribers.push(
      onSnapshot(
        doc(db, 'staffPrivate', uid),
        (snap) => {
          onPrivateContacts(
            snap.exists() ? [snap.data() as StaffPrivateContact] : []
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.GET, `staffPrivate/${uid}`)
      )
    );

    unsubscribers.push(
      onSnapshot(
        query(
          collection(db, 'accessAcceptances'),
          where('uid', '==', uid),
          limit(100)
        ),
        (snap) => {
          const rows = snap.docs.map((d) => d.data() as AccessAcceptanceLog);
          rows.sort(
            (a, b) =>
              getTimestampMillis(b.acceptedAt) - getTimestampMillis(a.acceptedAt)
          );
          onAcceptanceLogs(rows);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, 'accessAcceptances')
      )
    );

    if (onActivityNotifications) {
      unsubscribers.push(
        onSnapshot(
          query(
            collection(db, 'activityNotifications'),
            where('actorUid', '==', uid),
            limit(150)
          ),
          (snap) => {
            const rows = snap.docs.map((d) => d.data() as ActivityNotification);
            rows.sort(
              (a, b) =>
                getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
            );
            onActivityNotifications(rows, {
              fromCache: snap.metadata.fromCache,
              hasPendingWrites: snap.metadata.hasPendingWrites,
            });
          },
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'activityNotifications')
        )
      );
    }
  }

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}
