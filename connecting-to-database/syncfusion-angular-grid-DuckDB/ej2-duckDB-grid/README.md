# DuckDB with Syncfusion Angular Grid

A sample showing how to use DuckDB-Wasm with the Syncfusion Angular Data Grid. DuckDB runs in the browser, so the sample does not need a database server.

## What the sample does

- Loads the retail sales data from `public/retail_sales.parquet` into DuckDB.
- Uses SQL queries to provide paging, sorting, filtering, and search for the grid.
- Supports adding, editing, and deleting rows in the browser session.

Changes are held in the browser's DuckDB database and are not saved back to the Parquet file. Refreshing the page restores the original sample data.

## Run locally

You need Node.js and npm installed.

```bash
npm install
ng serve
```

Open `http://localhost:4200`. DuckDB-Wasm runs in the browser.

## Build

```bash
ng build
```

## How it works

`src/app/duckdb.ts` initializes DuckDB-Wasm, loads the Parquet file, and runs SQL queries for grid operations. `src/app/app.ts` connects those queries and data changes to the Syncfusion Angular Data Grid.
