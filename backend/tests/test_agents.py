import pytest
import os
import json
from app.services.agents.workflow import investigation_workflow
from app.services.ingestion_service import DataIngestionService
from app.services.profiling_service import DataProfilingService
from app.core.config import settings

def test_langgraph_multi_agent_workflow():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    df = DataIngestionService.load_dataframe_from_file(sales_file, "csv")
    report = DataProfilingService.profile_dataframe(df, "test_ds_1")
    schema_info = [
        {"name": c.name, "type": c.data_type, "semantic_type": c.semantic_type}
        for c in report.columns
    ]

    initial_state = {
        "question": "Which products generate the highest profit?",
        "table_name": "test_enterprise_sales",
        "file_path": sales_file,
        "file_type": "csv",
        "schema_info": schema_info,
        "column_names": [c["name"] for c in schema_info],
        "steps": [],
        "sql_query": None,
        "query_result": None,
        "stats_result": None,
        "ml_result": None,
        "findings": [],
        "evidence_card": None,
        "chart_config": None,
        "final_answer": "",
        "confidence_score": 0.0,
        "assumptions": [],
        "limitations": [],
        "provider_label": "",
        "error": None
    }

    final_state = investigation_workflow.invoke(initial_state)

    # Validate agents executed in sequence
    agent_names = [s["agent_name"] for s in final_state["steps"]]
    assert "Data Understanding Agent" in agent_names
    assert "SQL Agent" in agent_names
    assert "Statistics Agent" in agent_names
    assert "Machine Learning Agent" in agent_names
    assert "Investigation Agent" in agent_names
    assert "Visualization Agent" in agent_names
    assert "Reporting Agent" in agent_names

    # Verify evidence card and answer
    assert final_state["evidence_card"] is not None
    assert final_state["sql_query"] is not None
    assert "highest profit" in final_state["final_answer"].lower() or "profit" in final_state["final_answer"].lower()
    assert final_state["confidence_score"] > 0.8
    assert len(final_state["assumptions"]) > 0
    assert len(final_state["limitations"]) > 0
