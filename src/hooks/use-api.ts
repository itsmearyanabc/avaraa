"use client";
/**
 * Every listing the app shows is read through these hooks. They call whichever adapter src/services exports.
 * `initialData` is the unfiltered list the server drew into the page. It stays up until a fresh one arrives.
 */
import { useQuery } from "@tanstack/react-query";
import { api, type DestinationQuery, type EventQuery, type NearbyQuery, type StayQuery } from "@/services";
import type { Agency, AvaraEvent, Destination, NearbyExperience, Stay } from "@/types";

export const useDestinations = (q: DestinationQuery, initialData?: Destination[]) =>
  useQuery({
    queryKey: ["destinations", q],
    queryFn: () => api.destinations.list(q),
    placeholderData: (p) => p ?? initialData,
  });
export const useStays = (q: StayQuery, initialData?: Stay[]) =>
  useQuery({ queryKey: ["stays", q], queryFn: () => api.stays.list(q), placeholderData: (p) => p ?? initialData });
export const useEvents = (q: EventQuery, initialData?: (AvaraEvent & { date: string })[]) =>
  useQuery({ queryKey: ["events", q], queryFn: () => api.events.list(q), placeholderData: (p) => p ?? initialData });
export const useNearby = (q: NearbyQuery, initialData?: NearbyExperience[]) =>
  useQuery({ queryKey: ["nearby", q], queryFn: () => api.nearby.list(q), placeholderData: (p) => p ?? initialData });
export const useAgencies = (serves?: string, initialData?: Agency[]) =>
  useQuery({
    queryKey: ["agencies", serves],
    queryFn: () => api.agencies.list(serves),
    placeholderData: (p) => p ?? initialData,
  });
