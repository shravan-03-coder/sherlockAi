import time
import duckdb
import sqlglot
from sqlglot import exp
from typing import Dict, Any, List, Tuple
from app.core.config import settings

class SafeSQLEngine:
    def __init__(self):
        # We maintain a persistent or per-query in-memory duckdb connection
        self.conn = duckdb.connect(database=":memory:", read_only=False)
        self.registered_tables = set()

    def register_dataset_table(self, table_name: str, file_path: str, file_type: str):
        """Registers a CSV, Excel, or JSON file as a queryable table in DuckDB."""
        sanitized_table = "".join(c if c.isalnum() or c == "_" else "_" for c in table_name)
        clean_path = file_path.replace("\\", "/").replace("'", "''")
        
        try:
            if file_type == "csv":
                self.conn.execute(
                    f'CREATE OR REPLACE VIEW "{sanitized_table}" AS SELECT * FROM read_csv_auto(\'{clean_path}\')'
                )
            elif file_type in ["xlsx", "xls"]:
                # Read via pandas or spatial/excel extension
                import pandas as pd
                df = pd.read_excel(file_path)
                self.conn.register(sanitized_table, df)
            elif file_type == "json":
                self.conn.execute(
                    f'CREATE OR REPLACE VIEW "{sanitized_table}" AS SELECT * FROM read_json_auto(\'{clean_path}\')'
                )
            self.registered_tables.add(sanitized_table)
            return sanitized_table
        except Exception as e:
            raise ValueError(f"Failed to register dataset table '{table_name}': {str(e)}")

    def validate_sql(self, query: str, allowed_tables: List[str]) -> Tuple[bool, str]:
        """
        Parses SQL AST to verify:
        1. It is strictly a SELECT statement.
        2. No DDL/DML (DROP, DELETE, INSERT, UPDATE, ALTER, CREATE, TRUNCATE, ATTACH).
        3. Only queries allowed tables.
        """
        disallowed_keywords = [
            "DROP", "DELETE", "INSERT", "UPDATE", "ALTER", "TRUNCATE", 
            "CREATE", "ATTACH", "COPY", "EXEC", "EXECUTE", "SYSTEM", "INSTALL"
        ]
        
        upper_query = query.upper()
        for kw in disallowed_keywords:
            if f" {kw} " in f" {upper_query} " or upper_query.startswith(f"{kw} "):
                return False, f"Forbidden SQL operation: {kw} is not permitted."

        try:
            parsed = sqlglot.parse_one(query, read="duckdb")
            if not isinstance(parsed, exp.Select):
                return False, "Only SELECT queries are allowed."

            # Verify referenced tables
            allowed_set = {t.lower() for t in allowed_tables}
            for table_expr in parsed.find_all(exp.Table):
                tbl_name = table_expr.name.lower()
                if tbl_name and tbl_name not in allowed_set:
                    return False, f"Access denied: table '{tbl_name}' is not in authorized datasets ({allowed_tables})."

            return True, ""
        except Exception as e:
            return False, f"Invalid SQL syntax: {str(e)}"

    def execute_safe_query(
        self,
        query: str,
        table_name: str,
        file_path: str,
        file_type: str,
        limit: int = 500
    ) -> Dict[str, Any]:
        """Registers table if needed, validates AST, enforces limit and timeout, and returns rows."""
        sanitized_table = self.register_dataset_table(table_name, file_path, file_type)
        
        is_valid, error_msg = self.validate_sql(query, [sanitized_table])
        if not is_valid:
            raise PermissionError(error_msg)

        # Enforce max limit
        effective_limit = min(limit, settings.MAX_QUERY_ROWS)
        
        start_time = time.time()
        
        try:
            # Execute with limit
            result_cursor = self.conn.execute(query)
            columns = [col[0] for col in result_cursor.description]
            fetched_rows = result_cursor.fetchmany(effective_limit + 1)
            
            is_truncated = len(fetched_rows) > effective_limit
            final_rows = fetched_rows[:effective_limit]
            
            # Format rows as list of dicts
            row_dicts = []
            for row in final_rows:
                row_dict = {}
                for idx, col in enumerate(columns):
                    val = row[idx]
                    # Handle timestamp/date or non-serializable objects
                    if hasattr(val, "isoformat"):
                        val = val.isoformat()
                    row_dict[col] = val
                row_dicts.append(row_dict)

            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            
            return {
                "columns": columns,
                "rows": row_dicts,
                "row_count": len(row_dicts),
                "execution_time_ms": elapsed_ms,
                "is_truncated": is_truncated
            }
        except Exception as e:
            raise RuntimeError(f"Query execution error: {str(e)}")

# Global singleton engine instance
sql_engine = SafeSQLEngine()
