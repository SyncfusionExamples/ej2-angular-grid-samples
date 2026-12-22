import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import {
  EditService,
  FilterService,
  GridModule,
  PageService,
  SearchService,
  SortService,
  ToolbarService
} from '@syncfusion/ej2-angular-grids';
import {
  DataSourceChangedEventArgs,
  DataStateChangeEventArgs
} from '@syncfusion/ej2-grids';
import {
  addRetailRecord,
  deleteRetailRecord,
  getRetailSalesData,
  saveRetailBatchChanges,
  updateRetailRecord,
  GridFilter,
  GridSearch,
  GridSort,
  RetailBatchChanges,
  RetailRecord
} from './duckdb';

type RetailGridData = {
  result: Record<string, unknown>[];
  count: number;
  revision: number;
};

type RetailDataSourceChangedEvent = DataSourceChangedEventArgs & {
  action?: string;
  changes?: RetailBatchChanges;
  promise?: Promise<unknown>;
  state?: DataStateChangeEventArgs;
  data?: RetailRecord | RetailRecord[];
  endEdit?: () => void;
  cancelEdit?: () => void;
};

@Component({
  selector: 'app-root',
  imports: [GridModule],
  providers: [
    PageService,
    SortService,
    FilterService,
    ToolbarService,
    EditService,
    SearchService
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})

export class App implements OnInit {

  constructor(private cdr: ChangeDetectorRef) {}
  
  public gridData: RetailGridData={
    result: [],
    count: 0,
    revision: 0
  };
  public dataRevision = 0;
  public pendingBatchSave: Promise<void> | null = null;

  ngOnInit(): void {

  void this.loadData(0, 20).catch((error: unknown) => {
    console.error('DuckDB query failed:', error);
  });
  }

  private async loadData(
    skip = 0,
    take = 20,
    sorted: GridSort[] = [],
    filters: GridFilter[] = [],
    searches: GridSearch[] = []
  ): Promise<void> {
    const data = await getRetailSalesData({
      skip,
      take,
      sorted,
      filters,
      searches
    });

  this.gridData = {
    result: data.result,
    count: data.count,
    revision: ++this.dataRevision
  };

  this.cdr.markForCheck();
  }

  public handleDataStateChange(state: DataStateChangeEventArgs): void {
    void this.loadData(
      state.skip ?? 0,
      state.take ?? 20,
      (state.sorted ?? []) as GridSort[],
      (state.where ?? []) as GridFilter[],
      (state.search ?? []) as GridSearch[]
    ).catch((error: unknown) => {
      console.error('DuckDB query failed:', error);
    });
  }

  public handleDataSourceChanged(event: DataSourceChangedEventArgs): void {
    const state = event as RetailDataSourceChangedEvent;

    if (state.requestType === 'batchsave') {
      if (state.changes) {
        const savePromise = saveRetailBatchChanges(state.changes);
        this.pendingBatchSave = savePromise;

        void savePromise
          .then(() => state.endEdit?.())
          .catch((error: unknown) => {
            console.error('DuckDB batch save failed:', error);
            state.cancelEdit?.();
          })
          .finally(() => {
            if (this.pendingBatchSave === savePromise) {
              this.pendingBatchSave = null;
            }
          });

        return;
      }

      if (!state.promise || !state.state) {
        console.error('Batch refresh did not provide a query state.');
        state.cancelEdit?.();
        return;
      }

      void (async () => {
        try {
          await this.pendingBatchSave;
          await this.loadData(
            state.state?.skip ?? 0,
            state.state?.take ?? 20,
            (state.state?.sorted ?? []) as GridSort[],
            (state.state?.where ?? []) as GridFilter[],
            (state.state?.search ?? []) as GridSearch[]
          );
          state.endEdit?.();
        } catch (error) {
          console.error('DuckDB batch refresh failed:', error);
          state.cancelEdit?.();
        }
      })();
      return;
    }

    if (state.requestType === 'save' && state.action === 'add') {
      void (async () => {
        try {
          const record = state.data as RetailRecord;
          await addRetailRecord({
            ...record,
            TotalAmount: Number(record.Quantity) * Number(record.UnitPrice)
          });
          state.endEdit?.();
        } catch (error) {
          console.error('DuckDB Add Failed:', error);
          state.cancelEdit?.();
        }
      })();
      return;
    }

    if (state.requestType === 'delete') {
      void (async () => {
        try {
          const records = Array.isArray(state.data)
            ? state.data as RetailRecord[]
            : [state.data as RetailRecord];
          await Promise.all(records.map(record =>
            deleteRetailRecord(Number(record.TransactionID))
          ));
          state.endEdit?.();
        } catch (error) {
          console.error('DuckDB Delete Failed:', error);
          state.cancelEdit?.();
        }
      })();
      return;
    }

    if (state.requestType === 'save' && state.action === 'edit') {
      void (async () => {
        try {
          await updateRetailRecord(state.data as RetailRecord);
          state.endEdit?.();
        } catch (error) {
          console.error('DuckDB update failed:', error);
          state.cancelEdit?.();
        }
      })();
    }
  }
}