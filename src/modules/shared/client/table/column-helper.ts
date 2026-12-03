import { createColumnHelper } from "@tanstack/react-table";
import type { RowData } from "@tanstack/react-table";
import type { DataTableFeatures } from "./features";

/**
 * `const helper = createDataTableColumnHelper<Patient>()` then `helper.columns([helper.accessor(...)])`.
 * Using `helper.columns` keeps each column's value type; do not annotate the array as `ColumnDef[]`.
 */
export const createDataTableColumnHelper = <TData extends RowData>() =>
  createColumnHelper<DataTableFeatures, TData>();
