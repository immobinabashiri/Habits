import "server-only";
import { model, models, Schema } from "mongoose";
import type { HydratedDocument, Model } from "mongoose";
import {
  DEFAULT_DAY_START,
  DEFAULT_STREAK_MILESTONES,
  DEFAULT_TIMEZONE,
} from "@/lib/domain/defaults";
import { isValidDayStart } from "@/lib/domain/day-cycle";
import { DEFAULT_TELEGRAM_PREFS } from "@/lib/domain/notifications";
import type {
  PublicUser,
  StreakMilestone,
  UserGoals,
  UserRecord,
  UserSettings,
  Wallet,
} from "@/types/user";
import { dateKey, isInteger } from "@/lib/db/schema-helpers";


function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// Non-negative whole number that starts at 0.
const counter = { type: Number, default: 0, min: 0, validate: isInteger };

const streakMilestoneSchema = new Schema<StreakMilestone>(
  {
    days: { type: Number, required: true, min: 1, validate: isInteger },
    gems: { type: Number, required: true, min: 0, validate: isInteger },
  },
  { _id: false },
);

const settingsSchema = new Schema<UserSettings>(
  {
    theme: {
      type: String,
      enum: ["system", "light", "dark"],
      default: "system",
    },
    reduceMotion: { type: Boolean, default: false },
    timezone: {
      type: String,
      default: DEFAULT_TIMEZONE,
      validate: { validator: isValidTimeZone, message: "Invalid time zone" },
    },
    // Custom day boundary. Old documents lack these fields; readers go through
    // dayCycleOf(), which treats missing or invalid values as midnight.
    dayStart: {
      type: String,
      default: DEFAULT_DAY_START,
      validate: { validator: isValidDayStart, message: "Day start must be HH:MM before noon" },
    },
    dayStartFloor: {
      type: String,
      default: null,
      validate: { validator: (v: string | null) => v === null || dateKey.validator(v), message: dateKey.message },
    },
    streakMilestones: {
      type: [streakMilestoneSchema],
      default: () => DEFAULT_STREAK_MILESTONES.map((m) => ({ ...m })),
    },
  },
  { _id: false },
);

const walletSchema = new Schema<Wallet>(
  {
    gems: counter,
    totalGemsEarned: counter,
    totalGemsSpent: counter,
    xp: counter,
    streakFreezes: counter,
  },
  { _id: false },
);

const goalsSchema = new Schema<UserGoals>(
  {
    primaryRewardId: {
      type: Schema.Types.ObjectId,
      ref: "Reward",
      default: null,
    },
    rewardIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Reward" }],
      default: [],
    },
  },
  { _id: false },
);

// ---- Telegram ----
const timedReminderSchema = (time: string, enabled: boolean) =>
  new Schema(
    {
      enabled: { type: Boolean, default: enabled },
      time: { type: String, default: time, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    },
    { _id: false },
  );

const telegramPrefsSchema = new Schema(
  {
    enabled: { type: Boolean, default: true },
    habitReminder: { type: timedReminderSchema(DEFAULT_TELEGRAM_PREFS.habitReminder.time, DEFAULT_TELEGRAM_PREFS.habitReminder.enabled), default: () => ({}) },
    incompleteReminder: { type: timedReminderSchema(DEFAULT_TELEGRAM_PREFS.incompleteReminder.time, DEFAULT_TELEGRAM_PREFS.incompleteReminder.enabled), default: () => ({}) },
    dailySummary: { type: timedReminderSchema(DEFAULT_TELEGRAM_PREFS.dailySummary.time, DEFAULT_TELEGRAM_PREFS.dailySummary.enabled), default: () => ({}) },
    calendarReminders: { type: Boolean, default: DEFAULT_TELEGRAM_PREFS.calendarReminders },
  },
  { _id: false },
);

const notificationsSchema = new Schema(
  { telegram: { type: telegramPrefsSchema, default: () => ({}) } },
  { _id: false },
);

const telegramLinkSchema = new Schema(
  {
    chatId: { type: Number, default: null },
    username: { type: String, default: null, maxlength: 64 },
    linkedAt: { type: Date, default: null },
  },
  { _id: false },
);

const userSchema = new Schema<UserRecord>(
  {
    email: {
      type: String,
      required: true,
      unique: true, // also creates a unique index
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 50,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // never returned unless explicitly requested with "+passwordHash"
    },
    settings: { type: settingsSchema, default: () => ({}) },
    wallet: { type: walletSchema, default: () => ({}) },
    goals: { type: goalsSchema, default: () => ({}) },
    seenLevel: { type: Number, default: 1, min: 1, validate: isInteger },
    // Existing accounts have no list yet, which simply means "creation order".
    habitOrder: { type: [{ type: Schema.Types.ObjectId, ref: "Habit" }], default: [] },
    // Existing accounts read as "not connected" with the default preferences.
    telegram: { type: telegramLinkSchema, default: () => ({}) },
    notifications: { type: notificationsSchema, default: () => ({}) },
  },
  { timestamps: true }, // adds createdAt / updatedAt
);

// One Telegram chat can belong to one account only (the race guard for linking).
// Partial, so the many unlinked accounts (chatId null) don't collide.
userSchema.index(
  { "telegram.chatId": 1 },
  { unique: true, partialFilterExpression: { "telegram.chatId": { $type: "number" } } },
);

// In development, hot reload re-runs this file. Reuse the existing model
// instead of registering it twice (which would throw OverwriteModelError).
export const User: Model<UserRecord> =
  (models.User as Model<UserRecord> | undefined) ??
  model<UserRecord>("User", userSchema);

// Explicit mapping to the safe public shape (no passwordHash, no __v).
export function toPublicUser(user: HydratedDocument<UserRecord>): PublicUser {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    settings: {
      theme: user.settings.theme,
      reduceMotion: user.settings.reduceMotion,
      timezone: user.settings.timezone,
      dayStart: user.settings.dayStart,
      dayStartFloor: user.settings.dayStartFloor,
      streakMilestones: user.settings.streakMilestones.map(
        ({ days, gems }) => ({ days, gems }),
      ),
    },
    wallet: {
      gems: user.wallet.gems,
      totalGemsEarned: user.wallet.totalGemsEarned,
      totalGemsSpent: user.wallet.totalGemsSpent,
      xp: user.wallet.xp,
      streakFreezes: user.wallet.streakFreezes,
    },
    goals: {
      primaryRewardId: user.goals.primaryRewardId?.toString() ?? null,
      rewardIds: user.goals.rewardIds.map((id) => id.toString()),
    },
    seenLevel: user.seenLevel,
    createdAt: user.createdAt.toISOString(),
  };
}