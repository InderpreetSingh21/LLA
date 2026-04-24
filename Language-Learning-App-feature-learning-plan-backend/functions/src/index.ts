import * as admin from "firebase-admin";
import * as functions from "firebase-functions";
import cors from "cors";
import express, { NextFunction, Request, Response } from "express";

import {
  defaultRoadmap,
  isValidNodeId,
} from "./learningPlan/defaultRoadmap";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = admin.firestore();
const app = express();

const DEFAULT_PLAN_ID = "default";
const DEFAULT_PLAN = {
  languageTarget: "es",
  languageNative: "en",
  dailyNewWords: 10,
  reviewGoal: 20,
  isActive: true,
  planType: "default" as const,
};

type ProgressState = {
  mastery: number;
  attempts: number;
  correct: number;
  wrong: number;
};

type AttemptRequestBody = {
  nodeId: string;
  correct: boolean;
  durationMs?: number;
  planId?: string;
};

app.use(cors({ origin: true }));
app.use(express.json());

function toNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toCount(value: unknown): number {
  return Math.max(0, Math.floor(toNumber(value)));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseAttemptRequestBody(
  body: unknown,
): { value?: AttemptRequestBody; error?: string } {
  if (!isRecord(body)) {
    return { error: "Invalid request body." };
  }

  const { nodeId, correct, durationMs, planId } = body;

  if (typeof nodeId !== "string" || nodeId.trim().length === 0) {
    return { error: "Body must include non-empty string 'nodeId'." };
  }

  if (typeof correct !== "boolean") {
    return { error: "Body must include boolean 'correct'." };
  }

  if (
    durationMs !== undefined &&
    (typeof durationMs !== "number" ||
      !Number.isFinite(durationMs) ||
      durationMs < 0)
  ) {
    return { error: "If provided, 'durationMs' must be a non-negative number." };
  }

  if (
    planId !== undefined &&
    (typeof planId !== "string" || planId.trim().length === 0)
  ) {
    return { error: "If provided, 'planId' must be a non-empty string." };
  }

  return {
    value: {
      nodeId: nodeId.trim(),
      correct,
      ...(durationMs === undefined ? {} : { durationMs }),
      ...(planId === undefined ? {} : { planId: planId.trim() }),
    },
  };
}

function planFromSnapshot(
  snapshot: FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>,
): Record<string, unknown> {
  return {
    ...(snapshot.data() ?? {}),
    planId: snapshot.id,
  };
}

async function getActivePlanSnapshot(
  uid: string,
): Promise<FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData> | null> {
  const activeSnapshot = await db
    .collection("users")
    .doc(uid)
    .collection("learningPlans")
    .where("isActive", "==", true)
    .limit(1)
    .get();

  return activeSnapshot.empty ? null : activeSnapshot.docs[0];
}

async function ensureDefaultPlan(
  uid: string,
): Promise<FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>> {
  const userRef = db.collection("users").doc(uid);
  const plansRef = userRef.collection("learningPlans");
  const defaultRef = plansRef.doc(DEFAULT_PLAN_ID);

  const activePlan = await getActivePlanSnapshot(uid);
  if (activePlan) {
    return activePlan;
  }

  await db.runTransaction(async (tx) => {
    const activeQuery = plansRef.where("isActive", "==", true).limit(1);
    const activeSnapshot = await tx.get(activeQuery);
    if (!activeSnapshot.empty) {
      return;
    }

    const defaultSnapshot = await tx.get(defaultRef);
    const now = admin.firestore.FieldValue.serverTimestamp();

    if (defaultSnapshot.exists) {
      tx.set(
        defaultRef,
        {
          ...DEFAULT_PLAN,
          isActive: true,
          updatedAt: now,
        },
        { merge: true },
      );
      return;
    }

    tx.set(defaultRef, {
      ...DEFAULT_PLAN,
      createdAt: now,
      updatedAt: now,
    });
  });

  const ensuredActive = await getActivePlanSnapshot(uid);
  if (ensuredActive) {
    return ensuredActive;
  }

  const defaultSnapshot = await defaultRef.get();
  if (!defaultSnapshot.exists) {
    throw new Error("Unable to ensure default learning plan.");
  }

  return defaultSnapshot;
}

async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = req.header("Authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid Authorization header." });
    return;
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Missing bearer token." });
    return;
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = { uid: decoded.uid };
    next();
  } catch (error) {
    res.status(401).json({ error: "Unauthorized." });
  }
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/learning-plan", authMiddleware);

