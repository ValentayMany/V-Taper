-- Migration 001: Add unilateral (left/right) and set completion columns to workout_sets
-- Safe to run multiple times (idempotent)

ALTER TABLE workout_sets
  ADD COLUMN IF NOT EXISTS reps_left integer NULL,
  ADD COLUMN IF NOT EXISTS reps_right integer NULL,
  ADD COLUMN IF NOT EXISTS done boolean NOT NULL DEFAULT false;
