"use client";

import { useSyncExternalStore } from "react";

import {
  SAVED_OPPORTUNITIES_EVENT,
  SAVED_OPPORTUNITIES_KEY,
  SAVED_PIPELINE_KEY,
  SAVED_OPPORTUNITIES_REVISION_KEY,
  emptyOpportunityPipeline,
  getSavedOpportunitiesStorageSnapshot,
  readAllSavedOpportunities,
  readOpportunityPipeline,
} from "./saved-opportunities";

const SERVER_SNAPSHOT = "[]\u0000{}\u00000";

export function subscribeToSavedOpportunities(onStoreChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SAVED_OPPORTUNITIES_KEY || event.key === SAVED_PIPELINE_KEY || event.key === SAVED_OPPORTUNITIES_REVISION_KEY) onStoreChange();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(SAVED_OPPORTUNITIES_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SAVED_OPPORTUNITIES_EVENT, onStoreChange);
  };
}

function subscribeToHydration() {
  return () => undefined;
}

export function useSavedOpportunitiesStore() {
  const snapshot = useSyncExternalStore(
    subscribeToSavedOpportunities,
    getSavedOpportunitiesStorageSnapshot,
    () => SERVER_SNAPSHOT,
  );
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const revision = snapshot.split("\u0000")[2] ?? "0";
  const opportunities = hydrated ? readAllSavedOpportunities() : [];
  const pipeline = hydrated ? readOpportunityPipeline() : emptyOpportunityPipeline();

  return { opportunities, pipeline, revision, hydrated };
}
