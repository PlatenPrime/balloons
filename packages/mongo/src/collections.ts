export const COLLECTIONS = {
  konks: 'konks',
  prods: 'prods',
  skus: 'skus',
  skugrs: 'skugrs',
  users: 'users',
  roles: 'roles',
  skuSliceMonths: 'sku_slice_months',
  skuSliceDayMetas: 'sku_slice_day_metas',
  skuManufacturerDaySales: 'sku_manufacturer_day_sales',
  skuStockBands: 'sku_stock_bands',
  sliceJobs: 'slice_jobs',
  excelJobs: 'excel_jobs',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
