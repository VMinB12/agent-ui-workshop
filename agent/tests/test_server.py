def test_app_starts_with_configured_provider(monkeypatch):
    monkeypatch.setenv('OPENAI_API_KEY', 'test')

    from agent.server import app

    assert app.title == 'AI Chat API'
