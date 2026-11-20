import pytest
import os
from app.services.sql_engine import sql_engine
from app.core.config import settings

def test_sql_engine_registration_and_execution():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    table_name = "test_sales_tbl"
    
    # Register dataset table
    reg_table = sql_engine.register_dataset_table(table_name, sales_file, "csv")
    assert reg_table == table_name
    
    # Safe SELECT query
    query = f'SELECT region, ROUND(SUM(revenue), 2) AS total_revenue FROM "{table_name}" GROUP BY region ORDER BY total_revenue DESC'
    res = sql_engine.execute_safe_query(
        query=query,
        table_name=table_name,
        file_path=sales_file,
        file_type="csv",
        limit=100
    )
    assert res["row_count"] > 0
    assert "region" in res["columns"]
    assert "total_revenue" in res["columns"]
    assert len(res["rows"]) > 0

def test_sql_engine_blocks_ddl_and_dml():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    table_name = "test_sales_tbl"

    # Attempt DROP TABLE
    with pytest.raises(PermissionError):
        sql_engine.execute_safe_query(
            query=f'DROP TABLE "{table_name}"',
            table_name=table_name,
            file_path=sales_file,
            file_type="csv"
        )

    # Attempt DELETE
    with pytest.raises(PermissionError):
        sql_engine.execute_safe_query(
            query=f'DELETE FROM "{table_name}" WHERE revenue > 0',
            table_name=table_name,
            file_path=sales_file,
            file_type="csv"
        )

def test_sql_engine_blocks_unauthorized_table():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    table_name = "test_sales_tbl"

    # Attempt to query a table that does not match authorized table
    with pytest.raises(PermissionError):
        sql_engine.execute_safe_query(
            query="SELECT * FROM secret_internal_passwords",
            table_name=table_name,
            file_path=sales_file,
            file_type="csv"
        )
