from __future__ import annotations

from pathlib import Path

import duckdb
import pydantic_ai
from pydantic_ai.models.openai import OpenAIResponsesModel, OpenAIResponsesModelSettings
from pydantic_ai.ui.vercel_ai.response_types import DataChunk

PROJECT_ROOT = Path(__file__).resolve().parents[3]
CHINOOK_DB_PATH = PROJECT_ROOT / 'data' / 'chinook.db'


def _connect() -> duckdb.DuckDBPyConnection:
    if not CHINOOK_DB_PATH.exists():
        raise pydantic_ai.ModelRetry(
            f'Chinook database not found at {CHINOOK_DB_PATH}. '
            'Tell the user to run `npm run download:chinook` from the project root '
            'to fetch it.'
        )
    return duckdb.connect(str(CHINOOK_DB_PATH))


agent = pydantic_ai.Agent(
    model=OpenAIResponsesModel(
        model_name='gpt-6.1-terra',
        settings=OpenAIResponsesModelSettings(openai_reasoning_summary='auto'),
    ),
    instructions=(
        'You are an expert SQL assistant using the Chinook sample database. '
        'Use the query tool for analysis and the display tool when the user asks '
        'to show tabular results in the UI.'
        'Always check your queries with the `query` tool before displaying results.'
        'If you reference any result from a `query`, make sure to also display it.'
    ),
)


@agent.tool_plain
def query(sql_query: str) -> str:
    """Run a SQL query and return a truncated preview of the result."""
    try:
        with _connect() as conn:
            relation = conn.sql(sql_query)
            if relation is not None:
                return str(relation).strip() or '(no rows)'
    except Exception as e:
        raise pydantic_ai.ModelRetry(f'Failed to run SQL query: {e}') from e
    raise pydantic_ai.ModelRetry('Failed to run SQL query: no result to preview')


@agent.tool_plain
def display(sql_query: str) -> pydantic_ai.ToolReturn:
    """Run a SQL query and send full results to the frontend as data metadata."""
    try:
        with _connect() as conn:
            relation = conn.sql(sql_query)
            columns = list(relation.columns)
            rows = [dict(zip(columns, row, strict=True)) for row in relation.fetchall()]
    except Exception as error:
        raise pydantic_ai.ModelRetry(f'Failed to run SQL query: {error}') from error

    return pydantic_ai.ToolReturn(
        return_value='Query result displayed to user',
        metadata=[
            DataChunk(
                type='data-sql-result',
                data={
                    'sql_query': sql_query,
                    'columns': columns,
                    'rows': rows,
                    'row_count': len(rows),
                    'column_count': len(columns),
                },
            ),
        ],
    )


if __name__ == '__main__':
    agent.to_cli_sync()
