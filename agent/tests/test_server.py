import json

import pytest
from fastapi.testclient import TestClient
from pydantic_ai.models.test import TestModel


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setenv('OPENAI_API_KEY', 'test')

    from agent.server import app

    return TestClient(app)


def test_chat_streams_a_reply(client: TestClient) -> None:
    from agent.agent import agent

    model = TestModel(custom_output_text='Test reply', call_tools=[])
    with agent.override(model=model):
        response = client.post(
            '/api/sql/chat',
            json={
                'id': 'test',
                'trigger': 'submit-message',
                'messages': [
                    {
                        'id': 'message',
                        'role': 'user',
                        'parts': [{'type': 'text', 'text': 'Hello'}],
                    },
                ],
            },
        )

    assert response.status_code == 200
    assert response.headers['x-vercel-ai-ui-message-stream'] == 'v1'
    lines = response.text.splitlines()
    events = [line.removeprefix('data: ') for line in lines if line]
    assert events.pop() == '[DONE]'
    chunks = [json.loads(event) for event in events]
    reply = ''.join(chunk['delta'] for chunk in chunks if chunk['type'] == 'text-delta')
    assert reply == 'Test reply'


def test_chat_rejects_unsupported_content_type(client: TestClient) -> None:
    response = client.post(
        '/api/sql/chat',
        content='not JSON',
        headers={'content-type': 'text/plain'},
    )

    assert response.status_code == 415
