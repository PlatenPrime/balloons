import type {
  CatalogStore,
  ManufacturerDaySalesStore,
  PageSource,
  SliceStore,
} from '@balloons/domain';
import type { ExcelJobQueue } from '@balloons/reporting';
import type { SliceJobQueue } from '@balloons/slice-engine';
import type { AuthService } from './auth/authService.js';

export type AnalyticsStores = {
  catalog: CatalogStore;
  slices: SliceStore;
  sales: ManufacturerDaySalesStore;
};

export type AppDeps = {
  /** Ops / slices-URI stores (jobs, catalog mutations, materialize). */
  catalog: CatalogStore;
  slices: SliceStore;
  sales: ManufacturerDaySalesStore;
  /** Reporting / excel / GET catalog filters — analytics URI (RO) or shared memory refs. */
  analytics: AnalyticsStores;
  pageSource: PageSource;
  sliceJobs: SliceJobQueue;
  excelJobs: ExcelJobQueue;
  auth: AuthService;
  corsOrigins: string[];
  /** Close Mongo clients when dual persistence is active. */
  close?: () => Promise<void>;
};