app.post("/learning-plan/ensure-default", async (req, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }

  try {
    const planSnapshot = await ensureDefaultPlan(uid);
    res.json({ plan: planFromSnapshot(planSnapshot) });
  } catch (error) {
    functions.logger.error("Failed to ensure default plan", error);
    res.status(500).json({ error: "Failed to ensure default plan." });
  }
});

app.get("/learning-plan/active", async (req, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }

  try {
    const activePlan = await getActivePlanSnapshot(uid);
    const planSnapshot = activePlan ?? (await ensureDefaultPlan(uid));
    res.json({ plan: planFromSnapshot(planSnapshot) });
  } catch (error) {
    functions.logger.error("Failed to fetch active plan", error);
    res.status(500).json({ error: "Failed to fetch active plan." });
  }
});

app.get("/learning-plan/roadmap", async (req, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }

  try {
    const activePlan = await getActivePlanSnapshot(uid);
    const planSnapshot = activePlan ?? (await ensureDefaultPlan(uid));
    const plan = planFromSnapshot(planSnapshot);
    const planId = planSnapshot.id;

    const progressSnapshot = await db
      .collection("users")
      .doc(uid)
      .collection("learningPlans")
      .doc(planId)
      .collection("roadmapProgress")
      .get();

    const progressMap: Record<string, ProgressState> = {};
    for (const node of defaultRoadmap.nodes) {
      progressMap[node.id] = { mastery: 0, attempts: 0, correct: 0, wrong: 0 };
    }

    for (const progressDoc of progressSnapshot.docs) {
      if (!isValidNodeId(progressDoc.id)) {
        continue;
      }

      const data = progressDoc.data();
      progressMap[progressDoc.id] = {
        mastery: clamp(toNumber(data.mastery), 0, 1),
        attempts: toCount(data.attempts),
        correct: toCount(data.correct),
        wrong: toCount(data.wrong),
      };
    }

    res.json({
      plan,
      roadmap: defaultRoadmap,
      progressMap,
    });
  } catch (error) {
    functions.logger.error("Failed to fetch roadmap", error);
    res.status(500).json({ error: "Failed to fetch roadmap." });
  }
});

app.post("/learning-plan/attempt", async (req, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }

  const parsedBody = parseAttemptRequestBody(req.body);
  if (!parsedBody.value) {
    res.status(400).json({ error: parsedBody.error ?? "Invalid request body." });
    return;
  }

  const { nodeId, correct, durationMs, planId: requestedPlanId } = parsedBody.value;

  if (!isValidNodeId(nodeId)) {
    res.status(400).json({ error: "Invalid nodeId." });
    return;
  }

  try {
    const resolvedPlanId = requestedPlanId ?? (await ensureDefaultPlan(uid)).id;

    const userRef = db.collection("users").doc(uid);
    const progressRef = userRef
      .collection("learningPlans")
      .doc(resolvedPlanId)
      .collection("roadmapProgress")
      .doc(nodeId);
    const attemptRef = userRef.collection("attempts").doc();

    let progress: ProgressState = {
      mastery: 0,
      attempts: 0,
      correct: 0,
      wrong: 0,
    };

    await db.runTransaction(async (tx) => {
      const progressSnapshot = await tx.get(progressRef);
      const attempts = toCount(progressSnapshot.get("attempts")) + 1;
      const correctCount =
        toCount(progressSnapshot.get("correct")) + (correct ? 1 : 0);
      const wrongCount = toCount(progressSnapshot.get("wrong")) + (correct ? 0 : 1);
      const mastery = clamp(correctCount / attempts, 0, 1);
      const now = admin.firestore.FieldValue.serverTimestamp();

      tx.set(
        progressRef,
        {
          attempts,
          correct: correctCount,
          wrong: wrongCount,
          mastery,
          updatedAt: now,
        },
        { merge: true },
      );

      tx.set(attemptRef, {
        planId: resolvedPlanId,
        nodeId,
        correct,
        ...(durationMs === undefined ? {} : { durationMs }),
        createdAt: now,
      });

      progress = {
        mastery,
        attempts,
        correct: correctCount,
        wrong: wrongCount,
      };
    });

    res.json({
      nodeId,
      planId: resolvedPlanId,
      progress,
    });
  } catch (error) {
    functions.logger.error("Failed to record attempt", error);
    res.status(500).json({ error: "Failed to record attempt." });
  }
});

export const api = functions.https.onRequest(app);
